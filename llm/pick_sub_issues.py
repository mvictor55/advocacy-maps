"""Picks a bill's sub-issues with AI, by what the bill would change.

It reads the bill's title, its full text and the current text of each law it
would change (current_law.py). It does not read the AI summary. It picks from
MAPLE's sub-issues by the rules in sub_issue_guide.md, which is the one place
they are written: `yarn index-sorted-bills` makes that file from
docs/sorting-rules.md and the list of sub-issues.

What it picks is stored on the bill, in `subIssues` (SubIssues below). The site
and the daily jobs read it there (functions/src/shared/picks.ts), and join the
picks of a proposal's bills. A person can overrule it by putting the bill on a
list in functions/src/shared/sortedBills.

It runs for a new bill only where the switch AI_SORTING is on (switches.py).
score_sub_issue_picks.py measures it against picks a person checked.
"""

import re
from pathlib import Path
from typing import Literal, TypedDict

from ask_model import MODEL, Ask, NoAnswer, ask_openai
from current_law import Fetch, Laws, as_text, fetch, laws_for

GUIDE = (Path(__file__).parent / "sub_issue_guide.md").read_text(encoding="utf-8")

# "- 5367 Zoning and building more homes: ..." and "### Housing (housing)"
SUB_ISSUE_IDS = {int(number) for number in re.findall(r"(?m)^- (\d+) ", GUIDE)}
ISSUES = set(re.findall(r"(?m)^### .* \(([\w-]+)\)$", GUIDE))

# How much of a bill and its laws fits beside the guide in one question.
MOST_TEXT = 300_000

# The kinds of bill with no sub-issue, by the names the site has for them.
Kind = Literal["one-person", "many"]


class Pick(TypedDict, total=False):
    # A sub-issue's number, or "other" for a bill that fits none of `issue`.
    id: int | str
    issue: str
    reason: str
    # Left out where AI was sure. The site never shows it.
    unsure: bool


class SubIssues(TypedDict):
    kind: Kind | None
    picks: list[Pick]
    # The laws the bill would change that the Legislature's site doesn't have.
    missingLaws: list[str]
    model: str


def question(title: str, text: str, laws: Laws) -> tuple[str, bool]:
    """What the model reads of a bill, and whether all of it fitted."""
    current = as_text(laws)
    room = max(0, MOST_TEXT - len(text))
    whole = len(text) + len(current) <= MOST_TEXT
    return (
        f"# Title\n\n{title}\n\n"
        f"# Full text\n\n{text[:MOST_TEXT]}\n\n"
        f"# Current text of the laws it would change\n\n{current[:room]}"
    ), whole


def read_answer(answer: dict) -> tuple[Kind | None, list[Pick]]:
    """The answer in the form it is stored in. Raises NoAnswer for one that
    breaks the guide's own rules, such as a sub-issue that doesn't exist."""
    kind = answer.get("kind")
    if kind in ("one-person", "many"):
        return kind, []
    picks: list[Pick] = []
    for each in answer.get("sub_issues") or []:
        reason = " ".join(str(each.get("reason") or "").split())
        named = str(each.get("id"))
        pick: Pick
        if named == "other" and each.get("issue") in ISSUES:
            pick = {"id": "other", "issue": each["issue"], "reason": reason}
        elif named.isdigit() and int(named) in SUB_ISSUE_IDS:
            pick = {"id": int(named), "reason": reason}
        else:
            raise NoAnswer(f"No sub-issue {named}")
        if each.get("unsure") is not False:
            pick["unsure"] = True
        if not any(pick["id"] == other["id"] for other in picks):
            picks.append(pick)
    if not picks:
        raise NoAnswer("No sub-issue picked")
    # "Other" is only for a bill that fits no sub-issue.
    named_picks = [pick for pick in picks if pick["id"] != "other"]
    return None, named_picks or picks[:1]


def pick_sub_issues(
    title: str, text: str, ask: Ask = ask_openai, fetch: Fetch = fetch
) -> SubIssues:
    """A bill's sub-issues. Asks once more where the first answer can't be used."""
    laws = laws_for(text, fetch)
    asked, whole = question(title, text, laws)
    try:
        kind, picks = read_answer(ask(GUIDE, asked))
    except NoAnswer as problem:
        again = f"{asked}\n\n(Your last answer could not be used: {problem}.)"
        kind, picks = read_answer(ask(GUIDE, again))
    # A town's charter is no law the Legislature's site could have, and a bill
    # to change one says what it does.
    missing = [law for law in laws.missing if law.kind != "charter"]
    if missing or not whole:
        for pick in picks:
            pick["unsure"] = True
    return {
        "kind": kind,
        "picks": picks,
        "missingLaws": [law.label for law in missing],
        "model": MODEL,
    }
