import pytest
from ask_model import NoAnswer
from same_proposal import check_proposals, compare, differences

SIX = "Shelter is open to people who have lived here for six months."
THREE = "Shelter is open to people who have lived here for three months."


def answering(answer: str):
    asked: list[str] = []

    def ask(instructions: str, text: str) -> dict:
        asked.append(text)
        return {
            "answer": answer,
            "differs": [{"first": "six months", "second": "three months"}],
            "why": "The first asks\nfor six months.",
        }

    return ask, asked


def test_shows_the_words_that_differ():
    [found] = differences(SIX, THREE)
    assert "six" in found["first"] and "three" in found["second"]


def test_asks_with_both_texts():
    ask, asked = answering("different")
    found = compare(SIX, THREE, ask)
    assert found["answer"] == "different"
    assert found["why"] == "The first asks for six months."
    assert SIX in asked[0] and THREE in asked[0]


def test_asks_nothing_about_texts_the_fixed_rule_finds_the_same():
    ask, asked = answering("different")
    edition = "Section 1, as appearing in the 2024 Official Edition, is amended."
    assert compare(edition, "SECTION 1 is amended", ask)["answer"] == "same"
    assert asked == []


def test_turns_down_any_other_answer():
    with pytest.raises(NoAnswer):
        compare(SIX, THREE, answering("maybe")[0])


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


def test_asks_about_each_pair_once():
    at = "generalCourts/195/bills/"
    both = ["H9", "S10"]
    store = {
        at + "S10": {"proposal": both, "content": {"DocumentText": THREE}},
        at + "H9": {"proposal": both, "content": {"DocumentText": SIX}},
        at + "H11": {"content": {"DocumentText": SIX}},
    }
    ask, asked = answering("unsure")
    assert check_proposals(Db(store), 195, ask) == 1
    saved = store["generalCourts/195/proposalChecks/H9_S10"]
    assert (saved["bills"], saved["answer"]) == (both, "unsure")
    assert asked[0].index(SIX) < asked[0].index(THREE)
    assert check_proposals(Db(store), 195, ask) == 0
