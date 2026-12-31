"""Measures the AI that picks sub-issues against 40 proposals a person checked.

    cd llm
    python3 -m pip install openai requests
    OPENAI_API_KEY="the key" python3 score_sub_issue_picks.py

It reads each bill and the laws it would change from malegislature.gov, asks for
its sub-issues as a new bill's are asked for (pick_sub_issues.py), and prints
which right ones were missed and which wrong ones were added. It writes nothing
but `sub-issue-score.csv` here, and never prints the key. It costs about 15
cents.

The 40 (sub_issue_answers.json) are all from Housing. AI suggested their
sub-issues and one person at MAPLE corrected them, so this is a test of the tool
and no proof that it is right. The model must never be shown these answers.
"""

import argparse
import csv
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from pathlib import Path
from typing import TypedDict

from ask_model import MODEL, ask_openai
from current_law import SITE, fetch
from pick_sub_issues import GUIDE, pick_sub_issues

HERE = Path(__file__).parent
COURT = 194


class Right(TypedDict):
    # The proposal's bills. They have one text, so the first is read.
    bills: list[str]
    sub_issues: list[int]
    # Those AI had suggested as unsure, which the person said were right.
    unsure: list[int]


class Score(TypedDict):
    bill: str
    title: str
    right: list[int]
    picked: list[int]
    unsure: list[int]
    missed: list[int]
    added: list[int]
    reasons: str


def names() -> dict[int, str]:
    return {
        int(number): name for number, name in re.findall(r"(?m)^- (\d+) (.+?): ", GUIDE)
    }


def score(right: Right, model: str) -> Score:
    bill = right["bills"][0]
    page = fetch(f"{SITE}/api/GeneralCourts/{COURT}/Documents/{bill}")
    if not page:
        raise ValueError(f"The Legislature's site has no {bill}")
    document = json.loads(page)
    found = pick_sub_issues(
        document["Title"], document["DocumentText"], partial(ask_openai, model=model)
    )
    picks = [pick for pick in found["picks"] if isinstance(pick["id"], int)]
    picked = [int(pick["id"]) for pick in picks]
    return {
        "bill": bill,
        "title": document["Title"].strip(),
        "right": right["sub_issues"],
        "picked": picked,
        "unsure": [int(pick["id"]) for pick in picks if pick.get("unsure")],
        "missed": [each for each in right["sub_issues"] if each not in picked],
        "added": [each for each in picked if each not in right["sub_issues"]],
        "reasons": " | ".join(f"{pick['id']}: {pick['reason']}" for pick in picks),
    }


def summary(scores: list[Score]) -> str:
    right = sum(len(each["right"]) for each in scores)
    missed = sum(len(each["missed"]) for each in scores)
    added = sum(len(each["added"]) for each in scores)
    exact = sum(not each["missed"] and not each["added"] for each in scores)
    several = sum(len(each["picked"]) > 1 for each in scores)
    unsure = sum(bool(each["unsure"]) for each in scores)
    return (
        f"{len(scores)} proposals, {right} right sub-issues.\n"
        f"Missed: {missed}. Wrong ones added: {added}. "
        f"Exactly right on {exact} proposals.\n"
        f"More than one sub-issue: {several}. Unsure about one: {unsure}."
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default=MODEL)
    model = parser.parse_args().model
    if not os.environ.get("OPENAI_API_KEY"):
        sys.exit("Set OPENAI_API_KEY to run this. It is never printed or saved.")
    rights: list[Right] = json.loads((HERE / "sub_issue_answers.json").read_text())
    with ThreadPoolExecutor(4) as several:
        scores = list(several.map(partial(score, model=model), rights))

    named = names()
    for each in scores:
        if each["missed"] or each["added"]:
            print(f"{each['bill']} {each['title']}")
            for word in ("missed", "added"):
                for number in each[word]:
                    print(f"  {word}: {number} {named.get(number)}")
    with open(HERE / "sub-issue-score.csv", "w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=list(Score.__annotations__))
        writer.writeheader()
        writer.writerows(
            {
                key: "; ".join(map(str, value)) if isinstance(value, list) else value
                for key, value in each.items()
            }
            for each in scores
        )
    print(f"\n{model}: {summary(scores)}")


if __name__ == "__main__":
    main()
