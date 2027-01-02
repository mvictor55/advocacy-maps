# MAPLE 3.0, round 8

Everything is on the `maple-3` branch of the fork. Nothing was deployed, no
database was written to, and nothing was sent to anyone.

## 1. Live proposals shown as set aside

**255 proposals changed status.** A proposal is now set aside only when every one
of its bill numbers is. Otherwise it stands where its furthest live bill stands,
and its page says what happened to the others.

| Before                  | Now                     | Proposals |
| ----------------------- | ----------------------- | --------- |
| Set aside               | Advanced by a committee | 210       |
| Set aside               | Waiting in committee    | 22        |
| Set aside               | Passed one chamber      | 1         |
| Waiting in committee    | Set aside               | 13        |
| Waiting in committee    | Advanced by a committee | 5         |
| Advanced by a committee | Passed one chamber      | 4         |

- **The 13 that went the other way really are set aside.** For seven, a hearing
  notice was posted again after the bill went to study, and MAPLE read the notice
  as the latest news. Six are proposed constitutional amendments that were placed
  on file.
- **Compared with the Legislature's site:** 30 changed proposals, and all 30
  agree.
- **The test cases are right.** H.3121/S.1999 and H.2020/S.1152 are alive.
  H.2216/S.1420 is set aside.
- The lists, counts, filters, search, proposal, committee and legislator pages,
  the newsfeed and the emails all use the same rule.
- House and Senate copies heard on different days are now one proposal. Three
  pairs with the same title do different things, so they stay apart:
  H.1938/S.1190, H.2645/S.1663 and H.4243/S.3147.

## 2. Two small things

- "Also in" now appears by itself where the committee record already puts a
  proposal on another issue's page: 1,420 places across all issues. Each one was
  checked on the other page. No other second places were added.
- `/issues/194/taxes?mainly=housing#proposals` lands on the list, at both widths.

## 3. Proposals inside other bills

Every section number and shared passage was compared again with freshly read bill
texts: 45 places, 0 wrong. So were the 65 sections named on the "What the bill
would do" pages: 0 wrong. That shows the quotes are real. It doesn't show that
the matches are right, which takes a person.

### The 11 on Matt's list

Ten held up as possible matches. One didn't.

| No. | Proposal                                  | House sections       | Senate sections            | Compared with the list                             |
| --- | ----------------------------------------- | -------------------- | -------------------------- | -------------------------------------------------- |
| 1   | H.2347, Yes in God's Back Yard            | 42, 62               |                            | Also 62                                            |
| 2   | H.2298, site plan review                  | 41, 48               | 63, 64, 72                 | Also House 41, Senate 63 and 64                    |
| 3   | S.2835, housing production                | 41, 48               | 12, 17, 58, 63, 64, 72, 76 | Also House 41, Senate 12, 58, 63, 64 and 76        |
| 4   | H.1544 and S.998, tenant's right to buy   | 133A                 |                            | As listed                                          |
| 5   | S.2002, first-time buyer savings accounts |                      | 112                        | As listed, through its companion H.3192            |
| 6   | H.3040 and S.1969, home improvements      |                      | 139                        | As listed                                          |
| 7   | S.2827, Chapter 40R                       |                      | 84                         | As listed, through its earlier number H.309        |
| 8   | S.2959, fair housing                      | 6A, 120A, 120B, 120C |                            | Also 6A. 120C and 6A match its other numbers       |
| 9   | H.1572, Yes in My Back Yard               | 42, 62               | 66                         | Also House 42 and 62, through its new draft S.2836 |
| 10  | S.2833, plan, preserve and protect        |                      | 335                        | Weak: only "similar", with 25 shared words         |
| 11  | S.981, training for local boards          | 8                    |                            | **Didn't hold up**                                 |

S.981 and House section 8 are about the same subject. They have no long run of
the same words, and they add to different chapters of the law.

### Others we found

| No. | Proposal                                       | House sections | Senate sections | Kind    |
| --- | ---------------------------------------------- | -------------- | --------------- | ------- |
| 12  | H.305, improving housing opportunities         | 48             | 72              | Similar |
| 13  | S.176, smart growth and starter homes          |                | 84              | Shares  |
| 14  | H.4411, homes in seasonal communities          |                | 84              | Shares  |
| 15  | S.2089, first-time buyer savings accounts      |                | 112             | Shares  |
| 16  | H.890, crumbling concrete foundations          |                | 49              | Shares  |
| 17  | S.3091, crumbling concrete relief              |                | 49              | Shares  |
| 18  | S.642, crumbling concrete prevention           |                | 49              | Shares  |
| 19  | H.343, fair housing education for agents       | 120B           |                 | Shares  |
| 20  | H.3910, Somerville's right to purchase         | 133A           |                 | Similar |
| 21  | H.5464, Boston transfer fees and senior relief |                | 107             | Shares  |
| 22  | S.2762, permanently affordable homeownership   |                | 3A              | Similar |

The economic development bill is still in conference, so its pages say that
nothing is decided.

### The second bill

The same steps were run on the supplemental budget for fiscal year 2025, which
became Chapter 73 of the Acts of 2025.

