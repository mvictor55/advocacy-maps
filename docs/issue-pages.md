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
  its sub-issues and not yet reviewed; the page says so). On a phone the topics are
  folded. Under those are how far the session's bills got, the budget page, and
  every sub-issue by its issue, folded. The issues, and which committee is matched to
  each, come from the guided sign-up's list (`components/getStarted/issues.ts`, copied here from
  that branch unchanged, with `hearings.ts`). The hearings, their names and
  their bills are read from the hearings search index.
- **`/issues/[court]/[id]`** is an issue. Its sub-issues come first, in one open list,
  each with its number of proposals (`IssueParts.tsx`). Under them is every
  proposal, as one list to search and filter, with a link to it from the top,
  and then the testimony on MAPLE across all of it (`IssueVoices.tsx`). An issue
  written by hand in `issues.ts` keeps its fuller page.
- **`/issues/[court]/[id]/[part]`** is the same page narrowed to one sub-issue
  (`SubIssuePage.tsx`), with the others beside it ("Sub-issues", below).

Sessions before the 194th have no sorted bills, and their sub-issues would be their
committees' hearings (`loadHearing.ts`, `HearingThreads.tsx`). No link leads
there now, since the issue pages begin with the 194th (`issueSessions`). The code
is kept for the day somebody adds an earlier session.

### The words on the pages

One name for each level, on every page and in every doc: **topic, issue, sub-issue,
proposal, bill**. A sub-issue is never called a "part" or a "tag". A proposal's
sub-issues are all equal, so none is "main" or "extra". The code has older names:
`part` is a sub-issue and `thread` is a proposal.

A page says who made each choice it shows: the Legislature, a fixed rule, AI (and
whether a person checked it), or a person at MAPLE.

**Say it once.** Each fact is said once, at the highest level where it's true. Below
that, only exceptions show. So a list says over its rows that AI picks the
sub-issues, that the hearing details are the Legislature's, and which committee most
of it went to (`ListLead`), and a row has only what differs. A proposal's page gives
its committee's full name once, then says "the committee". A bill's page says how the
bill came out at its top, with the term explained there, and not again under the steps
of "Where it stands". Two things stay wherever they apply: the "written with AI" label
on a summary, and "How this page was made".

**A conference committee is not a sponsor.** The Legislature lists the committee in
the sponsor's place on its report, named after what it met on: "Teacher Preparation
and Student Literacy" on H.5511. `sponsorOf` (`functions/src/shared/sponsor.ts`) leaves
it out wherever a page reads the bill's own record. Pages that read the bill search's
list, and Ask MAPLE, which has a copy of the rule, follow once the functions and the
agent are next deployed.

**Hearing** is only ever the event: a committee, a date, a list of bills.

Each page gives its facts first. Where they come from and how to read them is
folded under them (`Method` in `parts.tsx`, `HowMade.tsx`).

### The list of proposals

An issue's page and a sub-issue's page show the same list with the same tools
(`proposals.ts`, `ProposalList.tsx`), so it is learned once.

- **Each proposal once, at its newest version.** Phones in schools was S.2549, then
  S.2561, then S.2581, and is S.3315 now. The list has S.3315, with the others
  folded under it. All the bills that a new draft replaced are folded under it
  too. One that went two ways is folded under both. What is folded is
  not counted (`proposals.ts`).
- **Where they stand** (`standing.ts`): became law, passed a chamber, advanced
  by a committee, no decision yet, set aside. The counts are the filter.
  - Each bill has its own status, read by one rule the whole site and the
    emails share (`functions/src/shared/proposals/versions.ts`). A bill is set
    aside only where its own last action set it aside.
  - A row says what happened to each: "S.1196 advanced · H.1744 sent to study".
    Where all its bills fared alike it says so once: "Both bills were sent to
    study" (`fates.ts`).
  - The filter shows a proposal if any of its bills has that status. The
    counts are of bills, and the page says so.
  - Where a bill is shown by itself, on a committee's or a legislator's page or
    in the newsfeed, and it went into another, it says "Still alive as S.1999"
    (`functions/src/shared/aliveAs.ts`).
  - A sixth count shows only in a list that needs it: an initiative petition
    the Legislature is done with and whose result is not known (below).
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
heard. Such a proposal has a page like any other.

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

### The menu of sub-issues

