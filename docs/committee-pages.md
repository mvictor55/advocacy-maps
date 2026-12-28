# Committee pages

`/committees` lists a session's committees by chamber and name, and
`/committees/{court}/{code}` shows one, such as `/committees/194/H34` (House
Ways and Means). Both sit behind the `committeePages` feature flag, on in
development and off in test and production. While it is off, a committee's name
on a bill's or a hearing's page opens malegislature.gov, and on a legislator's
page it is plain text.

27 of the 29 issues are one committee's subject, so a committee's page does not
repeat its issue's page: it links to it first, and holds what that page does
not, which is who is on the committee, its hearings, all its bills in one list,
and how it has voted. MAPLE is a neutral platform. The pages compare no
committee with another, and the list is in plain order.

## Which committees have a page

The rules are in `components/committees/pages.ts`. A committee has no page when:

- its record lists no bills, before it or reported out;
- it is temporary or a special joint committee (codes that start `T` or `SJ`);
- its record was last read more than 30 days before the newest one, which
  means that the Legislature stopped listing it;
- it is one of the two replaced in 2025 (`194/J38`, `194/J44`), which a link
  cannot tell from its code; or
- its session is earlier than the 194th.

The address of a committee without a page sends the reader to the
Legislature's page for it. A code that is no committee's is not found, and nor
is an earlier session.
`CommitteeLink` (`components/links.tsx`) is the one place that decides where a
committee's name leads.

## Where each part comes from

`components/committees/load.ts` reads everything on the server.

- **What it does**: `public/locales/en/committeeWork.json`, one entry per
  committee. The sentences are AI-drafted and wait for a person's approval, as
  the issue names do. They were written from each committee's own description
  on malegislature.gov (`/Committees/Detail/{code}/194/About`), and for these
  committees from the rules as well: House Rules 7A (`H52`), 7B and 7C (`H33`),
  22 (`H36`), 27 and 33 (`H34`); Senate Rules 26 and 27 (`S29`), 27 and 27A
  (`S30`), 33 (`S31`); Joint Rules 1E (`J24`) and 1F (`J32`). A committee with
  no entry shows the Legislature's description, in quotation marks.
- **Members**: the committee's record. The page gives the day MAPLE last read
  it. Early in a session it says that no members are named yet.
- **Hearings**: the hearings search index. The two Ways and Means committees
  hold the state budget's hearings together, as the Joint Committee on Ways and
  Means (`J39`); those are listed on both committees' pages and say so.
- **Bills before it**: the bills whose own record names the committee
  (`currentCommittee`). A bill that only the committee's record lists is added
  where the bill's history last sent it there. The two can differ when a
  committee's record is out of date.
- **Bills reported out**: the committee's record, less those still before it.
- **Where a bill stands**: worked out as the bill's own page works it out, in
  the words of `public/locales/en/billStatus.json` (`standing.ts`). An
  initiative petition's result is read from its ballot question's record. The
  194th session's petitions all went to a special joint committee, which has no
  page here.
- **Testimony and co-signs**: the bill's two counts, shown apart.
- **Votes**: the recommendations on the bills it has reported out. A vote taken
  on many bills at once is listed once, with all of them.
- **How to testify**: each rule that is stated links to its text
  (`official.ts`). The page states no deadline.

A bill's record holds its full text, so only the fields the lists need are
read, and each bill reaches the browser as one short row.

## For a new session

Add the committees' entries to `committeeWork.json`, and check the rules named
in `official.ts` against that session's rules, which are adopted some weeks
after it starts. A new session's pages open when the session is added to
`supportedGeneralCourts` and its bills have been sent to committees.
