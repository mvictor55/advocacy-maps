# Issue pages (pilot)

An issue page gathers the bills on one subject, such as
`/issues/194/access-to-care`. It is a pilot of two ideas:

- **Hearings as sub-issues.** A committee hears related bills at the same
  hearing, so a hearing's agenda can stand in for a sub-issue.
- **Needs first.** An issue can open with what communities say they need,
  counted from published assessments, and lead from each need to the bills
  that touch it. `/issues/194/community-health` does this.

The pages sit behind the `issuePages` feature flag, on in development and off
in production. The needs sit behind a flag of their own, `issueNeeds`, set the
same way. Where it is off, `/issues/194/community-health` lists the two hearings
that `/issues/194/access-to-care` holds where it is on, `access-to-care` is not
found, and bills don't name their sponsor.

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

## The catalog, hearing pages and threads

Three more pages sit behind the same `issuePages` flag. They extend the pilot
from one issue to the session, and from a hearing's flat list of bills to the
bills that move together.

- **`/issues`** is the way in (`IssueCatalog.tsx`): a search across every
  issue, then the issues under their topics, each with a line on what it
  covers (`catalog.hints` in `issues.json`, drafted with AI from the names of
  its parts and not yet reviewed; the page says so). On a phone the topics are
  folded. Under those are how far the session's bills got, the budget page, and
  every part by its issue, folded. The issues and which committee each one is come from the
  guided sign-up's list (`components/getStarted/issues.ts`, copied here from
  that branch unchanged, with `hearings.ts`). The hearings, their names and
  their bills are read from the hearings search index.
- **`/issues/[court]/[id]`** is an issue. Its parts come first, in one open list,
  each with its number of proposals (`IssueParts.tsx`). Under them is every
  proposal, as one list to search and filter, with a link to it from the top,
  and then the testimony on MAPLE across all of it (`IssueVoices.tsx`). An issue
  written by hand in `issues.ts` keeps its fuller page.
- **`/issues/[court]/[id]/[part]`** is the same page narrowed to one part
  (`SubIssuePage.tsx`), with the other parts beside it. A part is a sub-issue
  ("Sub-issues", below).

Sessions before the 194th have no sorted bills, and their parts would be their
committees' hearings (`loadHearing.ts`, `HearingThreads.tsx`). No link leads
there now, since the issue pages begin with the 194th (`issueSessions`). The code
is kept for the day somebody adds an earlier session.

### The words on the pages

A reader needs three words: **issue**, **proposal** (a thread, in the code) and
**bill**. A sub-issue goes by its own name and, where a general word is needed,
by "part of this issue". The pages never say "sub-issue" or "thread": both had
to be explained before they helped anyone. The code and this document keep
them, and the hierarchy is the same: topic, issue, sub-issue or hearing,
thread, bill.

**Hearing** is only ever the event: a committee, a date, a list of bills.

Each page gives its facts first. Where they come from and how to read them is
folded under them (`Method` in `parts.tsx`, `HowMade.tsx`).

### The list of proposals

An issue's page and a part's page show the same list with the same tools
(`proposals.ts`, `ProposalList.tsx`), so it is learned once.

- **Where they stand** (`standing.ts`): became law, passed a chamber, advanced
  by a committee, no decision yet, set aside. The counts are the filter. It is
  read from every bill number the proposal has, by one rule the whole site and
  the emails share (`functions/src/shared/stands.ts`). A number is set aside
  where its latest action set it aside, or where it was replaced by one that
  is. A proposal is set aside only when all its numbers are. Any other stands
  where its furthest live number stands, and that number gives the status, the
  latest action and the testimony button. Its page says what became of the
  rest (`fates.ts`): "H.3121 was sent to study. S.1999 is still alive." Where a
  bill is shown by itself, on a committee's or a legislator's page or in the
  newsfeed, it says "Still alive as S.1999" (`functions/src/shared/aliveAs.ts`).
  A sixth count shows only in a list that needs it: an initiative petition the
  Legislature is done with and whose result is not known (below).
- **Statewide, or one city or town.** Home rule petitions pass far more often
  than statewide bills, so mixed together they fill the top of the list. A
  bill is local where the Legislature lists it under a city or town (the
  bill's `city`), or its title names a city, town or county. The list opens on
  statewide proposals wherever an issue has both.
- **Search** by the proposal's name, the names it was heard under, or any of
  its bill numbers. A row found by a bill it took in says which.
- What is chosen is kept in the address (`?find=rent&at=passed`), so going
  back to a list finds it as it was left, and a list can be shared.
- A list shorter than nine proposals has no tools over it.

One proposal heard at two of an issue's hearings, or drawn from bills at
several, is listed once.

### Bills no committee has heard

A hearing can come a year after a bill is filed, so in a new session the
hearings would leave every issue empty for weeks. An issue's list therefore
also holds the bills its committees have before them now (`currentCommittee`
on the bill, read by `readInCommittee` in `histories.ts`) that no hearing has
heard. House and Senate companions are joined by title, as threads are. Such a
proposal has no thread page yet, so its row opens the bill's page; once a
committee hears it, it becomes a proposal like the rest.

`currentCommittee` comes from the Legislature's own list of what each committee
has. That list left out 15 bills of the 2025–2026 session that were sent to a
committee and never heard, so a bill missing there is on no issue's page until it
is heard or sorted.

A bill that another committee heard first and sent on, or a redraft of one, is
left to the issue it was heard under. The search and the link on a bill's page
place an unheard bill the same way.

### When a session ends

Bills do not carry over, so a page that asks for testimony on last session's
bills asks for nothing. `session.ts` works out a session's last day (the day
before the first Wednesday of January, so January 5, 2027 for the 194th), and
from the next day its pages change by themselves: they say the session is
over, the bars of what did not become law turn gray, "No decision yet" becomes
"Never decided", and the testimony and follow buttons go. Someone who already
follows a proposal keeps the button, to unfollow.

