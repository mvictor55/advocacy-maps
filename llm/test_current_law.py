import json

from current_law import Law, Laws, as_text, find_laws, laws_for, shorten


def labels(text: str) -> list[str]:
    return [law.label for law in find_laws(text)]


def test_finds_the_sections_a_bill_edits():
    assert labels(
        "\tSECTION 1. Section 9 of chapter 23B of the General Laws, as appearing in "
        "the 2024 Official Edition, is hereby amended by striking out subsection (b) "
        "and inserting in place thereof the following:-\r\n\t(b) as in section 1 of "
        "chapter 40B.\r\n\tSECTION 2. Said chapter 23B is hereby further amended by "
        "striking out section 30.\r\n\tSECTION 3. Sections 28, 52 and 144 of chapter 150 "
        "of the acts of 2024 are hereby repealed."
    ) == [
        "section 9 of chapter 23B",
        "section 30 of chapter 23B",
        "section 28 of chapter 150 of the acts of 2024",
        "section 52 of chapter 150 of the acts of 2024",
        "section 144 of chapter 150 of the acts of 2024",
    ]


def test_leaves_out_a_law_a_bill_only_names():
    assert labels("A grant as defined in section 1 of chapter 40B may be made.") == []
    assert labels(
        "Section 5 of chapter 59 of the General Laws, as most recently amended by "
        "section 3 of chapter 2 of the acts of 2023, is hereby amended by adding the "
        "following clause:-"
    ) == ["section 5 of chapter 59"]


def test_knows_an_act_named_before_and_a_budgets_items():
    assert labels(
        "SECTION 1. Section 2 of chapter 665 of the acts of 1956 is hereby repealed.\n"
        "SECTION 2. Section 4 of said chapter 665 is hereby amended by striking it out.\n"
        "SECTION 3. Item 7004-0101 in section 2 of chapter 9 of the acts of 2025 is "
        "hereby amended by adding the following words:- ; provided"
    ) == [
        "section 2 of chapter 665 of the acts of 1956",
        "section 4 of chapter 665 of the acts of 1956",
        "item 7004-0101 in section 2 of chapter 9 of the acts of 2025",
    ]


def test_says_where_a_new_section_would_go():
    [law] = find_laws(
        "Chapter 111 of the General Laws is hereby amended by inserting after section "
        "5S the following section:-\nSection 5T."
    )
    assert (law.label, law.after, law.whole) == ("chapter 111", "5S", False)
    [law] = find_laws("Chapter 40P of the General Laws is hereby repealed.")
    assert (law.label, law.whole) == ("chapter 40P", True)


SITE = {
    "Chapters/23B/Sections/30": {
        "Name": "Emergency housing",
        "Text": "Section 30. A program.",
    },
    "Chapters/40A": {"Name": "ZONING", "Sections": [{"Code": "2 to 4"}]},
    "Chapters/40A/Sections/2%20to%204": {"Name": "Repealed", "Text": "Repealed, 1975."},
    "SessionLaws/2024/150": {
        "Title": "AN ACT ON HOMES",
        "ChapterText": "<p>SECTION 27. One.</p><p>SECTION 28. Two.</p><p>More of two.</p>"
        "<p>SECTION 29. Three.</p>",
    },
    "SessionLaws/2025/9": {
        "Title": "THE BUDGET",
        "ChapterText": "<p>7004-0100 For the office</p><p>7004-0101 For shelter, which "
        "item 7004-0108 adds to</p><p>7004-0102 For grants</p>",
    },
}


def fetch(url: str) -> str | None:
    found = SITE.get(url.split("/api/")[-1])
    return json.dumps(found) if found else None


def test_reads_each_law_and_says_which_it_could_not():
    laws = laws_for(
        "Section 30 of chapter 23B is hereby repealed.\n"
        "Section 3 of chapter 40A is hereby repealed.\n"
        "Section 28 of chapter 150 of the acts of 2024 is hereby repealed.\n"
        "Item 7004-0101 in section 2 of chapter 9 of the acts of 2025 is hereby amended.\n"
        "Section 1 of chapter 665 of the acts of 1956 is hereby repealed.",
        fetch,
    )
    texts = [law.text or "" for law in laws.read]
    assert texts[0] == "Emergency housing\nSection 30. A program."
    assert texts[1].startswith("Repealed")
    assert texts[2].endswith("SECTION 28. Two.\nMore of two.")
    assert texts[3].endswith("7004-0101 For shelter, which item 7004-0108 adds to")
    assert [law.label for law in laws.missing] == [
        "section 1 of chapter 665 of the acts of 1956"
    ]
    assert "Not found on the Legislature's site: section 1" in as_text(laws)
    assert as_text(Laws([], [])) == "The bill changes no law by name."


def test_cuts_a_long_law_to_its_start_and_what_the_bill_speaks_of():
    text = "Start. " + "x" * 30_000 + " the words struck out " + "y" * 30_000
    short = shorten(
        Law("general", "1", text=text, said="striking “the words struck out”")
    )
    assert short.startswith("Start.") and "the words struck out" in short
    assert len(short) < 13_000 and "[part left out]" in short