On a sub-issue's page the issue's others are beside the list, in their own order
(`SubIssueMenu.tsx`), folded on a phone. The issue's page has them open at the
top instead (`IssueParts.tsx`). Both read the same menu (`subIssues.ts`), so the
numbers agree.

An issue's number of proposals is not its sub-issues' added up. A proposal with two
of them is counted under both and once in the total. The total also has the proposals
its committee was sent whose sub-issues are another issue's. Those are a group of
their own ("What puts a proposal under an issue", below).

### Searching every issue

`/issues?q=rent` (`searchProposals.ts`) looks in the site's own bill search, by
number and title, then in MAPLE's summaries, and follows each bill found to its
proposal and its issue. The summaries are written by AI and mention
much that a bill is not about, so what only a summary matches is folded under
what the titles match. At most eighty bills are followed by title and forty by
summary. A matching bill under no issue is listed apart, and the results link
to the same search on the bills page.

### Proposals

A proposal is the bills that say the same thing. The code is in
`functions/src/shared/proposals/`, which the site and the server share.

**The rules**

1. **The text decides.** Bills whose text is at least 95% the same are one
   proposal. Titles don't count, and neither does one bill replacing another.
   A fixed rule (`likeness.ts`, `group.ts`).
2. **Bills for different towns, or about different people, are never one.** The
   town is the one the Legislature lists on the bill. The person is read from
   the title (`people.ts`). A fixed rule.
3. **AI can take a bill out, and never adds one.** It takes one out where the
   bills are about different subjects, such as voting at 16 and voting by
   noncitizens. Bills on the same subject are one proposal. Another date, amount or
   length of time never splits them, and neither does something that one of them adds
   or leaves out, such as an exemption, a duty or a group of people. The page shows
   it ("Differences across bills", below). AI is unsure only where it can't tell
   whether two bills are on the same subject. They then stay together. What the AI
   goes by is `llm/same_proposal_guide.md`.

   **AI isn't asked where a fixed rule is enough** (`llm/drafting.py`). Two bills that
   differ only in drafting are the same proposal: "of the General Laws", "as so
   appearing", section numbers or spacing. So are two that differ only in dates,
   amounts, percentages or lengths of time, and the rule lists those differences.
   Words such as "not", "no", "may", "shall" and "any" are never drafting, and neither
   is the chapter a bill changes. The rule settles 1,169 of this session's 1,779 pairs,
   and agrees with what AI said of every one. This session's answers weren't run again.

4. **Only the Legislature replaces or attaches bills.** A new draft can replace
   several, and a committee can attach some to another. The originals keep their own
   pages and testimony (`joinedIn` in `versions.ts`). Neither makes a proposal
   omnibus. That is one associated with more than one sub-issue, or with so many
   subjects that it has none (`isOmnibus` in `components/issues/subIssues.ts`).
   Proposals inside other bills are in [omnibus.md](omnibus.md).

**How the text is measured.** "As appearing in the 2024 Official Edition" is taken
out, with the commas around it, for any year and with or without "so". The rest is
put in lower case and split into words of letters and numbers. The score is twice
the words in the longest common subsequence, divided by the words in both texts.
A bill joins a proposal if it scores 0.95 or more with any bill in it. The closest
pairs join first. Two groups don't join if any bill in one can't be with any bill in
the other. That also settles a bill with no town that matches bills of two towns: it goes with
the one it matches best.

**What AI or a person told apart** is in `194/apart.txt`: two bills, who told them
apart and why. The proposal's page shows the reason, and whether a person has
checked it. To tell two more apart, add a line and run `yarn group-bills`.

**How this session's bills were read.** On January 1, 2027, AI read the texts of
every two bills of one proposal that still differed after the clean-up. A second AI,
which did not see the first answer, read those marked different and some of the
others. Six splits came of it, which no person has checked. A person then made two more. AI had
been unsure of 191 pairs, under a rule that doubted bills where one added or left out
something. Under the rule above, 189 of them are on the same subject and stay
together. No person has read those one by one. A pair AI is unsure of goes in
`194/unsure.txt`, which is empty now, and from there into the spreadsheet
`yarn review-lists 194` makes. The differences a reader would care about are in
`194/differences.ts`. Run
`yarn group-bills` again and a test says where that file no longer fits
(`differences.test.ts`).

**The 2025–2026 session** was grouped once, on the bills' full text, and saved in
`194/together.ts` by `scripts/group-bills.ts`. The site reads that file. To do it
again, run `yarn group-bills`; its header says what it needs.