When the next court is added to `generalCourts`
(`functions/src/shared/constants.ts`), a switch between sessions appears on
`/issues` and on each issue, and every link names its session:
`/issues?session=195`, `/issues?session=194`, `/issues/194/housing`. The issues
keep their addresses from one session to the next. Before that, read the list
in `components/getStarted/issues.ts` again: its `also` hearings are the 194th's,
and a committee can be renamed or given a new code.

#### Which session `/issues` opens on

A new session begins with no bills: they are filed through January and sent to
committees over the weeks after. Its pages would list nothing, so `/issues`
with no session named opens on the session before until the new one **has
bills** (`components/issues/opening.ts`):

- A session has bills once 1,000 of its bills are with a committee
  (`NEW_SESSION_BILLS`). That is what an issue's page lists. A session has
  several thousand, and committees are sent most of theirs within a few weeks,
  so the number moves the day by little.
- Nobody switches it over. The count is read from Firestore when the page is
  asked for (one count, which stops at 1,000). An answer that falls short
  stands for ten minutes, and one that does not stands for good. If the count
  cannot be read, the earlier session is shown and it is counted again on the
  next visit.
- To open on the newest session whatever it has, set `NEW_SESSION_BILLS` to 0.
  To wait for more bills, raise it.

Until then the pages say which session a reader is looking at
(`SessionNote.tsx`; the words are under `session` in `issues.json`):

- `/issues`, on last session: that this is last session and not the current
  one, that the new session's bills are not on MAPLE yet, and a link to the new
  session's list, where sub-issues can already be followed. If the next
  session is added before the old one's last day, it says when the old one ends
  and when the new one begins instead.
- An issue's page, a hearing's and a written issue's, on last session: that
  this is last session and not the current one, with a link to the same issue
  (or to what the hearing goes on as) in the new session. They say this for as
  long as there is a newer session, whether or not it has bills yet.
- `/issues?session=195`, the new session's own list: that its bills are not on
  MAPLE yet and are listed as committees get them, with a link back.

The tests add the next session themselves (`sessions.fixture.ts`), so they
read the same before and after it is added to `generalCourts`.

### The menu of parts

On a part's page the issue's other parts are beside the list, in their own order
(`SubIssueMenu.tsx`), folded on a phone. The issue's page has them open at the
top instead (`IssueParts.tsx`). Both read the same menu (`subIssues.ts`), so the
numbers agree.

