"""The current text of each law a bill would change, from malegislature.gov.

A bill that says only "Section 30 of chapter 23B is hereby repealed" says nothing
of what it would do until that section is read. `laws_for` finds the laws a bill
edits and reads each of them:

- sections of the General Laws ("section 30 of chapter 23B of the General Laws");
- yearly acts and their sections ("section 28 of chapter 150 of the acts of
  2024"), as they were passed;
- a budget's line items ("item 7004-0101 in section 2 of chapter 9 of the acts of
  2025");
- articles of amendment to the state constitution.

The Legislature's site has acts from 1997 on. An older one, and any law its site
doesn't have, comes back with no text, so that whoever reads the bill knows.

Only laws a bill edits count. One it names in passing ("as defined in section 1
of chapter 40B") is left out.

Used by pick_sub_issues.py. To see what it finds for some bills of the current
session:

    python3 current_law.py H1508 H1490
"""

import html
import json
import re
import sys
from dataclasses import dataclass, field, replace
from typing import Callable
from urllib.parse import quote

import requests

SITE = "https://malegislature.gov"

# How much of one law, and of all of a bill's laws, is worth reading.
MOST_OF_A_LAW = 12_000
MOST_LAWS = 40
MOST_OF_LAWS = 120_000
# The sections read of a chapter that a bill would take out whole.
MOST_SECTIONS = 12


@dataclass(frozen=True)
class Law:
    """A law a bill would change, and its text once read."""

    kind: str  # "general", "act", "constitution" or "charter"
    # The number of the chapter or the article.
    chapter: str
    section: str | None = None
    year: str | None = None
    # A budget's line item.
    item: str | None = None
    # The section a new one would come after.
    after: str | None = None
    # Whether the bill would take out the whole chapter.
    whole: bool = False
    text: str | None = field(default=None, compare=False)
    # What the bill's own sentence says, to find the passage in a long law.
    said: str = field(default="", compare=False, repr=False)

    @property
    def label(self) -> str:
        if self.kind == "charter":
            return f"the charter of {self.chapter}"
        if self.kind == "constitution":
            return f"article {self.chapter} of amendment to the constitution"
        where = f"chapter {self.chapter}"
        where += f" of the acts of {self.year}" if self.year else ""
        if self.section:
            where = f"section {self.section} of {where}"
        return f"item {self.item} in {where}" if self.item else where


NUMBER = r"\d+[A-Z]*(?:\s?½|\s?1/2)?"
# "28, 52 and 144", "5A to 5C, inclusive"
NUMBERS = rf"{NUMBER}(?:(?:\s?,\s?(?:and |or )?| and | or | to | through |-){NUMBER})*"

VERB = re.compile(
    r"\b(?:is|are|be|shall be)(?: (?:hereby|further|also))*"
    r" (?:amended|repealed|deleted|rescinded|revoked|annulled|stricken|struck|inserted|added)\b"
    r"|\bhereby (?:amend|repeal)s?\b",
    re.I,
)
# Where the sentence with the verb began.
START = re.compile(r"\bSECTIONS? \d+[A-Z]?\s?[.:]|[\r\n]|[.;:][”\"’']?\s+(?=[A-Z(])")
# Where the new words begin, or the sentence ends.
NEW_WORDS = re.compile(r"[:;]\s?[-–—]|\.\s?[-–—]|[\r\n]|\.\s+(?=[A-Z])")
# "as appearing in the 2024 Official Edition", "as most recently amended by
# section 3 of chapter 5 of the acts of 2020"
ASIDE = re.compile(
    r",?\s*\b(?:as|and|which was)\s+(?:(?:so|most|recently|last|previously|originally|further|first)\s+)*"
    r"(?:appearing|amended|inserted|added|established|enacted|appears)\b"
    r"(?:\s(?:in|by|under)\b)?(?:[^,;:]|,(?= (?:and )?\d))*",
    re.I,
)
CHAPTER = re.compile(
    r"\bchapters? (\d+[A-Z]*(?:\s?½|\s?1/2)?)(?![\w-])(?:\s?,?\s?of the (general laws|acts|resolves)(?: of (?:the year )?(\d{4}))?)?",
    re.I,
)
SAID_CHAPTER = re.compile(r"\b(?:said|such) chapter\b(?! \d)", re.I)
SECTIONS = re.compile(rf"\bsections? ({NUMBERS})", re.I)
ITEMS = re.compile(r"\b\d{4}-\d{4}\b")
ARTICLES = re.compile(
    r"\barticles? ([IVXLC]+|\d+)\b(?=[^.;]{0,60}\bamendment)|\bconstitution\b[^.;]{0,80}?\barticle ([IVXLC]+)\b",
    re.I,
)
CHARTER = re.compile(
    r"\bcharter (?:of|for) (?:the )?((?:city|town|county)(?: known as)?(?: of)?(?: the (?:city|town) of)? [A-Z][\w-]+(?: [A-Z][\w-]+)*)"
)
TAKES_OUT = re.compile(r"\b(?:repeal|str[iu](?:k|ck)|delet|rescind|revok|annul)", re.I)