**A later session's** proposals are worked out by a daily job
(`functions/src/proposals`) and stored on each bill as `proposal`. It is off until
someone switches it on ("The server-side switches", below).

**One about a person whose name MAPLE can't read** is kept apart from every other
bill, and goes on a list for a person to check. Nine bills of 2025–2026 are on
it. None matches another bill, so nothing waits on that check.

#### From one version to the next

A new draft has a text of its own, so it is a proposal of its own. The
Legislature's record says how one led to the next (`moves.ts`):

- **Replaced:** "Accompanied a new draft, see H4746", "New draft of S29, S33 and
  S45", or a conference committee's "Reported by H5350". The record of a bill in
  conference can stop there, weeks after the report became law, and only the
  report then says which bill it settles. So the report is also looked for by its
  title, which is that bill's (`followVersions` in `versions.ts`).
- **Attached:** "Accompanied S43". The committee sent the bill along with another,
  whose text stayed as it was.
- **Text:** the number one chamber prints its amendment under, while the bill goes
  on under its own. It replaces nothing.

What is left out on purpose:

- A study order. It gathers bills that have nothing in common, so it joins none
  (`studyOrders` in `functions/src/shared/lineage.ts`).
- "Reported on a part of", which ties a bill only to a larger one, and pointers to
  a report, a message or a vote.
- Where a history recommends one new draft and then says another was
  substituted, only the second counts. The first is a clerk's slip.
- A bill's own last action wins. One sent to a new draft and later set aside by
  itself went nowhere.

**Mistakes in the record** that MAPLE puts right are in
`functions/src/shared/recordCorrections.ts`, each with its reason. The proposal's
page shows the correction. Keep the list short: S.3249 is the only one so far.

### Finding your way

Two things help a reader see where they are and how much is there.

- **The trail.** An issue's page, a sub-issue's page and a proposal's page open
  with the levels above them, each a link: all issues, the topic, the issue
  and, on a proposal's page, the sub-issue, kept to one line (`Trail.tsx`). The
  page itself is not repeated there; its title is just below. A topic has no
  page, so its link goes to its issues on the catalog. An issue written by
  hand has no topic.
- **How far the bills got.** The catalog shows, for the bills heard, how many
  reached at least each step: advanced by a committee, passed one chamber,
  passed both, became law (`progress.ts`, `HowFar.tsx`). A bill counts for a
  step where it, or a bill it went into, reached it. Bills sent to study are
  counted beside the steps, since that ends a bill, and each by what happened
  to it: the match in the other chamber may go on. The steps are
  read as `stage.ts` reads them, so the counts can run low, never high.

### A proposal's page

`/issues/{court}/proposals/{bill}` is one proposal. `{bill}` is the first of its
bills, by number: House before Senate, then the lowest. Any other bill of it
leads there. So does every older address, which had the issue and the sub-issue in
it (`redirects` in `next.config.js`). An address doesn't change when a proposal's
sub-issues do. An order, a report or an amendment is no proposal, so its address
leads to the bill's own page. `loadProposal.ts` reads it and `ProposalPage.tsx`
draws it.

- **Head.** The proposal's name, the steps it took, and where each of its bills
  stands: plain words, with the Legislature's own wording and the day under
  them. A bill that went into another says where, and where that one stands now.
  It is not called dead while the bill it went into is alive. The testimony form
  is for the bill that carries the proposal now. What is law, and what a committee set
  aside, asks for none.
- **Two boxes** (`ProposalRecord.tsx`). "From the Legislature" holds nothing AI
  wrote or picked. "Where to find it on MAPLE" has one entry for each issue, and
  says once under it who decided what.
- **What it would do.** MAPLE's summary of one of its bills, or of the bill it came
  from, saying which, and that it was written with AI.
- **Differences across bills** (`Differences.tsx`,
  `functions/src/shared/proposals/differences.ts`). A table with a row for each bill
  and a column for each difference a reader would care about, and where the bill
  stands. It is left out where the bills differ only in drafting, or not at all. On a
  narrow screen, or with more differences than fit, each bill is a block. A fixed rule
  finds the words that differ and AI says what they mean; the line under the table
  says that no person has checked it, and links to the two texts. If a bill joins
  later, the table waits until its text has been read.
