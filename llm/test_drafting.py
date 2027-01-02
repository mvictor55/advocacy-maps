import pytest
from drafting import differing, read, settled

LAW = (
    "SECTION 1. Section 5 of chapter 12 of the General Laws, as appearing in the 2022 "
    "Official Edition, is hereby amended by inserting after section 5 the following new "
    "section:- Section 5A. (a) The board may keep a list of ponds for 30 days. No pond "
    "shall be filled."
)


@pytest.mark.parametrize(
    ("said", "instead"),
    [
        (
            " of the General Laws, as appearing in the 2022 Official Edition,",
            ", as so appearing,",
        ),
        (", as appearing in the 2022 Official Edition,", ""),
        (
            ", as appearing in the 2022 Official Edition,",
            " as it appears in the 2020 edition",
        ),
        ("Section 5A.", "Section 5B."),
        ("SECTION 1. ", ""),
        ("(a) ", ""),
        ("the following new section:-", "the following section:"),
        ("list of ponds", "list  of\n\tponds"),
        ("is hereby amended", "is hereby further amended"),
        ("30 days", "thirty days"),
        # A number is the same proposal too, and is listed.
        ("30 days", "60 days"),
    ],
)
def test_settles_drafting_and_values(said: str, instead: str):
    assert said in LAW
    assert settled(LAW, LAW.replace(said, instead))


@pytest.mark.parametrize(
    ("said", "instead"),
    [
        ("No pond shall", "A pond shall"),
        ("board may", "board shall"),
        ("may keep", "may not keep"),
        ("list of ponds", "list of any ponds"),
        ("list of ponds", "list of lakes"),
        # Another law is for AI to look at.
        ("chapter 12", "chapter 13"),
    ],
)
def test_leaves_a_word_that_means_something_to_ai(said: str, instead: str):
    assert said in LAW
    assert not settled(LAW, LAW.replace(said, instead))


def test_lists_the_values_that_differ():
    texts = {
        "H1": "By July 1, 2027, pay $5,000 or ten per cent within 30 days.",
        "S2": "By july 1, 2028, pay $5,000 or 12 percent within thirty days.",
    }
    assert differing(texts) == [
        ("Date", {"H1": "July 1, 2027", "S2": "July 1, 2028"}),
        ("Percentage", {"H1": "ten%", "S2": "12%"}),
    ]


def test_knows_what_kind_of_value_it_is():
    _, values = read("on May 5, 2027, 3 members may pay 5 million dollars for 2 years")
    assert [value.kind for value in values] == ["date", "number", "money", "time"]
