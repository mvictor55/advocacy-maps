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
  bill and its Senate companion. Titles must match apart from letter case and
  spacing. Near matches stay apart.

A hearing or bill that MAPLE has no record of doesn't fail the page. The page
says the hearing is missing, or lists the bill without counts.

## Adding an issue or sub-issue

1. Find the hearing on the committee's hearings page on malegislature.gov. Its
   id is the number at the end of the hearing's URL.
2. Add the issue, or a sub-issue, to `components/issues/issues.ts`.
3. Open the page and read the bill list against the hearing's agenda.

## What the pilot is testing

- Hearings held on a stated theme, like the Joint Committee on Health Care
  Financing's, give coherent groups. A committee that hears many unrelated
  bills at once gives a group that is only a list.
- A bill that was never heard, or that was heard under another committee,
  isn't on any agenda the issue names, so it isn't on the page.
- The issues are written in a source file, so adding one takes a code change.
  If the pilot holds up, they would move to YAML synced to Firestore, as the
  conference committees are (`docs/updating-conferences.md`).