| No. | Proposal                                    | Where      | In the final version  |
| --- | ------------------------------------------- | ---------- | --------------------- |
| 23  | H.341, horse racing and simulcasts          | House 74   | Section 180, the same |
| 24  | S.238, horse racing and simulcasts          | House 74   | Section 180, the same |
| 25  | H.3418, land in Framingham                  | Senate 135 | Section 186, the same |
| 26  | H.3957, Western Massachusetts Hospital fund | House 15A  | Section 19, the same  |
| 27  | H.4764, alcohol suppliers and wholesalers   | House 29   | Left out              |
| 28  | H.934 and Senate section 50                 |            | Not a match           |

Number 28 passed the comparison on standard legal wording alone, and the two do
different things. It is on the review page as a warning of what the comparison can
get wrong.

### Notices

A follower gets one notice when a person confirms a match and one when the larger
bill ends. We tried both on a sealed copy of the site with a pretend confirmation:

- With the matches as they are today, nothing went out.
- Each follower got each notice once, even when the job ran twice.
- The newsfeed cards and the email said the same thing, and the links worked.

They have their own server setting: on in development, off on the live site.

## Pages to look at

The preview's bot check turns our browser away, so we checked these on our own
copy with the development data. On the preview, put
`https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app` in front:

- A page with every match to answer. Round 12 took it out
- `/issues/194/omnibus/economic-development` (its address since round 12): what the
  bill would do to housing
- `/issues/194/housing`: the short list of proposals in it
- `/issues/194/housing/5367/S1430`: Yes in God's Back Yard
- `/issues/194/consumers/unsorted/H4764`: a proposal that was left out
- `/issues/194/omnibus/budget-2025-supplemental` (its address since round 12): a bill
  that ended

[omnibus.md](omnibus.md) has the steps for another bill, and the proposal for
"Last session, this was in...".

## What was tested

- The five checks passed: 726 tests of the server code and 2,024 of the site.
- The issue, part, proposal, big-bill, bill text and conference pages were clicked
  through at phone and computer width. No errors, and nothing ran off the side.
- With the settings for test and for the live site, the new pages don't open and
  the new sections don't show.

## What we weren't sure of

- **Weak matches.** Numbers 10, 12, 20 and 22 are only "similar". They need the
  closest look.
- **What the comparison misses.** A proposal rewritten from the start shares few
  words, so there may be others.
- **The AI summaries.** No person has checked them, and each one says so.
- **The other issues.** The economic development bill was read for housing only.
- **Two boxes on proposal pages.** "From the Legislature" and "Where to find it on
  MAPLE" still show only where Housing or Taxes is involved.
- **One old leftover.** S.1612 is listed twice in Public health.

## Questions

1. Which matches are right? Answer with the numbers on the review page, such as
   "1 yes, 2 no".
2. Should a "similar" match show on the live site once a person confirms it, or
   only "shares wording"? Both show for now.
3. When a proposal is filed again next session, should people who followed it be
   told?
4. Groups 3 to 5 in `docs/also-in.md` still wait for an answer. Should we add the
   44 we suggest?

# Follow-up to round 8

December 29, 2026. This answers questions 2 to 4 above. Question 1 is still open:
no match has been marked as confirmed.

## What changed

- **Matches.** S.981 is added as number 11, "similar". H.4411 (14) is no longer a
  match and is listed at the end of the bill on the review page as looked at.
  H.5464 (21) says only the senior tax break is alike. 3c says both give a
  preference in state grants, with a different test.
- **Whose summary it is.** Each one names its bill, such as "As H.2347". On seven
  proposals another bill carries the proposal now, and the page says how its terms
  differ: numbers 1, 5, 6, 7, 12, 18 and 19.
- **"How it moved."** A step is told once. Lines that repeat it are still there
  under "Show every step, in the Legislature's words".
- **Landing on the list.** The page moved after it opened, as its lettering loaded.
  It now stays on the list until the reader scrolls or touches it.
- **Second places.** All 45 are in: 7 from the official record and 38 as "MAPLE's
  choice". See [also-in.md](also-in.md).
- **Bills on the Governor's desk as the session ends.** The pages would have called
  such a bill dead the next day. They now wait out the Governor's 10 days.
- **Written down in what is now [omnibus.md](omnibus.md):** what a "similar" match may
  do, who is told of a proposal filed again, and what to run when the economic
  development bill ends.
- **File names.** Three files had names that differed from another's only by a
  capital letter, which can break the site on a Mac or Windows computer. Renamed.

## What was tested

- The five checks passed: 731 tests of the server code and 2,043 of the site.
- Every match was compared with the bills' texts again: 45 pairs of sections, none
  wrong.
- Every matched proposal's page was opened at computer and phone width. None
  repeats a step or runs off the side.
- All 45 second places were checked on both issues' pages.
- With the settings for test and the live site, no match shows.
- All of this was on a copy of the site with the development data. Phone tests
  were in Chromium at 375 wide, not on a real phone or in Safari.

## Worth knowing

- **Number 12 needs a close look.** H.4757 carries that proposal now, and it dropped
  the rules that matched. The match is with H.305 alone.
- **Followers.** People who follow a proposal's second issue are not told of its
  updates. Only its main issue does that.
