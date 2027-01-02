import re
from itertools import combinations

import pytest
from ask_model import NoAnswer
from same_proposal import GUIDE, check_proposals, named, passages, read_proposal

SIX = "Shelter is open to people who have lived here for six months."
THREE = "Shelter is open to people who have lived here for three months."
LIVED = "Time lived here"
VETERANS = f"{THREE} Veterans do not have to wait."


def answering(answer: str, says: dict[str, str] | None = None):
    """A model that gives every two bills one answer, and what it was asked."""
    asked: list[str] = []

    def ask(instructions: str, text: str) -> dict:
        asked.append(text)
        bills = re.findall(r"^# ([HS]\d+)$", text, re.M)
        return {
            "pairs": [
                {
                    "bills": list(two),
                    "answer": answer,
                    "why": f"{named(two[0])} asks\nfor six months.",
                }
                for two in combinations(bills, 2)
            ],
            "differences": [
                {"what": LIVED, "says": says or {bill: bill for bill in bills}}
            ],
        }

    return ask, asked


def test_shows_the_words_that_differ():
    [found] = passages(SIX, THREE)
    assert "six" in found["first"] and "three" in found["second"]


def test_asks_with_every_text():
    ask, asked = answering("same", {"H9": "Six months", "S10": "Three\nmonths"})
    found = read_proposal({"S10": VETERANS, "H9": SIX}, ask)
    assert found["pairs"] == [
        {
            "bills": ["H9", "S10"],
            "answer": "same",
            "why": "H.9 asks for six months.",
            "by": "ai",
        }
    ]
    assert found["differences"] == [
        {"what": LIVED, "says": {"H9": "Six months", "S10": "Three months"}}
    ]
    assert asked[0].index(SIX) < asked[0].index(VETERANS)


def test_asks_nothing_about_texts_the_fixed_rule_finds_the_same():
    ask, asked = answering("different")
    edition = "Section 1, as appearing in the 2024 Official Edition, is amended."
    found = read_proposal({"H1": edition, "S2": "SECTION 1 is amended"}, ask)
    assert [pair["answer"] for pair in found["pairs"]] == ["same"]
    assert found["differences"] == []
    assert asked == []


def test_reads_one_of_two_bills_with_the_same_text_for_both():
    ask, asked = answering("different", {"H9": "Six months", "S10": "Three months"})
    found = read_proposal({"H9": SIX, "S10": VETERANS, "S90": SIX}, ask)
    assert "S90" not in asked[0]
    assert found["pairs"] == [
        {
            "bills": ["H9", "S10"],
            "answer": "different",
            "why": "H.9 asks for six months.",
            "by": "ai",
        },
        {
            "bills": ["H9", "S90"],
            "answer": "same",
            "why": "The texts are the same.",
            "by": "rule",
        },
        # Each page names its own bill.
        {
            "bills": ["S10", "S90"],
            "answer": "different",
            "why": "S.90 asks for six months.",
            "by": "ai",
        },
    ]
    assert found["differences"][0]["says"] == {
        "H9": "Six months",
        "S10": "Three months",
        "S90": "Six months",
    }


def test_turns_down_any_other_answer_and_one_that_leaves_out_two_bills():
    both = {"H9": SIX, "S10": VETERANS}
    with pytest.raises(NoAnswer):
        read_proposal(both, answering("maybe")[0])
    with pytest.raises(NoAnswer):
        read_proposal(both, lambda *_: {"pairs": []})


@pytest.mark.parametrize(
    "says",
    [
        {"H9": "Six months"},
        {"H9": "Six months", "S10": " "},
        {"H9": "Six months", "S10": "six months"},
    ],
)
def test_leaves_out_a_difference_that_shows_none(says: dict[str, str]):
    ask, _ = answering("same", says)
    assert read_proposal({"H9": SIX, "S10": VETERANS}, ask)["differences"] == []


