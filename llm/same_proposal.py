"""Asks AI whether bills with nearly the same text belong in one proposal, and
how they differ.

Bills whose texts are at least 95% the same are one proposal, by a fixed rule
(functions/src/shared/proposals/group.ts). AI can take a bill out of a proposal
where the two are about different subjects. Bills on the same subject stay
together, whatever one of them adds, leaves out or sets at another number. AI can
never put a bill in. Where it can't tell whether two are on the same subject, it is
unsure, and they stay together until a person decides. It also lists what differs,
for the table on the proposal's page.

`check_proposals` looks at every proposal of a session with two or more bills,
once a day. It stores each answer about two bills in
generalCourts/{court}/proposalChecks, where the daily job that makes the
proposals reads it (functions/src/proposals), and what differs in
generalCourts/{court}/proposalDifferences, by the proposal's first bill, where
the site reads it (functions/src/shared/proposals/differences.ts). It runs only
where the switch AI_SORTING is on (switches.py). The instructions are in
same_proposal_guide.md.
"""

import hashlib
import re
from datetime import datetime, timezone
from difflib import SequenceMatcher
from itertools import combinations
from pathlib import Path
from typing import Any, Literal, Mapping, TypedDict

from ask_model import MODEL, Ask, NoAnswer, ask_openai

GUIDE = (Path(__file__).parent / "same_proposal_guide.md").read_text(encoding="utf-8")

# How much of the texts fits in one question, all of them together. Of longer
# ones, the places where they differ are what is read.
MOST_TEXT = 280_000
MOST_PASSAGES = 60
# The most columns of the table.
MOST_DIFFERENCES = 6


class Passage(TypedDict):
    first: str
    second: str


class PairAnswer(TypedDict):
    bills: list[str]
    answer: Literal["same", "different", "unsure"]
    why: str


class Difference(TypedDict):
    """One column of the table: what differs, and what each bill says."""

    what: str
    says: dict[str, str]


class Reading(TypedDict):
    pairs: list[PairAnswer]
    differences: list[Difference]


def words(text: str) -> list[str]:
    """A text's words as the fixed rule compares them (likeness.ts): without
    "as appearing in the 2024 Official Edition", capitals or marks."""
    text = re.sub(
        r",?\s*\bas\s+(?:so\s+)?appearing\s+in\s+the\s+\d{4}\s+official\s+edition\b\s*,?",
        " ",
        text,
        flags=re.I,
    )
    return re.findall(r"[a-z0-9]+", text.lower())


def passages(first: str, second: str) -> list[Passage]:
    """The passages that differ, each with a few words round it."""
    a, b = words(first), words(second)
    found: list[Passage] = []
    for change, i, j, k, m in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if change != "equal":
            found.append(
                {
                    "first": " ".join(a[max(0, i - 8) : j + 8]),
                    "second": " ".join(b[max(0, k - 8) : m + 8]),
                }
            )
    return found


def number_order(bill_id: str) -> tuple[str, int]:
    """House bills first, then by number, as the site lists them."""
    return bill_id[0], int(re.sub(r"\D", "", bill_id) or 0)


def named(bill_id: str) -> str:
    """H341 as people write it: "H.341"."""
    return f"{bill_id[0]}.{bill_id[1:]}"


def line(text: Any) -> str:
    return " ".join(str(text or "").split())


def alike(texts: Mapping[str, str]) -> list[list[str]]:
    """The bills by text: those the fixed rule finds no difference in are
    together, and the first of them is read for all."""
    found: dict[tuple[str, ...], list[str]] = {}
    for bill in sorted(texts, key=number_order):
        found.setdefault(tuple(words(texts[bill])), []).append(bill)
    return list(found.values())


def for_all(read: Reading, groups: list[list[str]]) -> Reading:
    """What was read of the first bill of each group, said of every bill."""
    first_of = {bill: group[0] for group in groups for bill in group}
    answers = {frozenset(pair["bills"]): pair for pair in read["pairs"]}
    pairs: list[PairAnswer] = []
    for a, b in combinations(sorted(first_of, key=number_order), 2):
        if first_of[a] == first_of[b]:
            pairs.append(
                {"bills": [a, b], "answer": "same", "why": "The texts are the same."}
            )
            continue
        answer = answers[frozenset((first_of[a], first_of[b]))]
        why = answer["why"]
        for bill in (a, b):
            why = re.sub(
                rf"\b{re.escape(named(first_of[bill]))}(?!\d)", named(bill), why
            )
        pairs.append({"bills": [a, b], "answer": answer["answer"], "why": why})
    return {
        "pairs": pairs,
        "differences": [
            {
                "what": each["what"],
                "says": {
                    bill: each["says"][first_of[bill]]
                    for bill in sorted(first_of, key=number_order)
                },
            }
            for each in read["differences"]
        ],
    }