An issue's number of proposals can be larger than its parts' together. The rest
are proposals its committee heard that are sorted under another issue. The page
says how many, and the list marks each. They are a group of their own ("The record
sets the issue", below).

### Searching every issue

`/issues?q=rent` (`searchProposals.ts`) looks in the site's own bill search, by
number and title, then in MAPLE's summaries, and follows each bill found to its
thread, its hearing and its issue. The summaries are written by AI and mention
much that a bill is not about, so what only a summary matches is folded under
what the titles match. At most eighty bills are followed by title and forty by
summary. A matching bill under no issue is listed apart, and the results link
to the same search on the bills page.

### Threads

A thread is the bills on one agenda that carry the same proposal, followed to
the bill numbers it moved to (`components/issues/threads.ts`). It is read from
the record alone:

- **Lineage.** An action in a bill's history that names another bill as its
  new draft, its substitute, the bill it accompanied or the text it became,
  such as "Accompanied a new draft, see H4746" or "New draft of S29, S33 and
  S45". So does a conference committee's report, which gets a number of its
  own: "Reported by H5350", "Reported S3315". The loader follows these on to bills that were not on the agenda, up
  to five steps and forty bills.
- **Title.** Two bills on the agenda filed under the same title, as
  `grouping.ts` already matches them.

Bills joined by either, through any chain, are one thread. So are two that the
record leads from one to the other, where the second got further. A thread is
shown as far along as the furthest of all its bill numbers
(`conferenceReports.test.ts` holds five laws of 2026 to that). A thread has no
name of its own; it shows the title of the bill that carries it now, which is
the bill no action sends on to another and, of those not set aside, the one
that got furthest. The page lists the reason for every link.

A House bill and its Senate companion are often heard on different days. Under
one title they are one proposal all the same
(`functions/src/shared/companions.ts`). Of 98 such pairs in 2025-2026, three
have texts that do different things, and are listed there as apart. Two House
bills under one title, heard apart, stay two proposals.

What is left out on purpose:

- A study order is not lineage. It gathers unrelated bills a committee set
  aside, so the bills in one are not joined. Its own record lists every bill
  it gathered in the words lineage uses ("Accompanied by H1581"), and a bill
  sent to one sometimes names it that way too, so a study order is neither
  reached nor followed (`studyOrders`). It is known by another bill's record
  sending that bill to "a study order", or by its own title.
- Nor is "Reported on a part of", which ties a bill only to a larger one, or
  a pointer to a report, a message or a vote.
- Where a history recommends one new draft and then says another was
  substituted, only the second counts. The first is a clerk's slip.
- Nothing is joined by subject. Two bills on one subject that the record does
  not connect stay apart.

`threads.test.ts` runs this on the nineteen bills of the Joint Committee on
Advanced Information Technology, the Internet and Cybersecurity's hearing of
April 9, 2025, with the actions the Legislature recorded. It shows both limits
of the method. The record joins the biometric bills to the data privacy
thread, because one of them shares a title with a bill folded into the data
privacy draft. And it keeps a House data breach bill apart from two Senate
ones on the same subject, because nothing on record ties them.

### Later bill numbers

A redraft, a substitute or a bill reported out of Ways and Means gets a new
number and no hearing of its own, so no hearing places it under an issue. The
catalog and an issue's page count these as later bill numbers: the numbers the
histories of the bills heard lead to, by the same lineage threads use
(`laterNumbers`). For an issue, a number another issue's hearing heard counts
too, where the record leads to it; for the session, only numbers no hearing
heard.

The count takes the history of every bill heard, several thousand for the
catalog. `histories.ts` reads them through Firestore's REST API, two hundred
bills to a request, because it returns only the title and history where the
SDK would read each bill's full text. Lineage is followed from the bills
heard, five steps at most. Where the read fails the pages show no count.

### Finding your way

Two things help a reader see where they are and how much is there.

- **The trail.** An issue's page, a sub-issue's page and a thread's page open
  with the levels above them, each a link: all issues, the topic, the issue
  and, on a thread's page, the sub-issue, kept to one line (`Trail.tsx`). The
  page itself is not repeated there; its title is just below. A topic has no
  page, so its link goes to its issues on the catalog. An issue written by
  hand has no topic.
- **How far the bills got.** The catalog shows, for the bills heard, how many
  reached at least each step: advanced by a committee, passed one chamber,
  passed both, became law (`progress.ts`, `HowFar.tsx`). A bill counts for a
  step where any bill number its own lineage leads to reached it. Bills sent to
  study are counted beside the steps, since that ends a bill, unless their
  proposal is still alive under another number. The steps are
  read as `stage.ts` reads them, so the counts can run low, never high.

### A thread's page

`/issues/{court}/{issue}/{part}/{bill}` is one proposal, followed across its
bill numbers. `{part}` is the hearing's number, or the sub-issue's where the
issue goes by those. The address names the thread by its first bill heard; any
other bill of the thread redirects there, and so does the right bill under the
wrong part. A bill heard on its own has a page
too: it is a thread of one. The page reads what the hearing's page reads
(`readAgenda` in `loadHearing.ts`) and adds the rest for its one thread
(`loadThread.ts`).

- **Head.** The proposal's name, with the carrying bill's title in full under
  it, the steps it took, where it stands, and the testimony form for that bill.
  A proposal that is now law asks for no testimony, and one a committee set
  aside says so. Where one of its bills is before
  a conference committee, a link to the conference's page
  (`components/db/conferences.ts`).
- **What it would do.** MAPLE's summary of the carrying bill, or of the first
  bill heard that has one, saying which, and that it was written with AI.
- **How it moved.** A picture and a list.
  - The picture (`lineageChart.ts`, `LineagePicture.tsx`) has a row for each
    bill number, a bar as long as its record runs, and a line wherever the
    record ties two numbers, on the day it does. A tie's direction is the
    record's own; where two records name each other it points to the bill
    that began later, and has no direction where both began the same day.
    The days are not evenly spaced. A proposal waits for months and then
    changes number three times in a week, so each day something moved is
    given room, the rest of the width goes to the time between, and every
    marked day carries its date. A thread with many such days is wider than
    a phone and slides sideways.
  - The list (`journey.ts`) is the record in date order: the hearing, each
    committee report, each move between numbers, each chamber's vote, a
    conference committee and its report, the Governor sending it back or
    signing it, a study order. It opens without the moves between numbers,
    which the picture shows; a checkbox brings those in and quotes the record
    under each step. A move both bills record is told once.
- **Votes.** The roll calls the record cites on any of the thread's numbers
  (`votes.ts`), votes on the bill first and votes on amendments folded
  under them, each linked to the legislature's roll call. MAPLE does not have
  how each member voted, and the page says so.
- **Testimony.** As on the hearing's page, for this thread alone.
- **At the hearing.** The search of what was said, with the heard bills'
  numbers offered as searches.
- **Bills in this thread**, with what joins them, and the hearing's other
  threads that moved.

Three pieces come from the bill page's work on the `bill-page-v2-votes`
branch, copied here at the same paths so the two meet cleanly:
`components/bill/rollCalls.ts` with its test, and
`components/bill/v2/actionText.ts`. When both branches merge, keep one copy.
The wordings `journey.ts` reads for a final vote, a conference report, the
Governor's return and a bill placed on file are the ones that branch's status
reader settled against the session's records.

Added after the first pass:

- **Committee reports** (`reports.ts`) open the Votes section: each
  committee's recommendation on the thread's bills and, where the record has
  them, how each member voted, by name. The reader is the bill page's
  `components/bill/committeeVotes.ts`, another copy from `bill-page-v2-votes`.
  Names come from the committees' and members' own records; a code with no
  name is shown as a code.
- **What changed in the text** (`textChanges.ts`, `loadCompare.ts`,
  `TextCompare.tsx`). For each two bill numbers the record ties, the page
  counts the later text's sections that are word for word in the earlier,
  changed, or new, and the earlier text's that were left out; a page under
  the thread shows the later text with the words that differ marked.
  Sections are matched by shared wording, one to one, because a new draft
  renumbers them. A section that was split or heavily rewritten can show as
  new. Past 700,000 characters the words are not marked.
- **Lobbying** (`ThreadLobbying.tsx`): the disclosures that name each of the
  thread's bill numbers, counted with their positions and linked to the
  Lobbying Explorer. Read in the browser, behind the `lobbyingTable` flag.
- **Follow this thread** (`FollowThread.tsx`). See "Following" below.
- **A bill's page links to its thread** (`threadOfBill.ts`,
  `PartOfThread.tsx`), where the issue pages flag is on. A later number is
  followed back through the bills its record names to one that was heard.