def test_asks_nothing_where_only_numbers_differ_and_lists_them():
    ask, asked = answering("different")
    five = SIX.replace("six", "5")
    found = read_proposal({"H9": SIX, "S10": THREE, "S12": five}, ask)
    assert asked == []
    assert {(pair["answer"], pair["by"]) for pair in found["pairs"]} == {
        ("same", "rule")
    }
    assert found["differences"] == [
        {
            "what": "Length of time",
            "says": {"H9": "six months", "S10": "three months", "S12": "5 months"},
        }
    ]


def test_what_the_rule_settled_stands_where_ai_reads_the_rest():
    ask, asked = answering("different")
    found = read_proposal({"H9": SIX, "S10": THREE, "S12": VETERANS}, ask)
    assert len(asked) == 1
    said = {tuple(pair["bills"]): pair["answer"] for pair in found["pairs"]}
    assert said == {
        ("H9", "S10"): "same",
        ("H9", "S12"): "different",
        ("S10", "S12"): "different",
    }


def test_the_guide_goes_by_subject_alone():
    """Another number, or something one bill adds, is "same", and no doubt."""
    rules = re.split(r'^- \*\*`"(\w+)"`\*\*', GUIDE, flags=re.M)
    same, different, unsure = (
        rules[rules.index(answer) + 1] for answer in ("same", "different", "unsure")
    )
    assert "about the same subject" in same
    assert "even when it is the main number in the bill" in same
    assert "such as an exemption, a duty or a group of people" in same
    assert "about different subjects" in different
    assert "whether they are about the same subject" in unsure


class Doc:
    """As much of a Firestore document as the check uses."""

    def __init__(self, store: dict, path: str):
        self.store, self.path = store, path

    def get(self):
        return self

    def to_dict(self):
        return self.store.get(self.path)

    def set(self, value):
        self.store[self.path] = value


class Db:
    def __init__(self, store: dict):
        self.store = store

    def document(self, path: str):
        return Doc(self.store, path)

    def collection(self, path: str):
        self.path = path
        return self

    def select(self, fields):
        return self

    def stream(self):
        return [Doc(self.store, key) for key in list(self.store) if self.path in key]


def test_asks_about_each_proposal_once():
    at = "generalCourts/195/bills/"
    both = ["H9", "S10"]
    store = {
        at + "S10": {"proposal": both, "content": {"DocumentText": VETERANS}},
        at + "H9": {"proposal": both, "content": {"DocumentText": SIX}},
        at + "H11": {"content": {"DocumentText": SIX}},
    }
    ask, asked = answering("unsure")
    assert check_proposals(Db(store), 195, ask) == 1
    saved = store["generalCourts/195/proposalChecks/H9_S10"]
    assert (saved["bills"], saved["answer"]) == (both, "unsure")
    table = store["generalCourts/195/proposalDifferences/H9"]
    assert table["bills"] == both
    assert table["differences"] == [{"what": LIVED, "says": {"H9": "H9", "S10": "S10"}}]
    assert check_proposals(Db(store), 195, ask) == 0
    assert len(asked) == 1


def test_reads_again_when_a_bill_joins_and_keeps_what_it_said_of_two():
    at = "generalCourts/195/"
    three = ["H9", "S10", "S12"]
    store = {
        f"{at}bills/{bill}": {"proposal": three[:2], "content": {"DocumentText": text}}
        for bill, text in (("H9", SIX), ("S10", VETERANS))
    }
    check_proposals(Db(store), 195, answering("same")[0])
    store[f"{at}bills/S12"] = {"content": {"DocumentText": f"{SIX} Students too."}}
    for bill in three:
        store[f"{at}bills/{bill}"]["proposal"] = three
    assert check_proposals(Db(store), 195, answering("different")[0]) == 1
    said = {
        pair: store[f"{at}proposalChecks/{pair}"]["answer"]
        for pair in ("H9_S10", "H9_S12", "S10_S12")
    }
    assert said == {"H9_S10": "same", "H9_S12": "different", "S10_S12": "different"}
