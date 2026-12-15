# Issue pages (pilot)

An issue page gathers the bills on one subject, such as
`/issues/194/community-health`. It is a pilot of one way to group bills: a
committee hears related bills at the same hearing, so a hearing's agenda can
stand in for a sub-issue.

The pages sit behind the `issuePages` feature flag, on in development and off
in production.

## How a page is built

- **Written by hand** (`components/issues/issues.ts`): the issue's name and
  description, and for each sub-issue the hearing it comes from (`hearingId`,
  the event document id `hearing-{EventId}`). A sub-issue can also name
  conferences whose bills grew out of a bill heard there (`conferenceIds`).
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
  links to it.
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

## The Ask helper (demo)

A button in the corner of an issue's page opens a panel where a reader asks
about the bills on the page. This is a demo for the pilot. It is not Ask MAPLE,
and it is not meant to ship.

- The page asks `GET /api/issues/ask` whether the helper is on, and shows
  nothing if it isn't. It is on only where the host has an `ASSEMBLYAI_API_KEY`
  environment variable. The other settings are listed at the top of
  `pages/api/issues/ask.ts`.
- A question goes to `POST /api/issues/ask`. The route builds the page's
  records as text (`components/issues/ask/context.ts`): each bill's title,
  standing, latest action, testimony count and summary, under a tag such as
  `[S.867]`. It sends them with the question to the model through AssemblyAI's
  LLM Gateway. The model is told to answer only from the records and to cite
  each bill by its tag. The panel turns each tag into a link to the bill.
- Questions and answers aren't stored.
- **The daily limits are kept in the server's memory**
  (`components/issues/ask/limits.ts`). They start over whenever the host
  restarts the function, and each running copy keeps its own. They slow a
  burst down and do not cap a day's cost. Before anything like this is public,
  the counts need to live in storage that every copy shares.

## Adding an issue or sub-issue

1. Find the hearing on the committee's hearings page on malegislature.gov. Its
   id is the number at the end of the hearing's URL.
2. Add the issue, or a sub-issue, to `components/issues/issues.ts`.
3. Open the page and read the bill list against the hearing's agenda.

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
- The issues are written in a source file, so adding one takes a code change.
  If the pilot holds up, they would move to YAML synced to Firestore, as the
  conference committees are (`docs/updating-conferences.md`).
