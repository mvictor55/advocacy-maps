"""The fixed rule that settles two bills of a proposal without asking AI.

Bills with nearly the same text often differ in nothing but drafting: "of the
General Laws", "as so appearing", how sections are numbered, or spacing. Others
differ only in dates, amounts, percentages and lengths of time. Both are the same
proposal, and there is nothing for AI to decide. `settled` says so where what is
left of the two texts, once those are taken out, is the same.

What is taken out is listed here, and nothing else is. So a word that changes what a
bill does, such as "not", "no", "may", "shall" or "any", is always left for AI.

`differing` lists the values that the bills give differently, for the table on the
proposal's page. functions/src/shared/omnibus/values.ts reads values the same way
where it compares a proposal with a bill that carries it.
"""

import re
from typing import Mapping, NamedTuple

Number = r"\d+[a-z]*(?: ?(?:[½¼¾]|\d/\d))?"
Numbers = rf"{Number}(?:(?:,? (?:and|or|to|through)|,) {Number})*"

# Stock wording that says where the law was printed or last changed, or how a change
# is made. Each can be there or not, and the bill does the same.
DRAFTING = [
    # "as most recently amended by section 4 of chapter 98 of the acts of 2022"
    rf",?\s*\bas (?:so |most |recently |last |further |first )*(?:appearing|amended|inserted|added)"
    rf"(?: (?:in|by) (?:the )?(?:\d{{4}} official edition(?: of the general laws)?|(?:sections? {Numbers} of )?chapter {Number} of the acts of \d{{4}}))?\s*,?",
    # "chapter 127 as it appears in the 2014 official edition"
    r",?\s*\b(?:as|at) it appears\b",
    r"\b(?:in|of) (?:the )?\d{4} (?:official )?edition\b\s*,?",
    r"\bof the (?:massachusetts )?general laws\b",
    r"\bin its entirety\b",
    r"\bthe following (?:\w+ )?(?:new )?(?:sub)?(?:section|paragraph|clause|sentence|chapter|definition|word|words|figure)s?\b",
    r"\bnew (?=(?:sub)?(?:section|paragraph|clause|sentence|chapter|definition)s?\b)",
    r"\b(?:in place|in lieu|instead) thereof\b",
    r"\bin lines? \d+(?:(?:,? (?:and|to)|,) \d+)*(?:,? inclusive)?\s*,?",
    r"\b(?:hereby|further|said|the|a|an)\b",
]
# The same thing said in two ways.
SAME = [
    (r"\bstriking(?: out)?\b|\bdeleting\b|\bremoving\b", "striking"),
    (r"\badding(?: at the end)?\b", "inserting"),
    (r"\bper ?cent(?:um)?\b", "%"),
]
# Which law a bill changes is no drafting, and no number to leave blank.
NAMES_A_LAW = r"\b(chapters?|acts of|resolves of) (?=\d)"
# How a bill numbers its own parts and the law's: "SECTION 2.", "(b)", "section 35AA",
# "iv." at the start of a line.
NUMBERING = [
    rf"\b(?:sub-?)?(?:section|paragraph|clause|subclause)s? (?:\(?{Numbers}\)?)?",
    r"\((?:[a-z]{1,2}|[ivx]+|\d{1,3}[a-z]?(?:½| ?1/2)?)\)",
    r"^\s*[\"“]?(?:[a-z]|[ivx]+|\d{1,2})[.)](?=\s)",
]

SMALL = (
    "zero one two three four five six seven eight nine ten eleven twelve thirteen "
    "fourteen fifteen sixteen seventeen eighteen nineteen"
).split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
LARGE = {"hundred": 100, "thousand": 1_000, "million": 1_000_000}
WORD = rf"(?:{'|'.join([*SMALL, *TENS, *LARGE])})"
AMOUNT = (
    r"(?:\d+(?:,\d{3})*(?:\.\d+)?(?: ?(?:[½¼¾]|\d/\d))?(?: (?:hundred|thousand|million))?"
    rf"|{WORD}(?:(?:-| and | ){WORD})*)"
)
MONTH = (
    "(?:january|february|march|april|may|june|july|august|september|october"
    "|november|december)"
)
TIME = (
    r"(?:(?:calendar|business|working|consecutive|school|fiscal|taxable) )?"
    r"(?:minute|hour|day|week|month|year)s?"
)
VALUE = re.compile(
    rf"(?P<date>\b{MONTH} \d{{1,2}}(?:st|nd|rd|th)?(?:,? \d{{4}})?\b|\b{MONTH},? \d{{4}}\b)"
    rf"|(?P<money>\$ ?{AMOUNT}|\b{AMOUNT} dollars?\b)"
    rf"|(?P<percent>\b{AMOUNT} ?%)"
    rf"|(?P<time>\b{AMOUNT}[- ]{TIME}\b)"
    rf"|(?P<number>\b{AMOUNT}(?![\w/]))"
)
# What a column of the table is called.
KINDS = {
    "date": "Date",
    "money": "Amount of money",
    "percent": "Percentage",
    "time": "Length of time",
    "number": "Number",
}