Still left out: a comparison that understands amendments as such rather than
as two texts.

### Sub-issues

A sub-issue is a subject people can follow from one session to the next:
"Rent, landlords and tenants", under Housing. Every issue goes by them, from the
194th session on (`goesBySubIssues`). Committees hold no hearings for the first
weeks of a session, and group and name them differently each time: of the 230
named hearings of the 194th, 19 kept a name from the 193rd.

There are 247. For a reader, [issue-parts.md](issue-parts.md) lists them all. In
the code:

- `functions/src/shared/subIssueList.ts` has their names, order and numbers;
- `functions/src/shared/subIssueCovers.ts` has what each covers, which readers see
  on its page. It is a file of its own, loaded only where it is shown, because
  the names go to every page of the site.

The names and descriptions were drafted with AI and need review.

**Numbers.** A sub-issue keeps its number for good: it is in its address and in
its followers' records. Most have the number of a hearing they were first drawn
from. One that has none starts at 1,000,001 (`OWN_NUMBERS`). The Legislature
counts its hearings upward and is at about 5,800, so it can't reach that.

**Two that are not subjects.** "Bills about one employee or department" (5163) and
"How one town is run" (5152) are marked `apart`. Each gathers bills of one form
that have nothing else in common, so nobody can follow the group, only its bills.

#### Sorted bills

`functions/src/shared/sortedBills/194/` has a list for each issue, such as
`housing.txt`. A line is a bill: its number, its part's number, its title.

**To move a proposal:**

1. In its list, change the number in the middle, on the line of every bill number
   it has. To move it to another issue, move those lines to that issue's list and
   give them a part of that issue.
2. Run `yarn index-sorted-bills`. It writes `numbers.ts` and `titles.ts`, the
   short copies the site reads.
3. Run `yarn test`. It fails if a bill is in two places or in none, if a
   part does not exist, if a proposal is split, or if step 2 was skipped
   (`sorted.test.ts`).

The daily jobs bring its followers and the search filter up to date the next
morning. Old links to it lead to its new place.

**To change a name or description,** edit it in `subIssueList.ts` or
`subIssueCovers.ts`. Nothing else is needed.

- **The rules of sorting** are in [sorting-rules.md](sorting-rules.md), and
  Housing's in [housing-sub-issues.md](housing-sub-issues.md). Why each doubtful
  bill is where it is, is in its issue's table in
  [issue-bills](issue-bills) and in [housing-bills.md](housing-bills.md). Those
  are records of December 29, 2026, and do not follow the lists.
- **A bill on no list** goes where its proposal does, so a new draft needs no
  line. One whose proposal is on no list either is not sorted.
- **`194/proposals.txt`** is what the tests check against: which bill numbers were
  one proposal on December 29, 2026.

#### The record sets the issue, and MAPLE adds the part

The committee a bill was sent to sets its issue. That is the Legislature's
record. MAPLE's sorting adds the part, and the pages always say which is which.

- **A proposal stays on its committee's issue page**, also when its part is in
  another issue. Then it is on both pages: 1,417 of the 5,842 sorted proposals
  were heard only by another issue's committee.
- **Committees that take every subject don't count**: Ways and Means, Rules,
  Steering and the like are no issue's in `ISSUE_COMMITTEES`.
- **Its page has one address**, under the part (`placeOf` in `subIssues.ts`).
  What followers of a part are told goes by that too. The search filter finds it
  under each issue that lists it.
- **`also` and `seeAlso`** (`functions/src/shared/issues.ts`). `also` is hearings
  no issue's committee held that are wholly on the issue: for Housing, the two on
  ballot questions. `seeAlso` is parts of other issues on a neighboring subject,
  which the issue's page links to.
- **In a later session** a bill takes the part of last session's bill of the same
  title, and its own committee sets its issue. One with no such bill is "Not
  sorted yet" under its committee's issue, with its record.

Every issue shows all of this beside each proposal. **To switch one off, leave its
key out of `RECORD_ISSUES`** in `functions/src/shared/issueRecord.ts`. Nothing else
changes. The pages have:

- **On each row** (`RecordLines.tsx`): every committee that heard it, the day,
  and the committee's own topic or, before a hearing, the committee it was sent
  to. The topic is the agenda's (`officialTopic` in `hearingNames.ts`), never one
  of the names MAPLE drafted. One that says nothing, like "Bill No" or "Hearing
  2", is left out. Then where MAPLE sorted it, said to be MAPLE's.
- **A filter by who heard it** (`heardByChoices` in `record.ts`): the issue's own
  committee, any other with ten or more, then "Other committees" and, where there
  are any, "Not heard yet". A choice that would show nothing is left out, and so is the
  filter where only one is left.