def _half(number: str) -> str:
    """ "92A½" and "92A 1/2" as one."""
    return re.sub(r"\s?(?:½|1/2)$", " 1/2", number)


def _numbers(listed: str) -> list[str]:
    """The numbers in "28, 52 and 144". Of "5 to 9" it has the two ends and the
    whole numbers between them."""
    found: list[str] = []
    for part in re.split(r"\s?,\s?(?:and |or )?| and | or ", listed):
        ends = [end.strip() for end in re.split(r" to | through |-", part)]
        if len(ends) == 2 and all(end.isdigit() for end in ends):
            first, last = int(ends[0]), int(ends[1])
            if 0 < last - first <= 30:
                found += [str(number) for number in range(first, last + 1)]
                continue
        found += ends
    return [_half(number) for number in found if number]


def _sentences(text: str) -> list[tuple[str, str]]:
    """Each sentence that changes a law, cut in two at its verb: what it changes
    and how. The new words it would put in are left out."""
    cut = []
    for verb in VERB.finditer(text):
        before = text[max(0, verb.start() - 600) : verb.start()]
        starts = list(START.finditer(before))
        after = text[verb.end() : verb.end() + 500]
        end = NEW_WORDS.search(after)
        cut.append(
            (
                before[starts[-1].end() if starts else 0 :],
                verb.group() + (after[: end.start()] if end else after),
            )
        )
    return cut


def find_laws(bill_text: str) -> list[Law]:
    """The laws a bill would change, in its order, none of them read yet."""
    text = re.sub(r"[ \t\u00a0]+", " ", bill_text or "")
    # A few bills write "ch. 4, s. 7" and "§ 7".
    text = re.sub(r"\b[Cc]h?\. ?(?=\d)", "chapter ", text)
    text = re.sub(r"(?:§+|\b[Ss]\.) ?(?=\d)", "section ", text)
    laws: list[Law] = []
    # The acts named so far, for "section 5 of said chapter 665".
    acts: dict[str, str] = {}
    last: tuple[str, str | None] | None = None
    # A later sentence often names only "said chapter".
    for subject, change in _sentences(text):
        said = f"{subject} {change}"
        subject = ASIDE.sub(" ", subject)
        items = ITEMS.findall(subject) or ITEMS.findall(change)

        for article in ARTICLES.finditer(subject):
            laws.append(
                Law(
                    "constitution",
                    (article[1] or article[2]).upper(),
                    said=said,
                )
            )
        if charter := CHARTER.search(subject):
            laws.append(Law("charter", f"the {charter[1]}", said=said))

        chapters: list[tuple[int, str, str | None]] = []
        for named in CHAPTER.finditer(subject):
            number, book, year = _half(named[1].upper()), named[2], named[3]
            if year:
                acts[number] = year
            elif not book:
                year = acts.get(number)
            chapters.append((named.start(), number, year))
        for named in SAID_CHAPTER.finditer(subject):
            if last:
                chapters.append((named.start(), *last))
        if not chapters:
            # "Said section 5 is hereby further amended"
            if last and re.match(r"\s*(?:said|such) section", subject, re.I):
                chapters.append((len(subject), *last))
            else:
                continue
        chapters.sort()

        begun = 0
        for at, chapter, year in chapters:
            last = (chapter, year)
            kind = "act" if year else "general"
            law = Law(kind, chapter, year=year, said=said)
            named = SECTIONS.findall(subject[begun:at])
            begun = at
            # "Chapter 133 of the acts of 2022 is amended by striking out
            # section 3", "chapter 276 is amended in section 29"
            if not named and len(chapters) == 1:
                named = SECTIONS.findall(subject[at:]) or [
                    numbers
                    for numbers in SECTIONS.findall(change)
                    if not re.search(rf"\bafter sections? {re.escape(numbers)}", change)
                ]
            if items and year:
                laws += [replace(law, section="2", item=item) for item in items]
            elif named:
                laws += [
                    replace(law, section=number)
                    for numbers in named
                    for number in _numbers(numbers)
                ]
            else:
                after = re.search(rf"\bafter section ({NUMBER})", change, re.I)
                whole = TAKES_OUT.search(change) and "insert" not in change
                laws.append(
                    replace(
                        law,
                        after=after[1] if after else None,
                        whole=bool(whole),
                    )
                )
    # Each once, with everything the bill says of it.
    once: dict[Law, str] = {}
    for law in laws:
        once[law] = f"{once[law]}\n{law.said}" if law in once else law.said
    return [replace(law, said=said) for law, said in once.items()]


