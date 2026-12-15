# Issue pages (pilot)

An issue page gathers the bills on one subject, such as
`/issues/194/access-to-care`. It is a pilot of two ideas:

- **Hearings as sub-issues.** A committee hears related bills at the same
  hearing, so a hearing's agenda can stand in for a sub-issue.
- **Needs first.** An issue can open with what communities say they need,
  counted from published assessments, and lead from each need to the bills
  that touch it. `/issues/194/community-health` does this.

The pages sit behind the `issuePages` feature flag, on in development and off
in production.

## How a page is built

- **Written by hand** (`components/issues/issues.ts`): the issue's name and
  description, and for each sub-issue the hearing it comes from (`hearingId`,
  the event document id `hearing-{EventId}`). A sub-issue can also name
  conferences whose bills grew out of a bill heard there (`conferenceIds`).
  An issue can name the issue it is a part of (`partOf`), and its page then
  links back to it.
- **Chosen by hand, for a subject no one hearing covers**: a sub-issue can
  list bill ids (`billIds`) and a name in place of a hearing. Its title,
  sponsor, testimony counts and latest action still come from MAPLE's copy of
  each bill, and a bill MAPLE has no copy of is left out. The page says in the
  section, and under "About this page", that MAPLE chose the bills and that
  they are a sample.
- **Read from Firestore** on each request (`components/issues/load.ts`): the
  hearing's date, committee, topic and agenda from `events/{hearingId}`, then
  MAPLE's copy of each bill on the agenda for its testimony counts and latest
  action. A sub-issue is named for its hearing's topic, in the legislature's
  words, unless `name` is written to replace it. Nothing about a bill is
  written by hand.
- **Grouped** (`components/issues/grouping.ts`): bills on one agenda that were
  filed under the same title are listed together, which is most often a House
  bill and its Senate companion. Titles match when they differ only in letter
  case, spacing and the form of their verbs ("An Act to prevent…" and "An Act
  preventing…"). Titles that differ in any other word stay apart.
- **Read** (`components/issues/outcome.ts`): each bill gets a plain-language
  standing from the wording of its latest action: advanced by a committee,
  continued in another bill, no committee decision recorded, sent to study, or
  a committee recommended against. Only wordings whose meaning is settled are
  read. Any other action gets no label, and the page always shows the
  legislature's own wording under the label. A bill that continued in another
  links to it. The latest action is the last entry in the bill's history,
  with one exception: the legislature sometimes records a change to a
  hearing's details after the committee has reported the bill, and the page
  then reads the committee's decision, not the hearing notice.
- **Explained** (`components/issues/glossary.ts`, `Term.tsx`): a bill's
  standing, and the legislature's terms in its latest action ("study order",
  "Ways and Means"), open a short definition in a pop-up. Each term is
  explained once per sub-issue, at its first use. The definitions are in
  `public/locales/en/issues.json` under `glossary`.
- **Searched** (`components/issues/HearingSearch.tsx`): where a hearing has a
  transcript, its sub-issue has a search of what was said. The transcript is
  read in the reader's browser the first time they search, and each passage
  found opens the hearing's page at that moment of the video. A hearing with
  no transcript has no search box.
- **Ordered and folded**: within a sub-issue, groups with testimony come first,
  then groups with a bill that moved, then the rest in the agenda's order. A
  long sub-issue opens on the first two kinds and folds the rest behind a
  button.

A hearing or bill that MAPLE has no record of doesn't fail the page. The page
says the hearing is missing, or lists the bill without counts.

## What communities say they need

An issue with `needs` opens with a list of needs, each with how many of a set
of published assessments name it as a priority and where those assessments
are from (`components/issues/Needs.tsx`). A need can point to the sub-issue
with its bills (`subIssueId`) or to another issue's page (`issueId`); the
section it points to repeats the count. Under the list the page links every
assessment and says how the needs were counted.

All of it is written by hand in `issues.ts`, from the assessments themselves:

- `assessments`: each one's region, title, publisher and link.
- `needs`: each need's name and the assessments that list it among their
  priorities (`namedBy`). A `note` is a caution on reading the count, such as
  a need that is broader than the sub-issue it points to.
- `intro` and `method`: what was read and how it was counted. Any count that
  rests on judgment, such as treating two differently worded priorities as
  one need, is named in `method` so readers can see it.

Count a need for an assessment only when its published list of priorities
names it. Don't count a need because the assessment discusses it. When an
assessment is replaced by a newer one, read the new list and update every
need's `namedBy`.

The Community Health counts come from each publisher's own priority list,
except Greater Worcester's, which were read from news coverage of the 2024
assessment and should be checked against the assessment itself.

## Adding an issue or sub-issue

1. Find the hearing on the committee's hearings page on malegislature.gov. Its
   id is the number at the end of the hearing's URL.
2. Add the issue, or a sub-issue, to `components/issues/issues.ts`.
3. Open the page and read the bill list against the hearing's agenda.

For a sub-issue of chosen bills, list the bill ids and open the page to check
that every bill appears: one that is missing is not in MAPLE's database.

## Adding a wording to read

Add the pattern to `readAction` in `components/issues/outcome.ts` with a test
that quotes a real action from a bill's history. Read a wording only when it
means the same thing every time it appears. Each outcome's label and meaning
are in `public/locales/en/issues.json`, and the page's "About this page" panel
lists them for readers.

## What the pilot is testing

- Hearings held on a stated theme, like the Joint Committee on Health Care
  Financing's, give coherent groups. A committee that hears many unrelated
  bills at once gives a group that is only a list.
- A bill that was never heard, or that was heard under another committee,
  isn't on any agenda the issue names, so it isn't on the page.
- Bills chosen by hand cover a subject that no one hearing does, but someone
  has to choose them, and the page can only be as even-handed as the choice.
  The Community Health lists were picked from bills whose titles name the
  subject, including ones sent to study, and are not complete.
- Assessments are a published, citable record of what communities say they
  need, but they come out every few years and five of them are not the state.
- The issues are written in a source file, so adding one takes a code change.
  If the pilot holds up, they would move to YAML synced to Firestore, as the
  conference committees are (`docs/updating-conferences.md`).