- **Two groups at the top** (`IssueParts.tsx`): "Mainly about taxes" has the
  issue's parts. "Also in another issue" has what its committee heard that is
  mainly about something else. Each of those narrows the list below
  (`?mainly=housing&part=5240`).
- **Two boxes on a proposal's page** (`ThreadRecord.tsx`): "From the Legislature"
  holds nothing AI wrote or picked. "Where to find it on MAPLE" gives each place,
  why, and whose word it is. A proposal's page has them where any issue it is in
  is switched on.

**Second places** are what "Also in" names, on every issue's lists. Where another
issue's committee heard a proposal, that issue's page lists it, so its row says
"Also in Taxes. From the official record" with no one having to say so (`alsoIn`,
`withPlaces`). In 2025-2026 that is 1,420 places. One no committee has heard goes by
the committee it was sent to. MAPLE chose 38 more, each with a person's yes
(`CHOSEN` in `issueRecord.ts`, [also-in.md](also-in.md)). Those say "MAPLE's choice"
everywhere, and the other issue's page counts them in a group of its own, "Added by
MAPLE" (`?mainly=maple`). A proposal has at
most three places (`placesOf`), an issue's total counts it once, and only the part
it is sorted into can be followed, so nobody hears of one update twice.

**An address with a part of the page in it** (`/issues/194/taxes?mainly=housing#proposals`)
lands there when opened directly too (`useLanding.ts`).

**A person's check** of where a proposal is goes in `CHECKED_PLACES`, by bill
number. Its page then says a person checked it. None has been checked.

#### Bills that cover many subjects

57 budget, bond and omnibus bills are in no part. They are in `many.txt`, which
has no part numbers. An issue whose committee heard one lists it, marked "Covers
many subjects", and it is on the page for budget and bond bills. Its own page is
under `many-subjects`, where the parts would be.

#### The laws a bill would change

`scripts/bill-laws/194.tsv` has, for each of 7,748 bills, the laws its text would
change, those it would repeal, and those it only refers to: chapter and section
of the General Laws, or year and chapter of the Acts. It was read from the bills'
texts by rule on December 28, 2026. No page uses it. It is there for a way to show
a law that many bills would change, such as the MBTA Communities law
(`40A:3A`).

#### Other, and not sorted yet

- **"Other housing bills"** is for bills somebody read that fit no sub-issue.
  It is part 0 in the code (`OTHER_PART`) and `/issues/194/housing/other` on
  the site. Five issues have one, with eight proposals in all. It comes last and shows only where it has
  bills. It can't be followed, since a follower would get news of unrelated
  bills: the pages have no button for it, the guided sign-up leaves it out, and
  the daily job closes a record of following it. Its bills and proposals can
  be followed.
- **"Not sorted yet"** is for bills nobody has looked at
  (`/issues/194/housing/unsorted`). The issue's page lists them and says how
  many. They are in its full list too.
- **A bill sorted under another issue** is never counted as not sorted.

#### Addresses

`/issues/194/housing/5474` was a hearing and is now "Rent, landlords and
tenants". The same goes for every issue. Every older address still leads somewhere (`partMoved` in
`catalog.ts`, `loadThreadAt` in `loadThread.ts`):

| Older address                         | Leads to                                       |
| ------------------------------------- | ---------------------------------------------- |
| A hearing whose number a part kept    | The part with that number                      |
| Any other hearing                     | MAPLE's page of the hearing, `/hearing/5131`   |
| A part, under the wrong issue         | Its one page                                   |
| An issue that was closed, or below it | The same place under the issue that took it in |
| A proposal under any hearing or part  | Its one page, under the part it is in          |
| A proposal that has left the issue    | Its one page, under the issue it is in now     |
| A number that is nothing now          | The issue's page                               |

What a hearing's page under an issue offered is in these places now:

| It offered                                   | Now                                                           |
| -------------------------------------------- | ------------------------------------------------------------- |
| Its committee, date and list of bills        | `/hearing/N`, linked from "Hearings on these proposals"       |
| The recording, and a search of what was said | `/hearing/N`, and each proposal's page under "At the hearing" |
| Proposals to search and filter               | The sub-issue's page, and the issue's                         |
| Testimony on MAPLE                           | The sub-issue's page, and each proposal's                     |
| Follow this hearing                          | "Follow this", on the sub-issue's page                        |

#### A new session

- **Placing bills** (`placeOf`). A bill goes where last session's bill of the same
  title was sorted. The rest are not sorted yet. Guessing from the words of a
  title was right half the time, so nothing is placed that way: followers would
  be sent bills on something else.
- **How many it places.** Housing was tried on the 193rd's bills before the other
  issues were sorted: of its 166, titles placed 104. Of 40 of those read one by
  one, all 40 were in the right place. It has not been tried for the others.
- **For whoever sorts the rest**, a script lists an issue's unsorted bills, each
  with a place to consider and why. It only reads:

  ```
  yarn firebase-admin run-script listUnsortedBills --env dev --issue housing --court 195
  ```

  It has a suggestion where the same sponsor had a similar bill last session, or
  where most of a hearing's sorted bills are in one place. Of the 62 Housing
  bills of the 193rd that no title placed, it had one for 8. Read the bill
  before taking it.

- **To sort the 195th's bills by hand**, make `sortedBills/195/` with a list for
  each issue that has any, run `yarn index-sorted-bills`, and add the session to
  `FILES` in `sortedBills/index.ts`. It needs only the bills no title placed.
- **The session after:** move `PRIOR_COURT` on, once the 195th's bills are sorted.
  Until someone does, the 196th's are placed by the 194th's titles.