def checked(answer: Any, bills: list[str]) -> Reading:
    """The model's answer, if it can be used. A difference that lacks a bill, or
    says the same of all, is left out."""
    answers: dict[frozenset[str], PairAnswer] = {}
    for pair in answer.get("pairs") or []:
        said = pair.get("answer")
        if said not in ("same", "different", "unsure"):
            raise NoAnswer(f"Neither same, different nor unsure: {said}")
        answers[frozenset(pair.get("bills") or [])] = {
            "bills": list(pair["bills"]),
            "answer": said,
            "why": line(pair.get("why")),
        }
    for two in combinations(bills, 2):
        if frozenset(two) not in answers:
            raise NoAnswer(f"No answer on {' and '.join(two)}")
    differences: list[Difference] = []
    for each in answer.get("differences") or []:
        says = {bill: line((each.get("says") or {}).get(bill)) for bill in bills}
        if (
            line(each.get("what"))
            and all(says.values())
            and len({text.lower() for text in says.values()}) > 1
        ):
            differences.append({"what": line(each["what"]), "says": says})
    return {
        "pairs": list(answers.values()),
        "differences": differences[:MOST_DIFFERENCES],
    }


def read_proposal(texts: Mapping[str, str], ask: Ask = ask_openai) -> Reading:
    """Whether the bills of a proposal belong together, each two of them, and
    how they differ, from their texts by number."""
    groups = alike(texts)
    bills = [group[0] for group in groups]
    if len(bills) == 1:
        return for_all({"pairs": [], "differences": []}, groups)
    parts = [f"# {bill}\n\n{texts[bill][: MOST_TEXT // len(bills)]}" for bill in bills]
    for a, b in combinations(bills, 2):
        listed = "\n".join(
            f"- {a}: {each['first']}\n  {b}: {each['second']}"
            for each in passages(texts[a], texts[b])[:MOST_PASSAGES]
        )
        parts.append(f"# Where the words of {a} and {b} differ\n\n{listed}")
    return for_all(checked(ask(GUIDE, "\n\n".join(parts)), bills), groups)


def fingerprint(*texts: str) -> str:
    """Changes when a text does, so that bills are asked about once."""
    return hashlib.sha256("\0".join(texts).encode()).hexdigest()[:16]


def check_proposals(db: Any, court: int, ask: Ask = ask_openai) -> int:
    """Asks about each proposal whose bills, or their texts, are not those it was
    asked about before, and stores the answers. What it answered about two bills
    stands while their texts do. Returns how many it asked about."""
    session = f"generalCourts/{court}"
    found = db.collection(f"{session}/bills").select(["proposal"]).stream()
    proposals = {
        tuple(sorted(own, key=number_order))
        for bill in found
        if len(own := (bill.to_dict() or {}).get("proposal") or []) > 1
    }

    def text_of(bill_id: str) -> str:
        bill = db.document(f"{session}/bills/{bill_id}").get().to_dict() or {}
        return (bill.get("content") or {}).get("DocumentText") or ""

    asked = 0
    for bills in sorted(proposals, key=lambda own: number_order(own[0])):
        texts = {bill: text_of(bill) for bill in bills}
        kept = db.document(f"{session}/proposalDifferences/{bills[0]}")
        mark = fingerprint(*bills, *texts.values())
        if (kept.get().to_dict() or {}).get("texts") == mark:
            continue
        try:
            read = read_proposal(texts, ask)
        except NoAnswer as problem:
            # Asked again tomorrow. Until then the bills stay together.
            print(f"No answer on {', '.join(bills)}: {problem}")
            continue
        by = {"model": MODEL, "on": datetime.now(timezone.utc).date().isoformat()}
        for pair in read["pairs"]:
            check = db.document(f"{session}/proposalChecks/{'_'.join(pair['bills'])}")
            of_pair = fingerprint(*(texts[bill] for bill in pair["bills"]))
            if (check.get().to_dict() or {}).get("texts") != of_pair:
                check.set({**pair, **by, "texts": of_pair})
        # Last, so that one that failed half way is asked about again.
        kept.set(
            {
                "bills": list(bills),
                "differences": read["differences"],
                **by,
                "texts": mark,
            }
        )
        asked += 1
    print(f"Read {asked} of {len(proposals)} proposals of session {court}")
    return asked