def fetch(url: str) -> str | None:
    """A page of the Legislature's site; None for one it doesn't have. It says
    so with an error, or with a page in place of an answer."""
    answer = requests.get(url, timeout=60)
    if answer.status_code in (400, 404):
        return None
    answer.raise_for_status()
    return answer.text


Fetch = Callable[[str], str | None]


def _json(fetch: Fetch, path: str) -> dict | None:
    answer = fetch(f"{SITE}/api/{path}")
    try:
        found = json.loads(answer) if answer else None
    except ValueError:
        return None
    return found if isinstance(found, dict) else None


def _plain(page: str) -> str:
    """A page's words, a line to a paragraph."""
    page = re.sub(r"(?is)<(style|script)\b.*?</\1>", "", page)
    page = re.sub(r"(?i)</?(?:p|br|tr|div|li|h\d)\b[^>]*>", "\n", page)
    page = html.unescape(re.sub(r"<[^>]+>", "", page)).replace("\u00a0", " ")
    return re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t]+", " ", page)).strip()


def _section(fetch: Fetch, chapter: str, section: str) -> str | None:
    """A section of the General Laws, by the number a bill gives it."""
    # The site writes "16 1/2" as "161~2".
    chapter = chapter.replace(" ", "").replace("/", "~")
    path = section.replace(" ", "").replace("/", "~")
    found = _json(fetch, f"Chapters/{chapter}/Sections/{quote(path)}")
    if found is None:
        # Sections taken out together are listed together: "2 to 4".
        listed = _json(fetch, f"Chapters/{chapter}") or {}
        for each in listed.get("Sections") or []:
            ends = re.match(r"(\d+) to (\d+)$", each.get("Code") or "")
            if not (ends and section.isdigit()):
                continue
            if int(ends[1]) <= int(section) <= int(ends[2]):
                code = quote(each["Code"])
                found = _json(fetch, f"Chapters/{chapter}/Sections/{code}")
    if found is None:
        return None
    name, text = found.get("Name") or "", _plain(found.get("Text") or "")
    return f"{name}\n{text}".strip() or None


def _general(fetch: Fetch, law: Law) -> str | None:
    if law.section:
        return _section(fetch, law.chapter, law.section)
    found = _json(fetch, f"Chapters/{law.chapter}")
    if found is None:
        return None
    lines = [f"Chapter {law.chapter}: {found.get('Name')}"]
    if law.whole:
        for each in (found.get("Sections") or [])[:MOST_SECTIONS]:
            lines.append(_section(fetch, law.chapter, each["Code"]) or "")
    else:
        lines.append("The bill would add to this chapter.")
        if law.after and (near := _section(fetch, law.chapter, law.after)):
            lines.append(
                f"The new section would come after section {law.after}: "
                + near.split("\n")[0]
            )
    return "\n".join(lines)