#### Adding, moving and closing one

- **Adding:** an entry in `subIssueList.ts` with a number no other has, and a line
  in `subIssueCovers.ts`.
- **Closing:** delete both, and sort its bills elsewhere. Its followers are
  told in their newsfeed and email by the next morning, and its page leads to
  its issue. Nothing closes by itself; one with no bills says so.
- **Moving to another issue:** change its `issue` in `subIssueList.ts`, and move its
  lines to that issue's list in `sortedBills`. Keep its number: people follow it
  by that, so they go on following it. Then add the number to `MOVED_PARTS`
  (`issues.ts`), so that saved searches find it.

#### Closing an issue

The issue of small businesses joined Economy and small business in December 2026,
and Emergency preparedness joined Public safety. To close another:

1. Move its parts as above. Delete its list, and run `yarn index-sorted-bills`.
2. Take it out of `ISSUES` (`issues.ts`), and add it to `CLOSED_ISSUES` with the
   issue that takes it in. Old links, saved searches and legislators' saved
   priorities then lead there. Never use its key again.
3. Give its committee to the other issue (`ISSUE_COMMITTEES` in `subIssues.ts`).
4. Take its name and line out of `issues.json` and `getStarted.json`, and rewrite
   the other issue's line.
5. Raise the number that starts the version in `issuePlaces.ts`, so that the search
   index is built again.

### Following

People can follow a bill, a thread or a sub-issue. They cannot follow a whole
issue: that was decided on December 27, 2026.

MAPLE sends updates by bill number, so following a thread or a sub-issue
(`FollowGroup.tsx`, `shared/FollowingQueries.tsx`) follows each of its numbers
as a bill, and keeps a record of what was followed with the numbers it added.
Unfollowing takes away only those. A number that a followed proposal and its
followed hearing both hold stays until neither is followed.

- A sub-issue can be followed before it has a bill.
- Each morning a job (`functions/src/subIssues`) adds the bills placed under a
  sub-issue to what its followers follow, and tells them. In a new session it
  moves each follower of a sub-issue on with it.
- Someone who followed a hearing on an issue's page before the bills were sorted
  keeps following those bills. The Following tab links to the hearing's page on
  MAPLE. They are not moved to a part, since a hearing's bills went to several.
- The same job then does as much for the followers of a proposal and of a
  hearing (`updateProposalFollowers.ts`): where the record leads from a bill
  they follow it by to a number they do not have, by the lineage threads use
  (`functions/src/shared/lineage.ts`), it follows that number for them and
  tells them, in their newsfeed and their email. It reads forward from the
  numbers a follower's own record has, so it adds the numbers the proposal
  moved to and not the other bills a new draft took in. A number MAPLE has no
  copy of yet waits for the day it has one.
- Nobody is told of one number twice. Where a proposal and its hearing both
  gain it, the proposal brings the news and the hearing takes the number
  quietly. Where a sub-issue is given a number a followed proposal or hearing
  already holds, or the other way round, the second says nothing.
- A follower who opens the page after it has gained a number is brought up to
  date there too.
- The profile's Following tab lists sub-issues, hearings and proposals first.
  The bills that came with them are counted under "Bills I Follow", not listed:
  a hearing can hold fifty (`useFollowedGroups.ts`).
- The newsfeed says what brought a bill there.
- The email digest says which bills moved, under what the reader follows them
  through, with the bills that took the same step together
  (`functions/src/notifications/moves.ts`), beside the new testimony.
- The job and the digest run on MAPLE's servers, where the website's feature
  flags do not reach, so they have a switch of their own (below). A preview
  has the pages and the buttons only.

#### The server-side switch

Two things are behind one setting, `ISSUE_UPDATES`
(`issueUpdatesEnabled` in `functions/src/environment.ts`):

- the bills that moved, and news of followed sub-issues, proposals and
  hearings, in the email digests;
- the daily job that keeps the followers of sub-issues, proposals and hearings
  up to date.

They are on only where the project's settings file says `ISSUE_UPDATES=on`.
With any other value, or none, the digests report new testimony alone, exactly
as they did before, and the job reads and writes nothing.

| Where                 | File                                    | Value |
| --------------------- | --------------------------------------- | ----- |
| Production            | `functions/.env.digital-testimony-prod` | `off` |
| Development           | `functions/.env.digital-testimony-dev`  | `on`  |
| Local emulators       | `functions/.env.demo-dtp`               | `on`  |
| Anywhere not set here |                                         | off   |

It is on in development so the emails and the job can be tried before launch.
Development digests have "DEV:" in their subject and go to development
accounts only.

Notices about proposals inside bigger bills have a second setting,
`BIGGER_BILLS`, which works only where this one is on too
([bigger-bills.md](bigger-bills.md)).

**To turn it on at launch:** change `ISSUE_UPDATES=off` to `ISSUE_UPDATES=on`
in `functions/.env.digital-testimony-prod`, and merge that. It takes effect
with the next production release, which deploys the functions with that file.
From the next morning, everyone who follows a bill and gets digests is told
which of their bills moved. To stop it again, change it back and release.

With the switch on, a bill's followers are also told in plain words what a
committee did with it, in their notifications on the site and in the digest:
`functions/src/notifications/README.md` says what is read.

The switch changes nothing else in the newsfeed on the site, which already
lists the bills that moved, or the follow buttons, which are behind the `issuePages`
flag.

### Initiative petitions