- **"Replaced 6 bills", "1 bill attached".** The record's words, and a link to each
  one's page and testimony. For each bill that was replaced, it says how much of it is
  in the new one, section by section: "10 of 16 sections of H.78 have a match in
  H.4746". That is a fixed rule (`functions/src/shared/omnibus/pieces.ts`). A bill with
  others attached says its text did not change. A new draft of one bill says which bill
  it came from.
- **How it moved.** A picture and a list.
  - The picture (`lineageChart.ts`, `LineagePicture.tsx`) has a row for each bill
    number, a bar as long as its record runs, and a line wherever the record
    moves the proposal from one number to another, on the first day it does. The days
    are not evenly spaced. A proposal waits for months and then changes number three
    times in a week, so each day something moved is given room, and every marked
    day carries its date. One with many such days is wider than a phone and
    slides sideways.
  - The list (`journey.ts`) is the record in date order. It opens without the
    moves between numbers, which the picture shows; a checkbox brings those in and
    quotes the record under each step.
- **Votes** (`votes.ts`, `reports.ts`). Each committee's report, with how its
  members voted where the record says, by name. Then the roll calls the record
  cites, votes on the bill first and votes on amendments folded under them. MAPLE
  does not have how each member voted on the floor, and the page says so.
- **Testimony** on its own bills. What was said on the bills it came from stays on
  their pages, and it links there.
- **At the hearing.** Each hearing of its bills, and a search of what was said.
- **What changed in the text** (`textChanges.ts`, `loadCompare.ts`,
  `TextCompare.tsx`), from each bill it came from and to each it went into:
  the later text's sections that are word for word in the earlier, changed, or
  new, and the earlier text's that were left out. A page under the proposal's
  (`/compare?from=S867&to=S3116`) shows the later text with the words that differ
  marked. Sections are matched by shared wording, one to one, because a new
  draft renumbers them. One that was split or heavily rewritten can show as
  new. Past 700,000 characters the words are not marked.
- **Lobbying** (`ThreadLobbying.tsx`): the disclosures that name its bills, linked
  to the Lobbying Explorer. Behind the `lobbyingTable` flag.
- **Why these bills are together**, for one with two bills or more, or one that was
  told apart from another: the rule, the texts side by side, and who decided.
- **Follow this** (`FollowThread.tsx`). See "Following" below.

**A bill's page** has its issues and sub-issues as its proposal's page does, and links
to that (`PartOfThread.tsx`). It says where the proposal is now if that is another bill
(`ProposalNow.tsx`).

In the code a proposal was called a thread, and some names still say so. The words
on the pages never do.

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

**One that is not a subject.** "Bills about one employee or department" (5163) is
marked `apart`: its bills have nothing else in common, so nobody can follow the
group, only its bills. It now has only those about one town's or county's police,
fire or other department, and goes once each has a sub-issue by its subject.

**Two labels.** They say what kind of bill a proposal is, and are no sub-issue
(`Labels.tsx`). A proposal can have both. Its page and its bills' pages say what
each means and who put it there.

- **Home rule** is a city's or town's own request for a law that applies only there.
  A fixed rule reads it from the Legislature's note, "Local Approval Received", on the
  bill or on one it replaced (`functions/src/shared/homeRule.ts`). It gets sub-issues
  like any other.
- **One person** is a bill about one named person, or a few, such as a sick leave
  bank. It is on its committee's issue page and has no sub-issue. AI drafted the list
  (`sortedBills/194/one-person.txt`), and no person has checked it.

#### Sorted bills

`functions/src/shared/sortedBills/194/` has a list for each issue, such as
`housing.txt`. A line is a bill: its number, its sub-issue's number, its title. A
proposal with several sub-issues has a line for each, in the list of that
sub-issue's issue. After the number, `?` means AI was unsure and `*` that a person
checked it. The site shows the check, and never shows the doubt.

**To move a proposal:**

1. In its list, change the number in the middle, on the line of every bill number
   it has. To move it to another issue, move those lines to that issue's list and
   give them a sub-issue of that issue. To add a second sub-issue, add lines instead.
2. Run `yarn index-sorted-bills`. It writes `numbers.ts` and `titles.ts`, the
   short copies the site reads.
3. Run `yarn test`. It fails if a bill has the same sub-issue twice or has none, if
   a sub-issue does not exist, if a proposal is split, or if step 2 was skipped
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

#### What puts a proposal under an issue

A proposal's issues are its committee's issue and the issue of each of its
sub-issues (`placesOf` in `functions/src/shared/issueRecord.ts`). The proposal's page
says which of the two each one is.