def _act(fetch: Fetch, law: Law) -> str | None:
    found = _json(fetch, f"SessionLaws/{law.year}/{law.chapter}")
    if found is None:
        return None
    text = _plain(found.get("ChapterText") or "")
    if not text:
        return None
    title = f"{found.get('Title')} (as passed; later changes are not shown)"
    if law.item:
        # An item begins its paragraph and ends where the next begins.
        item = re.search(
            rf"(?ms)^\W*{re.escape(law.item)}\b.*?(?=^\W*\d{{4}}-\d{{4}}\b|\Z)", text
        )
        return f"{title}\n{item[0].strip()}" if item else None
    if law.section:
        section = re.search(
            rf"(?ms)^SECTION {re.escape(law.section)}\.?\s.*?(?=^SECTION \d+[A-Z]?\.|\Z)",
            text,
        )
        # An act of one section has no numbers.
        if not section and re.search(r"(?m)^SECTION \d", text):
            return None
        text = section[0].strip() if section else text
        # What a repealed section of an act did is in the law it changed.
    return f"{title}\n{text}"


def _article(fetch: Fetch, law: Law) -> str | None:
    page = _plain(fetch(f"{SITE}/Laws/Constitution") or "")
    page = page[max(page.find("ARTICLES OF AMENDMENT"), 0) :]
    number = re.escape(law.chapter)
    if law.chapter.isdigit():
        return None
    found = re.search(
        rf"(?ms)^Article {number}\.\s.*?(?=^Article [IVXLC]+\.\s|\Z)", page
    )
    return found[0].strip() if found else None


def shorten(law: Law, most: int = MOST_OF_A_LAW) -> str:
    """A long law cut to how it begins and the passages the bill speaks of."""
    text = law.text or ""
    if len(text) <= most:
        return text
    keep = [(0, most // 4)]
    quoted = re.findall(r"[“\"]([^”\"]{8,200})[”\"]", law.said)
    marks = re.findall(
        r"(?:subsection|paragraph|clause|subdivision) (\(\w+\))", law.said
    )
    for words in quoted + marks:
        # A short mark such as "(b)" where it begins a passage.
        found = re.search(
            (r"(?:^|[.;:\n]\s?)" if words in marks else "") + re.escape(words), text
        )
        if found:
            begins = found.start()
            keep.append((max(0, begins - most // 20), begins + most * 3 // 20))
    if len(keep) == 1:
        keep = [(0, most * 2 // 3)]
    parts, end = [], 0
    for start, stop in sorted(keep):
        if start > end:
            parts.append(" [part left out] ")
        parts.append(text[max(start, end) : max(stop, end)])
        end = max(end, stop)
        if sum(map(len, parts)) > most:
            break
    if end < len(text):
        parts.append(" [the rest left out]")
    return "".join(parts)


@dataclass(frozen=True)
class Laws:
    """The laws a bill would change: those read, and those that could not be."""

    read: list[Law]
    missing: list[Law]


def laws_for(
    bill_text: str,
    fetch: Fetch = fetch,
    most_of_a_law: int = MOST_OF_A_LAW,
    most_of_laws: int = MOST_OF_LAWS,
) -> Laws:
    """The current text of each law a bill would change. A law with no text is
    in `missing`. A town's charter is there too, though it is no law the
    Legislature's site could have."""
    readers = {"general": _general, "act": _act, "constitution": _article}
    read, missing = [], []
    left = most_of_laws
    for law in find_laws(bill_text)[:MOST_LAWS]:
        reader = readers.get(law.kind)
        text = reader(fetch, law) if reader else None
        if text is None:
            missing.append(law)
            continue
        text = shorten(replace(law, text=text), most_of_a_law)
        if left > 0:
            read.append(replace(law, text=text[:left]))
        left -= len(text)
    return Laws(read, missing)


def as_text(laws: Laws) -> str:
    """The laws as whoever picks the sub-issues reads them."""
    parts = [f"### {law.label}\n\n{law.text}" for law in laws.read]
    if laws.missing:
        parts.append(
            "Not found on the Legislature's site: "
            + "; ".join(law.label for law in laws.missing)
        )
    return "\n\n".join(parts) or "The bill changes no law by name."


def _bill_text(bill: str, court: str = "194") -> str:
    found = _json(fetch, f"GeneralCourts/{court}/Documents/{bill}") or {}
    return found.get("DocumentText") or ""


if __name__ == "__main__":
    for bill in sys.argv[1:]:
        print(f"\n# {bill}\n\n{as_text(laws_for(_bill_text(bill)))}")