A law proposed by voters is told by its record: the bill was referred to the
Special Joint Committee on Initiative Petitions, or its record says the voters
approved it (`functions/src/shared/initiativePetition.ts`). Placing one on file
ends the Legislature's part and not the petition, so it is not read as the
petition's end. What became of it is read, in this order, from:

1. the bill's own record, which gains a line when voters approve a petition
   ("Approved by people at state election, Chapter 282 of the Acts of 2026")
   and none when they reject it;
2. MAPLE's record of the ballot question (`ballotQuestions` in the database,
   loaded by hand from `ballotQuestions/`), by its `ballotStatus`. "Expected on
   the ballot" is no result once that election is over.

Approved is counted with "Became law"; rejected, and not on the ballot, with
"Set aside". One with no result on either record is in a group of its own,
since the record says neither that it became law nor that it ended. The bill
pages read the same, and a petition has its own steps there and here: heard,
sent to the voters, decided.

### The issue filter in bill search

Behind the `issueFilter` flag, off everywhere. The bill search (`/bills`) can be
narrowed to a topic, an issue, a part of an issue, or "No issue yet", in place
of the older Topics filter.

- **Where a bill is** follows the rules its own page uses
  (`functions/src/shared/threadOfBill.ts`): the hearing that heard it, or that
  heard the bill it came from, and otherwise the committee that has it. A part
  is a sub-issue. "Other housing bills" can be chosen too. A bill with an issue and no hearing yet is under the issue
  alone. A bill that
  was sorted under another issue than its committee's is under each, as those pages list it.
- **It is stored on the bill** as `issuePlaces`, by a daily job
  (`functions/src/billIssues`) at 6:43 AM. An empty list is a bill that was
  looked at and is under no issue; no field at all is a bill not looked at.
- **The search index has keys, not words** (`issues`, a list such as
  `housing/transportation/5187`; `functions/src/shared/issuePlaces.ts`). The
  names come from the website, so changing one does not rebuild the index.
  Moving an issue to another topic does, by itself.
- **Which sessions it covers is read from the index**: those with any bill
  placed. With only such sessions chosen the page has Issues; with only others,
  Topics; with some of each, or none chosen, both, each saying which it is for.
  Until the index has the field the page keeps Topics, flag on or off.
- **A chosen issue goes** when only sessions it does not cover are left, since
  it could match nothing. An older link with a topic in it still works.

The job is behind a server setting, `BILL_ISSUES` (`billIssuesEnabled` in
`functions/src/environment.ts`), set in the same files as `ISSUE_UPDATES`
above: `on` in development and the emulators, `off` in production. Off, it
reads and writes nothing.

#### Turning it on

Do development first, and production once it looks right there. The times are
estimates, but for the index's size (about 49,000 bills). The commands need the
project's service account file: add `--creds <path>` to each `firebase-admin`
one.

In development:

1. **Merge to `main`.** The functions deploy, and the bill index starts to
   rebuild by itself with the new field. The old one answers searches
   meanwhile, so nothing on the site changes. Allow up to an hour. It has
   finished when this says `bills: done`:

   ```
   yarn firebase-admin run-script searchUpgradeStatus --env dev
   ```

   Wait for it: a bill written while the index is being built can be left out
   of date in it.

2. **Place the bills.** Either wait for the next morning's job, or run it now:

   ```
   yarn firebase-admin run-script fillBillIssues --env dev
   yarn firebase-admin run-script fillBillIssues --env dev --write
   ```

   The first writes nothing and says how many bills it would write; the second
   writes them, in a minute or two. On December 28, 2026 the 194th session had
   9,072 bills: 8,638 under an issue and 434 under none. That was before the
   other issues were sorted, which adds some that had no committee. Numbers far from these mean something is wrong. Run the first
   again after: it should say 0.

3. **Give the index ten minutes** to take the changes, a bill at a time.
4. **Look before switching it on**: `/bills?issueFilter=enabled` on the
   development site. The filter list starts with Issues, "No issue yet" has the
   number from step 2, and Housing opens to its parts. If it still says
   Topics, the index has no places: go back to step 1.
5. **Switch it on**: in `components/featureFlags.ts`, set `issueFilter: true`
   under `development`, and merge.

In production:

1. In `functions/.env.digital-testimony-prod`, change `BILL_ISSUES=off` to
   `BILL_ISSUES=on`, and release (merge `main` to `prod`). The index rebuilds
   with the first release that has this code, whether or not the setting is
   on; wait for it as above, with `--env prod`.
2. Wait for the next morning, when the job places the bills. Its log
   (`updateBillIssues`, in the Google Cloud console) has a line such as "8638
   of 9072 bills of the 194th session are under an issue". Production's
   database lacks some hearings (Known gaps, below): fill those first, or more
   bills will be under their issue with no part, or under none.
3. In `components/featureFlags.ts`, set `issueFilter: true` under
   `production`, and release. Look at `/bills`. Do not try it from the address
   on the live site before that: the page loads the issues' names only where
   the flag or the issue pages are on.

To take it off, set the flag back to `false` and release. The Topics filter
returns at once, and the stored places do no harm.

#### Earlier sessions

The website needs no change for one: it is offered the day its bills are
placed. Placing it takes work on the server, whose job starts at the 194th
(`FIRST_PLACED` in `functions/src/billIssues/updateBillIssues.ts`). Counted in
the development database on December 28, 2026:

|                                                       | 2025–2026 (194) | 2023–2024 (193) | 2021–2022 (192) |
| ----------------------------------------------------- | --------------- | --------------- | --------------- |
| Bills                                                 | 9,072           | 8,184           | 8,644           |
| Bills with a hearing on their record                  | 7,558           | 0               | 0               |
| Hearings MAPLE has, with bills on the agenda          | 359             | 341             | 111             |
| Bills on those agendas                                | 7,333           | 5,444           | 297             |
| Bills whose history has a hearing MAPLE does not have | 2               | 1,358           | 6,634           |
| Under an issue by today's rules, as they are          | 8,638           | 107             | 160             |
| Under an issue with the two steps below               |                 | 7,820           | 8,105           |
| Under a part, with the hearings MAPLE has             | 8,624           | 6,279           | 426             |

- **For the issues**, two steps in code. Read a bill's hearings from the
  agendas, since these sessions' records name none. And where a bill has no
  hearing, use the first joint committee its history sends it to, since the
  committee on its record is mostly gone once a session ends. That leaves 364
  bills of the 193rd and 539 of the 192nd under none: budgets, orders and
  extensions of time among them.
- **The committees** kept their codes. Two that had bills in these sessions
  are in no issue: Bonding (J32; 5 bills in the 193rd, 2 in the 192nd) and
  Covid-19 and Emergency Preparedness (J35; 36 in the 192nd). A person decides
  where they go. In the 192nd, agriculture was part of the environment
  committee, so Farming would have almost nothing.
- **For the parts**, fetch the hearings MAPLE lacks. The Legislature's service
  still gives them by number: of a sample asked for, those from 2021 and June
  2023 came back with their agendas and bills. The 193rd is missing mostly
  June 2023; the 192nd everything before March 11, 2022.
- **Then the names.** 231 of the 193rd's 328 hearings under an issue have a
  subject in the committee's own title and can show it; 97 are "Late Files",
  "Hearing 3" and the like. For the 192nd it is 37 of 106 now, and unknown for
  the hearings still to fetch. Plain names like the 194th's are written by a
  person.
- **And a person reads** each session's hearings for those one committee held
  on another's issue (the `also` lists in `functions/src/shared/issues.ts`: 37
  for the 194th).

### Study orders, and the bills the issues don't hold

- **Sent to study.** A proposal sent to study is under "Set aside" in the
  lists, and its own page names the study order.
- **Budget, bond and omnibus bills** (`loadMoneyBills.ts`, `MoneyBills.tsx`,
  `/issues/{court}/budget-and-bonds`, linked from the catalog).
  Appropriations bills are found by their titles. Bond bills are found by
  their titles or by what is in them: at least ten sections, and words that
  have the State Treasurer issue and sell bonds. One that also amends ten or
  more chapters of the General Laws is marked as covering many subjects. Any
  other bill the record leads to from ten or more bills heard at hearings is
  listed as an omnibus. The bills in `many.txt` that no rule finds are added.
  Each rule is stated on the page.

### Known gaps

- A database can lack hearings the hourly scraper missed. The development
  database's were filled on December 27, 2026; production's have not been. The
  script and its notes are on the `backfill-missing-hearings` branch.
- The issue names are in `issues.json` under `catalog.issues`, a copy of the
  guided sign-up's. When that branch merges, keep one.
- An issue's page reads every bill it lists and the bills those lead to on each
  request. The catalog reads the history
  of every bill heard in the session on each request the CDN does not answer.
  A job that stores each bill's thread would replace both.
- Lineage is followed outward from the bills heard. A later number whose own
  history names a heard bill, where that bill's history does not name it
  back, is not reached, so it is not counted or listed. Finding those takes
  reading every bill of the session, which the stored threads would do.
- A thread belongs to one hearing. A proposal that drew on bills from several
  hearings has a thread page under each, and the pages do not yet link to
  each other.
- A thread's page reads its hearing's whole agenda to find its thread, as the
  hearing's page does. Stored threads would make that one read.
- About 20 proposals join bills that are really about different things, because the
  Legislature's record names them together. Each is sorted by its first bill.
- A new session's bills are placed only by title until somebody sorts the rest.
- The picture's direction for a tie two records make between them is a rule
  of thumb (the later bill), not something the record says.

### Testimony synthesis on a thread

A thread's page can carry a synthesis of the testimony on it, after the
seven-layer method worked out on MEPLE's LD 676: who took which side, where
they came from, organized efforts, arguments by how many made them, common
ground and open questions, claims checked against official sources, and what
happened next (`components/issues/synthesis/`, `ThreadSynthesis.tsx`).

Massachusetts committees do not publish written testimony, and the
development database holds little of MAPLE's own, so the first source is a
hearing's transcript: a sentence cites moments in the recording, each a link
that opens the hearing there. A record says what was read and what was not,
what wrote it and when, and whether a person has signed it off; the page
shows all of that before anything the record says.

One record exists, for the primary care thread (hearing 5162, S.867). It was
made by hand to try the method on a thread, and it is partial: it rests on
the passages in which a speaker named the bills, a little over half of the
time the committee gave them. Its counts are of the speakers read. It has not
been checked by a person, and says so. `records.test.ts` holds every record
to the method's rules: each sentence cited, the sides adding up, arguments in
order of breadth, each open question with two views and a way to settle it.

Making records for more threads is a pipeline's job, not a page's: read the
whole of the testimony, write the record, check each citation against its
sentence, and have a person sign it off before it shows without the draft
label. Paid model runs for that are a decision for the project's director.