- **Its committee's issue.** The Legislature sends a bill to a committee. MAPLE
  matches committees to issues (`ISSUE_COMMITTEES`). AI drafted that list of matches,
  and no person has checked it.
- **Its sub-issues' issues.** AI picks sub-issues by what the proposal would change,
  whichever committee has it. The pages say so, and say it where a person has checked
  one.

Then:

- **Committees that take every subject don't count**: Ways and Means, Rules,
  Steering and the like are matched to no issue.
- **A proposal's page has one address**, with no issue or sub-issue in it. The search
  filter finds it under each issue that lists it.
- **`also` and `seeAlso`** (`functions/src/shared/issues.ts`). `also` is hearings
  no issue's committee held that are wholly on the issue: for Housing, the two on
  ballot questions. `seeAlso` is sub-issues of other issues on a neighboring subject,
  which the issue's page links to.
- **In a later session** a bill's sub-issues come from the first of the sources under
  "AI sub-issues for new bills" (below) that has an answer. One with none is "Not
  sorted yet" under its committee's issue.

**To switch these lines off for an issue**, leave its key out of `RECORD_ISSUES` in
`functions/src/shared/issueRecord.ts`. Nothing else changes. The pages have:

- **Over the rows** (`ListLead` in `RecordLines.tsx`): that AI picks the sub-issues,
  that the hearing details come from the Legislature, and the committee that more than
  half of the list went to, if there is one (`usualCommittee` in `record.ts`). It goes
  by the list as the reader has narrowed it.
- **On each row** (`RecordLines.tsx`): the day it was heard or, before a hearing, the
  day it was sent to a committee. A committee is named only where it isn't the one
  named over the list, and a row with no committee on record says so. Then its
  sub-issues. That a person checked one, or chose to list the proposal here, shows as
  an exception.
- **A filter by who heard it** (`heardByChoices` in `record.ts`): the issue's own
  committee, any other with ten or more, then "Other committees" and, where there
  are any, "Not heard yet". A choice that would show nothing is left out, and so is the
  filter where only one is left.
- **Groups at the top** (`IssueParts.tsx`): the issue's sub-issues, then "Sub-issues in
  other issues" for what its committee was sent that is about something else, then
  bills about one person, then "Also listed here". Each narrows the list below.
- **Two boxes on a proposal's page** (`ProposalRecord.tsx`):
  - "From the Legislature" holds nothing AI wrote or picked. It has each hearing with
    the committee's own topic. The topic is the agenda's (`officialTopic` in
    `hearingNames.ts`), never one of the names MAPLE drafted. One that says nothing,
    like "Bill No" or "Hearing 2", is left out.
  - "Where to find it on MAPLE" has one entry for each issue, as "Issue › Sub-issue",
    with every sub-issue the proposal has there. Under it, once: who decided what,
    and whether a person checked it. What a sub-issue covers is on its own page.

**"Also in"** on a row names the other issues that list the proposal, and says why.
A person at MAPLE added 36 listings that neither a committee nor a sub-issue gives
(`CHOSEN` in `issueRecord.ts`, [also-in.md](also-in.md)). Those say "Chosen by a
person at MAPLE". An issue's total counts a proposal once. Only its sub-issues can be
followed, not an "Also in" listing.

**An address that points inside a page** (`#proposals`) lands there when opened
directly too (`useLanding.ts`).

**A person's check** of a sub-issue is the `*` after its number in the list ("Sorted
bills", above). The pages then say a person checked it.

#### Bills that cover many subjects

Budget, bond and omnibus bills on many subjects have no sub-issue. They are in
`many.txt`, which has no numbers. An issue whose committee heard one lists it, marked "Covers
many subjects", and it is on the page for budget and bond bills.

#### The laws a bill would change

`scripts/bill-laws/194.tsv` has, for each of 7,748 bills, the laws its text would
change, those it would repeal, and those it only refers to: chapter and section
of the General Laws, or year and chapter of the Acts. It was read from the bills'
texts by rule on December 28, 2026.

**On a proposal's page** it is "Laws it would change", near the end: each law with its
name, and links to its current text on the Legislature's site. It goes by the bill the
proposal goes by now, or the next of its bills that names a law. If none does, there is
no list. `yarn index-bill-laws` writes what the page reads, and gets the names from the
Legislature's site (`components/issues/laws/`). The site has no page for a new section,
or for an act before 1998, so those have no link. For a proposal with no bill of its
own, the list comes from the sections that carry it (`yarn omnibus laws`). It is all a
fixed rule, and no AI.

