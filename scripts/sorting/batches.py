"""Makes the batches an AI sorts a session's proposals from.

    yarn plan-sorting 194
    python3 scripts/sorting/batches.py 194 --issue housing
    python3 scripts/sorting/batches.py 194 --bills H1508,H1490 --name test

Each batch is a text file in `scripts/sorting/194/batches`: for each proposal its
title, its full text and the current text of the laws it would change, as MAPLE's
own AI tool reads a new bill (llm/pick_sub_issues.py). Whoever sorts one reads
`llm/sub_issue_guide.md` and then the batch, and writes its answers beside it in
`scripts/sorting/194/picks/<batch>.json`. A proposal with an answer there is left
out of the next batches, so the work can stop anywhere and go on later.

A bill that replaced others, or had them attached, keeps their sub-issues. They
have to be sorted first, and are listed with it.

It reads the bills through Firestore's public API and the laws from
malegislature.gov, and keeps copies in `.cache` so that nothing is asked for twice.
"""

import argparse
import hashlib
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent.parent / "llm"))

import current_law  # noqa: E402
from pick_sub_issues import GUIDE, question  # noqa: E402

CACHE = HERE / ".cache"
PROJECT = "digital-testimony-dev"

# Less of each law than MAPLE's tool gets, since dozens are read in one go.
MOST_OF_A_LAW = 4_000
MOST_OF_LAWS = 16_000
# A bill longer than this is a batch of its own.
LONG = 60_000
# How much one batch holds.
BATCH = 220_000

NAMES = {number: name for number, name in re.findall(r"(?m)^- (\d+) (.+?): ", GUIDE)}


def cached(url: str) -> str | None:
    """A page of the Legislature's site, asked for once."""
    file = CACHE / "laws" / hashlib.sha1(url.encode()).hexdigest()
    if file.exists():
        text = file.read_text(encoding="utf-8")
        return None if text == "\0" else text
    for wait in (3, 10, 30, None):
        try:
            page = current_law.fetch(url)
            break
        except requests.RequestException:
            if wait is None:
                raise
            time.sleep(wait)
    part = file.with_suffix(f".{os.getpid()}-{id(url)}")
    part.write_text("\0" if page is None else page, encoding="utf-8")
    os.replace(part, file)
    return page


def read_texts(court: int, ids: list[str]) -> dict[str, str]:
    """The full text of each bill, from the cache or the public database."""
    folder = CACHE / f"bills-{court}"
    folder.mkdir(parents=True, exist_ok=True)
    path = f"projects/{PROJECT}/databases/(default)/documents"
    missing = [bill for bill in ids if not (folder / bill).exists()]
    for at in range(0, len(missing), 100):
        answer = requests.post(
            f"https://firestore.googleapis.com/v1/{path}:batchGet",
            json={
                "documents": [
                    f"{path}/generalCourts/{court}/bills/{bill}"
                    for bill in missing[at : at + 100]
                ],
                "mask": {"fieldPaths": ["content.DocumentText"]},
            },
            timeout=120,
        )
        answer.raise_for_status()
        for each in answer.json():
            if found := each.get("found"):
                content = found.get("fields", {}).get("content", {})
                text = content.get("mapValue", {}).get("fields", {})
                (folder / found["name"].split("/")[-1]).write_text(
                    text.get("DocumentText", {}).get("stringValue", ""),
                    encoding="utf-8",
                )
    return {
        bill: (folder / bill).read_text(encoding="utf-8")
        for bill in ids
        if (folder / bill).exists()
    }


def answers(court: int) -> dict[str, dict]:
    """Every answer written so far, by the bill read."""
    found = {}
    for file in sorted((HERE / str(court) / "picks").glob("*.json")):
        for each in json.loads(file.read_text(encoding="utf-8")):
            found[each["bill"]] = each
    return found


def as_read(each: dict, text: str, done: dict[str, dict]) -> str:
    """What whoever sorts it reads of one proposal."""
    laws = current_law.laws_for(text, cached, MOST_OF_A_LAW, MOST_OF_LAWS)
    asked, _ = question(each["title"], text, laws)
    kept = sorted(
        {
            str(pick["id"])
            for before in each["before"]
            for pick in done.get(before, {}).get("sub_issues", [])
        }
    )
    if kept:
        asked += "\n\n# Sub-issues it keeps from the bills it replaced\n\n"
        asked += "\n".join(f"- {number} {NAMES.get(number, '')}" for number in kept)
        asked += "\n\nPick by this bill's own text. These stay whatever you pick."
    others = [bill for bill in each["bills"] if bill != each["bill"]]
    same = f" (the same text as {', '.join(others)})" if others else ""
    return f"=== BILL {each['bill']}{same} ===\n\n{asked}\n"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("court", type=int)
    parser.add_argument("--issue", help="only what is under this issue now")
    parser.add_argument("--bills", help="only these, by the bill that is read")
    parser.add_argument("--name", help="what to call the batches")
    args = parser.parse_args()
    folder = HERE / str(args.court)
    (CACHE / "laws").mkdir(parents=True, exist_ok=True)
    (folder / "picks").mkdir(parents=True, exist_ok=True)
    (folder / "batches").mkdir(exist_ok=True)

    plan = json.loads((folder / "plan.json").read_text())
    done = answers(args.court)
    if args.bills:
        wanted = set(args.bills.split(","))
        plan = [each for each in plan if wanted & set(each["bills"])]
    else:
        plan = [each for each in plan if each["bill"] not in done]
        if args.issue:
            plan = [each for each in plan if each["issue"] == args.issue]
    known = {each["bill"] for each in json.loads((folder / "plan.json").read_text())}
    waiting = [
        each
        for each in plan
        if not args.bills
        and any(before in known and before not in done for before in each["before"])
    ]
    plan = [each for each in plan if each not in waiting]

    texts = read_texts(args.court, [each["bill"] for each in plan])
    with ThreadPoolExecutor(6) as several:
        parts = list(
            several.map(
                lambda each: as_read(each, texts.get(each["bill"], ""), done), plan
            )
        )
    batches: list[list[str]] = [[]]
    for part in sorted(parts, key=lambda part: len(part) > LONG):
        size = sum(map(len, batches[-1]))
        if batches[-1] and (size + len(part) > BATCH or len(part) > LONG):
            batches.append([])
        batches[-1].append(part)
    name = args.name or args.issue or "all"
    stamp = len(list((folder / "picks").glob(f"{name}-*.json")))
    for number, batch in enumerate(batches, stamp + 1):
        if batch:
            file = folder / "batches" / f"{name}-{number:02}.md"
            file.write_text("\n".join(batch), encoding="utf-8")
            print(
                f"{file.name}: {len(batch)} proposals, {sum(map(len, batch)):,} characters"
            )
    print(
        f"{len(plan)} proposals in {len(batches)} batches; {len(waiting)} wait for the "
        "bills they replaced"
    )


if __name__ == "__main__":
    main()
