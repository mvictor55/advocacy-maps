import json

import pytest
from ask_model import NoAnswer
from current_law import Law, Laws
from pick_sub_issues import (
    GUIDE,
    ISSUES,
    SUB_ISSUE_IDS,
    pick_sub_issues,
    question,
    read_answer,
)
from score_sub_issue_picks import HERE, summary

HOMES = {"id": 5367, "reason": "Lets  towns\nallow more homes", "unsure": False}


def nothing(url: str) -> None:
    return None


def test_the_guide_has_every_issue_and_sub_issue():
    assert len(ISSUES) == 27 and len(SUB_ISSUE_IDS) > 200
    assert 5367 in SUB_ISSUE_IDS and "housing" in ISSUES
    assert "## How to pick" in GUIDE


def test_reads_the_title_the_text_and_the_laws_and_no_summary():
    law = Law("general", "40A", text="Zoning now.")
    asked, whole = question("An Act on homes", "SECTION 1.", Laws([law], []))
    assert whole
    for words in ("An Act on homes", "SECTION 1.", "Zoning now."):
        assert words in asked
    assert not question("An Act", "x" * 400_000, Laws([], []))[1]


def test_keeps_picks_and_what_ai_was_unsure_of():
    kind, picks = read_answer(
        {
            "kind": None,
            "sub_issues": [HOMES, {"id": "5474", "reason": "Rents", "unsure": True}],
        }
    )
    assert kind is None
    assert picks == [
        {"id": 5367, "reason": "Lets towns allow more homes"},
        {"id": 5474, "reason": "Rents", "unsure": True},
    ]


def test_picks_nothing_for_one_person_or_many_subjects():
    assert read_answer({"kind": "one-person", "sub_issues": [HOMES]}) == (
        "one-person",
        [],
    )
    assert read_answer({"kind": "many"}) == ("many", [])


def test_other_is_never_beside_another():
    other = {"id": "other", "issue": "housing", "reason": "Fits none", "unsure": False}
    assert read_answer({"sub_issues": [other]})[1] == [
        {"id": "other", "issue": "housing", "reason": "Fits none"}
    ]
    assert [pick["id"] for pick in read_answer({"sub_issues": [other, HOMES]})[1]] == [
        5367
    ]


@pytest.mark.parametrize(
    "answer",
    [
        {},
        {"sub_issues": [{"id": 1, "reason": ""}]},
        {"sub_issues": [{"id": "other", "issue": "homes"}]},
    ],
)
def test_turns_down_an_answer_that_breaks_the_rules(answer):
    with pytest.raises(NoAnswer):
        read_answer(answer)


def test_asks_again_once_and_is_unsure_where_a_law_is_missing():
    answers = iter([{"sub_issues": []}, {"sub_issues": [HOMES]}])
    asked = []

    def ask(instructions: str, text: str) -> dict:
        asked.append(text)
        return next(answers)

    found = pick_sub_issues(
        "An Act",
        "Section 1 of chapter 665 of the acts of 1956 is hereby repealed.",
        ask,
        nothing,
    )
    assert len(asked) == 2 and "could not be used" in asked[1]
    assert found["picks"][0]["unsure"] is True
    assert found["missingLaws"] == ["section 1 of chapter 665 of the acts of 1956"]


def test_is_sure_where_only_a_towns_charter_is_missing():
    found = pick_sub_issues(
        "An Act",
        "The charter of the city of Millbrook is hereby amended by adding a line.",
        lambda instructions, text: {"sub_issues": [HOMES]},
        nothing,
    )
    assert "unsure" not in found["picks"][0] and found["missingLaws"] == []


def test_scores_what_was_missed_and_what_was_added():
    base = {"bill": "H1", "title": "", "reasons": "", "unsure": []}
    told = summary(
        [
            {**base, "right": [1, 2], "picked": [1], "missed": [2], "added": []},
            {**base, "right": [3], "picked": [3, 4], "missed": [], "added": [4]},
            {**base, "right": [5], "picked": [5], "missed": [], "added": []},
        ]
    )
    assert "Missed: 1. Wrong ones added: 1. Exactly right on 1 proposals." in told


def test_every_answer_of_the_40_is_a_sub_issue():
    answers = json.loads((HERE / "sub_issue_answers.json").read_text())
    assert len(answers) == 40
    for answer in answers:
        assert set(answer["sub_issues"]) <= SUB_ISSUE_IDS
        assert set(answer["unsure"]) <= set(answer["sub_issues"])