#### Other, and not sorted yet

- **"Other housing bills"** is for bills somebody read that fit no sub-issue.
  It is number 0 in the code (`OTHER_PART`) and `/issues/194/housing/other` on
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
`catalog.ts`, `redirects` in `next.config.js`):

| Older address                             | Leads to                                       |
| ----------------------------------------- | ---------------------------------------------- |
| A hearing whose number a sub-issue kept   | The sub-issue with that number                 |
| Any other hearing                         | MAPLE's page of the hearing, `/hearing/5131`   |
| A sub-issue, under the wrong issue        | Its one page                                   |
| An issue that was closed, or below it     | The same place under the issue that took it in |
| A proposal under any hearing or sub-issue | Its one page, `/issues/194/proposals/H1744`    |
| A number that is nothing now              | The issue's page                               |

What a hearing's page under an issue offered is in these places now:

| It offered                                   | Now                                                           |
| -------------------------------------------- | ------------------------------------------------------------- |
| Its committee, date and list of bills        | `/hearing/N`, linked from "Hearings on these proposals"       |
| The recording, and a search of what was said | `/hearing/N`, and each proposal's page under "At the hearing" |
| Proposals to search and filter               | The sub-issue's page, and the issue's                         |
| Testimony on MAPLE                           | The sub-issue's page, and each proposal's                     |
| Follow this hearing                          | Nothing. A hearing can no longer be followed ("Following")    |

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

#### AI sub-issues for new bills

**Off everywhere until its score has been seen.** The switch is `AI_SORTING`, in
`llm/.env.digital-testimony-dev` and `llm/.env.digital-testimony-prod`.

With it on, two things run on the server, both in `llm/`:

- **Picking sub-issues** (`pick_sub_issues.py`), when a bill is filed. It reads the
  title, the full text and the current text of each law the bill would change
  (`current_law.py`): sections of the General Laws, yearly acts and budget items,
  from the Legislature's own site. It does not read the AI summary. It picks one or
  more sub-issues with a line of reason for each, and says where it is unsure. If a
  law can't be found, that is recorded, and every pick of the bill counts as unsure.
  The site has acts from 1997 on. The picks are stored on the bill (`subIssues`).
- **Checking matching bills** (`same_proposal.py`), each morning. A fixed rule first
  settles every two bills that differ only in drafting or numbers (`drafting.py`). Of
  the rest, AI reads both texts and answers same, different or unsure, and says in
  plain words how they differ. "Different", for bills about
  different subjects, takes the bill out the next morning. "Unsure", where it
  can't tell whether the subject is the same, leaves it in. It can never put one in. What
  the proposal's page shows under "Differences across bills" is kept in `proposalDifferences`. It needs `PROPOSALS` on.

The older subjects (`topics`) are still made as before, for the pages that use them.

**The rules for picking are written once**, in [sorting-rules.md](sorting-rules.md).
`yarn index-sorted-bills` puts them, with the list of sub-issues, in
`llm/sub_issue_guide.md`, which the AI reads. A test fails if the two differ.

**Before it goes on: the test on 40 checked proposals.** This one command runs it. It
needs an OpenAI key, takes a few minutes and costs about 15 cents. It never prints or
saves the key.

```bash
cd llm && python3 -m pip install -q openai requests && OPENAI_API_KEY="your key" python3 score_sub_issue_picks.py
```

It prints how many right sub-issues it missed and how many wrong ones it added.

**What a person checks.** `yarn review-lists 195` writes two spreadsheets to
`docs/review`: the sub-issues AI was unsure of, and the matching bills it was unsure
of. The last column of each is empty, for the answer. The site neither shows them nor
links to them. An answer goes in by hand:

- a sub-issue: a line for the bill in `sortedBills/195`, with `*` after the number. A
  bill on a list goes by the list, whatever AI picked;
- two bills: a line in `functions/src/shared/proposals/decided.ts`. For the
  2025–2026 session (`yarn review-lists 194`), take the line out of
  `proposals/194/unsure.txt`. If the answer is "different", add one to
  `proposals/194/apart.txt` too, and run `yarn group-bills`.

