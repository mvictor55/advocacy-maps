"""Asks AI whether two bills with nearly the same text have the same main point.

Bills whose texts are at least 95% the same are one proposal, by a fixed rule
(functions/src/shared/proposals/group.ts). AI can take a bill out of a proposal
where the main point differs, such as a key term with another value. It can never
put one in, and where it is unsure the bill stays until a person decides.

`check_proposals` looks at every proposal of a session with two or more bills,
once a day, and stores each answer in generalCourts/{court}/proposalChecks. The
daily job that makes the proposals reads the answers there
(functions/src/proposals). It runs only where the switch AI_SORTING is on
(switches.py). The instructions are in same_proposal_guide.md.
"""

import hashlib
import re
from datetime import datetime, timezone
from difflib import SequenceMatcher
from itertools import combinations
from pathlib import Path
from typing import Any, Literal, TypedDict

from ask_model import MODEL, Ask, NoAnswer, ask_openai

GUIDE = (Path(__file__).parent / "same_proposal_guide.md").read_text(encoding="utf-8")

# How much of each text fits in one question. Of a longer one, the places where
# the two differ are what is read.
MOST_TEXT = 140_000
MOST_DIFFERENCES = 60


class Difference(TypedDict):
    first: str
    second: str


class Answer(TypedDict):
    answer: Literal["same", "different", "unsure"]
    differs: list[Difference]
    why: str


def words(text: str) -> list[str]:
    """A text's words as the fixed rule compares them (likeness.ts): without
    "as appearing in the 2024 Official Edition", capitals or marks."""
    text = re.sub(
        r",?\s*as (?:so )?appearing in the \d{4} official edition,?",
        " ",
        text,
        flags=re.I,
    )
    return re.findall(r"[a-z0-9]+", text.lower())


def differences(first: str, second: str) -> list[Difference]:
    """The passages that differ, each with a few words round it."""
    a, b = words(first), words(second)
    found: list[Difference] = []
    for change, i, j, k, m in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if change != "equal":
            found.append(
                {
                    "first": " ".join(a[max(0, i - 8) : j + 8]),
                    "second": " ".join(b[max(0, k - 8) : m + 8]),
                }
            )
    return found


def compare(first: str, second: str, ask: Ask = ask_openai) -> Answer:
    """Whether two bills' main point is the same, from both texts."""
    if words(first) == words(second):
        return {"answer": "same", "differs": [], "why": "The texts are the same."}
    listed = "\n".join(
        f"- first: {each['first']}\n  second: {each['second']}"
        for each in differences(first, second)[:MOST_DIFFERENCES]
    )
    answer = ask(
        GUIDE,
        f"# The first bill\n\n{first[:MOST_TEXT]}\n\n"
        f"# The second bill\n\n{second[:MOST_TEXT]}\n\n"
        f"# Where their words differ\n\n{listed}",
    )
    if answer.get("answer") not in ("same", "different", "unsure"):
        raise NoAnswer(f"Neither same, different nor unsure: {answer.get('answer')}")
    return {
        "answer": answer["answer"],
        "differs": [
            {
                "first": str(each.get("first") or ""),
                "second": str(each.get("second") or ""),
            }
            for each in (answer.get("differs") or [])[:5]
        ],
        "why": " ".join(str(answer.get("why") or "").split()),
    }


def fingerprint(first: str, second: str) -> str:
    """Changes when either text does, so that a pair is asked about once."""
    return hashlib.sha256(f"{first}\0{second}".encode()).hexdigest()[:16]


def number_order(bill_id: str) -> tuple[str, int]:
    """House bills first, then by number, as the site lists them."""
    return bill_id[0], int(re.sub(r"\D", "", bill_id) or 0)


def check_proposals(db: Any, court: int, ask: Ask = ask_openai) -> int:
    """Asks about each pair of bills in one proposal that has not been asked
    about, and stores the answers. Returns how many it asked about."""
    session = f"generalCourts/{court}"
    bills = db.collection(f"{session}/bills").select(["proposal"]).stream()
    pairs = {
        pair
        for bill in bills
        for pair in combinations(
            sorted((bill.to_dict() or {}).get("proposal") or [], key=number_order), 2
        )
    }
    texts: dict[str, str] = {}

    def text_of(bill_id: str) -> str:
        if bill_id not in texts:
            bill = db.document(f"{session}/bills/{bill_id}").get().to_dict() or {}
            texts[bill_id] = (bill.get("content") or {}).get("DocumentText") or ""
        return texts[bill_id]

    asked = 0
    for first, second in sorted(pairs, key=lambda pair: number_order(pair[0])):
        check = db.document(f"{session}/proposalChecks/{first}_{second}")
        mark = fingerprint(text_of(first), text_of(second))
        if ((check.get().to_dict() or {}).get("texts")) == mark:
            continue
        try:
            answer = compare(text_of(first), text_of(second), ask)
        except NoAnswer as problem:
            # Asked again tomorrow. Until then the two stay together.
            print(f"No answer on {first} and {second}: {problem}")
            continue
        check.set(
            {
                "bills": [first, second],
                "texts": mark,
                "model": MODEL,
                "on": datetime.now(timezone.utc).date().isoformat(),
                **answer,
            }
        )
        asked += 1
    print(f"Compared {asked} of {len(pairs)} pairs of session {court}")
    return asked