class Value(NamedTuple):
    kind: str
    # As the text has it.
    text: str
    # The same however it is written: "180 days" and "one hundred and eighty days".
    worth: str


def amount(text: str) -> float | None:
    """ "one hundred and eighty" as 180."""
    figures = re.match(r"\$? ?([\d,]*\d(?:\.\d+)?)(?: ?(½|¼|¾|\d/\d))?", text)
    words = re.findall(r"[a-z]+", text)
    if figures:
        part = {"½": 0.5, "¼": 0.25, "¾": 0.75}.get(figures[2] or "", 0.0)
        if figures[2] and "/" in figures[2]:
            over, under = figures[2].split("/")
            part = int(over) / max(int(under), 1)
        total = float(figures[1].replace(",", "")) + part
        for word in words:
            total *= LARGE.get(word, 1)
        return total
    total, now = 0.0, 0.0
    for word in words:
        if word in SMALL:
            now += SMALL.index(word)
        elif word in TENS:
            now += (TENS.index(word) + 2) * 10
        elif word == "hundred":
            now = (now or 1) * 100
        elif word in LARGE:
            total, now = total + (now or 1) * LARGE[word], 0.0
        elif word != "and":
            break
    return total + now


def worth(kind: str, text: str) -> str:
    if kind == "date":
        return re.sub(r"(?<=\d)(?:st|nd|rd|th)|,", "", text)
    unit = re.search(r"(minute|hour|day|week|month|year)s?$", text)
    return f"{amount(text)} {unit[1] if kind == 'time' and unit else ''}"


def read(text: str) -> tuple[str, list[Value]]:
    """What is left of a text with the drafting taken out and a blank for each value,
    and the values."""
    plain = re.sub(r"[^\S\n]+", " ", text).replace("’", "'").lower()
    for drafting in DRAFTING:
        plain = re.sub(drafting, " ", plain)
    for said, same in SAME:
        plain = re.sub(said, same, plain)
    plain = re.sub(NAMES_A_LAW, r"\1", plain)
    for numbering in NUMBERING:
        plain = re.sub(numbering, " ", plain, flags=re.M)
    plain = re.sub(r"\s+", " ", plain)
    values: list[Value] = []

    def blank(found: re.Match[str]) -> str:
        kind = found.lastgroup or "number"
        values.append(Value(kind, found[0], worth(kind, found[0])))
        return "#"

    # Spacing is drafting too: "health care" and "healthcare".
    return re.sub(r"[^a-z0-9#$%]+", "", VALUE.sub(blank, plain)), values


def settled(first: str, second: str) -> bool:
    """Whether two texts differ in nothing but drafting and values."""
    return read(first)[0] == read(second)[0]


def shown(value: Value) -> str:
    """A value as readers see it: "July 1, 2027", "10%"."""
    text = re.sub(r" ?%", "%", value.text)
    return text[0].upper() + text[1:] if value.kind == "date" else text


def differing(texts: Mapping[str, str]) -> list[tuple[str, dict[str, str]]]:
    """The values that bills give differently, where they differ in nothing else but
    drafting: a heading for each kind, and what each bill says."""
    values = {bill: read(text)[1] for bill, text in texts.items()}
    bills = list(texts)
    found: dict[str, list[tuple[str, ...]]] = {}
    for same_place in zip(*values.values()):
        if len({value.worth for value in same_place}) > 1:
            row = tuple(shown(value) for value in same_place)
            rows = found.setdefault(same_place[0].kind, [])
            if row not in rows:
                rows.append(row)
    return [
        (
            KINDS[kind],
            {bill: "; ".join(row[i] for row in rows) for i, bill in enumerate(bills)},
        )
        for kind, rows in found.items()
    ]