**What the site shows** for a new bill comes from the first of these that has an
answer: a list in `sortedBills`, AI's picks, last session's bill of the same title. A
proposal has the sub-issues of all its bills, and a new draft keeps those of every
bill it replaced.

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

1. Move its sub-issues as above. Delete its list, and run `yarn index-sorted-bills`.
2. Take it out of `ISSUES` (`issues.ts`), and add it to `CLOSED_ISSUES` with the
   issue that takes it in. Old links, saved searches and legislators' saved
   priorities then lead there. Never use its key again.
3. Give its committee to the other issue (`ISSUE_COMMITTEES` in `subIssues.ts`).
4. Take its name and line out of `issues.json` and `getStarted.json`, and rewrite
   the other issue's line.
5. Raise the number that starts the version in `issuePlaces.ts`, so that the search
   index is built again.

### Following

People can follow a bill, a proposal or a sub-issue. They cannot follow a whole
issue: that was decided on December 27, 2026.

Following a hearing went away in round 10. A hearing is one day, and what it heard
goes on under proposals and sub-issues, which can be followed. The live site never
had it, so no reader lost anything.

MAPLE sends updates by bill number, so following a proposal or a sub-issue
(`FollowGroup.tsx`, `shared/FollowingQueries.tsx`) follows each of its numbers
as a bill, and keeps a record of what was followed with the numbers it added.
Unfollowing takes away only those. A number that a followed proposal and a followed
sub-issue both hold stays until neither is followed. Following a sub-issue covers
every proposal that has it.

- **Right after someone follows a proposal, the page offers its sub-issues**
  (`OfferSubIssues.tsx`): "Also follow Horse racing, to hear about any proposal on it."
  It offers each one they don't follow yet, and none for a proposal that has none, as a
  budget. Someone who signs in to follow a proposal gets the offer when they are back.
  A bill's page does the same. In sign-up, sub-issues come before the bill.
- A sub-issue can be followed before it has a bill.
- **When a bill is replaced or attached, its followers move along with it.** They
  follow the bill it went into too, and get one notice (`movedOn`). It names the
  bills that moved, says whether they were replaced or attached, quotes the
  Legislature's line, and has a link to unfollow.
- **When a bill joins a proposal, its followers follow it from the next morning.**
  They get no notice of that. They hear of the bill with its first news, which says
  that it is part of the proposal they follow.
- **When a bill is taken out of a proposal, its followers go on following both.**
  They then have a record for each, and get one notice (`takenOut`). It says which
  bill, who decided it and why, and has a link to unfollow the separate one. Taken
  out means told apart by AI or a person. Otherwise nothing is changed.
- If the House and the Senate bill of one proposal go into different bills, the
  proposal's followers follow both.
- **When a bill carries the proposal beside others**, such as a budget, followers of the
  proposal and of its sub-issues get an alert (`carried`). It is built, and off. See
  "Alerts" in [omnibus.md](omnibus.md).
- A proposal with no bill of its own can be followed too. Its record has its address in
  place of a bill's number, and no bills until one joins it.
- Someone who follows a single bill moves along with it as well. They are not given
  its match in the other chamber. A bill they then unfollow stays unfollowed.
- The page of the bill a proposal went into shows "Following" to those who moved
  along, and its button unfollows it.
- **A bill's page has two choices** (`bill/v2/FollowChoices.tsx`): "Follow this
  proposal", the main button, and "Just this bill" beside it. They show which of the
  two the reader follows now. Choosing "Just this bill" while following the proposal
  changes from one to the other. Choosing the proposal keeps a bill the reader
  followed by itself as theirs, so it stays when they unfollow the proposal. Visitors
  who aren't signed in see both, and are asked to sign in when they press one. A bill
  with no proposal page has the one button it always had.
- The line under the two says which bills the proposal covers. It adds "and any bill
  that joins later" only with the `proposalUpdates` flag on, and only for the current
  session: the morning job does that, and the website can't see whether it is on.
- A follower who opens the page after it has gained a number is brought up to
  date there too.
- The profile's Following tab lists sub-issues and proposals first. The bills that
  came with them are counted under "Bills I Follow", not listed: a sub-issue can
  hold a hundred (`useFollowedGroups.ts`).
- The newsfeed says what brought a bill there.
- The email digest says which bills moved, under what the reader follows them
  through, with the bills that took the same step together
  (`functions/src/notifications/moves.ts`), beside the new testimony.

**The morning job** (`functions/src/subIssues`) runs before the digests, in this
order. Each step leaves out what an earlier one told the same person, so nobody
hears of one move twice, even if they follow two sub-issues of one proposal.

1. **Proposals** (`updateProposalFollowers.ts`). It reads forward from the bills in
   a follower's record (`functions/src/shared/proposals/moves.ts`), so it adds the
   bills the proposal went into and not the others a new draft took in. A number
   MAPLE has no copy of yet waits for the day it has one. It also reads which
   bills are in each proposal now (`proposal` on the bill, or `194/together.ts`),
   adds those that joined, and parts a follower's record in two where a bill was
   told apart (`planTakenOut` in `plan.ts`).
2. **Sub-issues** (`updateSubIssueFollowers.ts`). It adds the bills placed under a
   sub-issue, and tells its followers. In a new session it moves each follower of a
   sub-issue on with it.
3. **Single bills** (`updateBillFollowers.ts`). It goes by moves of the last 30 days
   that came after the reader followed the bill, so turning the switch on sends
   nobody a year of old news.

Because of that job, a bill's followers are not also told at once that it was
replaced: the news comes the next morning, in one notice.

The job and the digest run on MAPLE's servers, where the website's feature flags do
not reach, so they have a switch of their own (below). A preview has the pages and
the buttons only.

#### The server-side switches

What runs on its own on the server has a setting there, since the website's feature
flags don't reach it. Each is on only where the project's settings file says `on`.
With any other value, or none, it reads and writes nothing.

| Setting         | What it runs                                                           |
| --------------- | ---------------------------------------------------------------------- |
| `ISSUE_UPDATES` | Emails and notices on what people follow (below)                       |
| `OMNIBUS`       | Notices on proposals inside other bills ([omnibus.md](omnibus.md))     |
| `BILL_ISSUES`   | The issues in bill search ("The issue filter in bill search")          |
| `PROPOSALS`     | Which new bills are one proposal ("Proposals")                         |
| `AI_SORTING`    | AI's sub-issues for new bills, and its check of matching bills (above) |

`AI_SORTING` and `OMNIBUS` are off everywhere. `AI_SORTING` is set in `llm/`. The others:

| Where                 | File                                    | Value |
| --------------------- | --------------------------------------- | ----- |
| Production            | `functions/.env.digital-testimony-prod` | `off` |
| Development           | `functions/.env.digital-testimony-dev`  | `on`  |
| Local emulators       | `functions/.env.demo-dtp`               | `on`  |
| Anywhere not set here |                                         | off   |

**To turn `PROPOSALS` on**, once a new session has bills: change `PROPOSALS=off` to
`PROPOSALS=on` in the production file, and release. The next morning's job reads
the session's bills and stores each one's proposal. Until then each new bill is a
proposal by itself. Its first run reads the full text of every bill of the session;
after that it reads only what changed.

**Two things are behind `ISSUE_UPDATES`** (`issueUpdatesEnabled` in
`functions/src/environment.ts`):

- the bills that moved, and news of followed sub-issues and proposals, in the
  email digests;
- the daily job that keeps the followers of sub-issues, proposals and bills up to
  date.

Off, the digests report new testimony alone, exactly as they did before.

It is on in development so the emails and the job can be tried before launch.
Development digests have "DEV:" in their subject and go to development
accounts only.

Notices about proposals inside other bills have a second setting, `OMNIBUS`, which
works only where this one is on too ([omnibus.md](omnibus.md)).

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
narrowed to a topic, an issue, a sub-issue, or "No issue yet", in place
of the older Topics filter.

- **Where a bill is** follows the rules its own page uses
  (`functions/src/shared/threadOfBill.ts`): the hearing that heard it, or that
  heard the bill it came from, and otherwise the committee that has it. A bill is
  under its committee's issue and under each of its sub-issues, as those pages list
  it. "Other housing bills" can be chosen too. One with no sub-issue yet is under the
  issue alone.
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
   number from step 2, and Housing opens to its sub-issues. If it still says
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
   bills will be under their issue with no sub-issue, or under none.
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
| Under a sub-issue, with the hearings MAPLE has        | 8,624           | 6,279           | 426             |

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
- **For the sub-issues**, fetch the hearings MAPLE lacks. The Legislature's service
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
  A job that stores each bill's proposal and where it went would replace both.
- A new session's bills are placed only by title until `AI_SORTING` is on or somebody
  sorts the rest.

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
