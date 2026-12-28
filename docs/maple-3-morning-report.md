# MAPLE 3.0 branch: morning report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

**Where things stand:** Parts 1 to 5 are done and pushed. Every piece is behind a switch that is off on the live site. What I could not test, and what still needs a person, is listed in sections 3 and 6.

_Last updated: at the end of the night. The last code change passed every one of GitHub's checks._

## How to read the preview

The preview uses MAPLE's development settings, so everything unreleased is switched on there. Nothing in this branch is switched on for the live site. To switch one feature off or on for a single visit, add it to the address, for example `?billPageV2=disabled`.

Good places to start:

| Page                                               | Address on the preview           |
| -------------------------------------------------- | -------------------------------- |
| Homepage (its six topics now open the issues)      | `/`                              |
| Issues (first in the menu)                         | `/issues`                        |
| An issue                                           | `/issues/194/housing`            |
| A bill (new bill page; open it on your phone too)  | `/bills/194/H4746`               |
| A legislator                                       | `/legislators/194/ACM1`          |
| The same legislator's bills, by issue              | `/legislators/194/ACM1#bills`    |
| Co-signing: the "Cosign" link under each testimony | `/bills/194/H4746?tab=testimony` |
| The guided sign-up, issue first                    | `/get-started`                   |
| Legislator sign-up (Legislator card)               | the Sign Up button, top right    |

### The switches on this branch

Every piece is behind a switch that is **off on the live site**. To drop a piece, turn its switch off in `components/featureFlags.ts` (one word per environment). The ones marked "new" were added on this branch.

| Switch                          | What it turns on                                                                            | Development and preview | Live site |
| ------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------- | --------- |
| `issuePages`                    | Issue pages and following                                                                   | on                      | off       |
| `issuesEverywhere` (new)        | Homepage topics open issues; legislator priorities and bills by issue                       | on                      | off       |
| `billPageV2`                    | The new bill page                                                                           | on                      | off       |
| `billPageJumpLinks` (new)       | On phones, the new bill page as one long page with jump links                               | on                      | off       |
| `billVotes`                     | How each legislator voted, on the bill page                                                 | on (was off)            | off       |
| `legislators`                   | Legislator pages                                                                            | on                      | off       |
| `districtProfile` (new)         | "About This District" on a legislator's District tab                                        | on                      | off       |
| `billCosigns` (new)             | Co-signing someone's testimony on a bill. The server has its own switch too, `BILL_COSIGNS` | on                      | off       |
| `guidedSignUp` (new)            | The guided sign-up at `/get-started`                                                        | on                      | off       |
| `legislatorAddressLookup` (new) | Find your legislators by typing your address                                                | on                      | off       |
| `legislatorBrief`               | Research brief                                                                              | on                      | off       |

## 1. Questions I would have asked you

Most important first. Each row is something I decided without you. The last column says how to undo it.

| Question                                                                                                                                                                    | What I did                                                                                                                                                                   | Why                                                                                                                                                                                                      | How to change it                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The new email switch: on or off on MAPLE's development server?                                                                                                              | On there, off for the live site.                                                                                                                                             | So the team can try the emails and the daily job before launch. **Once this merges to main, development accounts that follow things start getting bill-movement emails** (marked "DEV:" in the subject). | One line: `ISSUE_UPDATES` in `functions/.env.digital-testimony-dev`.                                       |
| Decision 5: on a phone, is the new bill page tabs or one long page?                                                                                                         | One long page with jump links below tablet width; tabs on wider screens.                                                                                                     | The Doc's suggestion.                                                                                                                                                                                    | Switch `billPageJumpLinks`. Add `?billPageJumpLinks=disabled` to a bill's address to see tabs on a phone.  |
| Decision 8: what does "by issue" mean for a legislator's bills?                                                                                                             | A bill is under an issue once one of that issue's committee hearings has heard it, the same rule the issue pages use. Bills not yet heard are counted in a line at the foot. | One rule across the site. The other choice, the committee a bill sits in today, would move bills out of Housing the day they reach Ways and Means.                                                       | Switch `issuesEverywhere`. The rule is in `components/LegislatorProfile/data/billsByIssue.ts`.             |
| The homepage hasn't shown its six topics since the redesign. Bring them back so they can open the issues?                                                                   | Yes, in the panel at the top, above "Latest Features", behind `issuesEverywhere`.                                                                                            | You asked for the homepage's topics to open issue pages, and the redesign's code says the topics were to come back in that panel. On a desktop the panel now covers the top of the statehouse drawing.   | Switch `issuesEverywhere`, or revert "the six topics back on the homepage".                                |
| Do co-signs count in a bill's testimony totals?                                                                                                                             | Yes: each counts as one testimony for its position.                                                                                                                          | That is how the server already counts every testimony; changing it means changing the counting job. Decision 6 (what testimony attaches to) is still open, so I left the counting alone.                 | Would need a change in `functions/src/testimony/updateTestimonyCounts.ts`.                                 |
| Should a co-sign with no note show in a bill's list of testimony?                                                                                                           | No. It counts in "Cosigned by N" on the testimony it supports, and shows on the co-signer's own profile. One with a note is listed.                                          | Same as conference pages today. Otherwise a popular testimony would bury the list under one-line entries.                                                                                                | `listedOnBill` in `components/testimony/cosign/helpers.ts`.                                                |
| Should Browse Testimony list co-signs?                                                                                                                                      | No, where the switch is on.                                                                                                                                                  | Its search index can't say whose testimony was co-signed, so a co-sign would show with no context. **Turning `BILL_COSIGNS` on for the live site rebuilds the testimony search index once.**             | The filter in `functions/src/testimony/search.ts`.                                                         |
| When has the new session "got bills", so `/issues` switches over to it?                                                                                                     | When 1,000 of its bills are with a committee. The site checks by itself.                                                                                                     | An issue's page lists bills by the committee hearing them, so it is empty until bills reach committees. A full session has about 7,000.                                                                  | One number: `NEW_SESSION_BILLS` in `components/issues/opening.ts`. Zero switches over straight away.       |
| Should the new bill page open with the AI summary?                                                                                                                          | Yes, first on the Overview, on every screen size.                                                                                                                            | The current page opens with it; the new page had it only on the last tab, so the page would have done less.                                                                                              | Revert "New bill page: open with the summary".                                                             |
| Should legislators' names on a bill open MAPLE's own legislator pages?                                                                                                      | Yes, where those pages are on. A name MAPLE has no page for keeps its link to the Legislature's site.                                                                        | So a bill leads to its sponsor and voters on MAPLE, and back. It matches what the legislator-links fix already does for profile and Ask MAPLE links.                                                     | Revert "legislators' names open MAPLE's legislator pages".                                                 |
| What should a visitor see first on a page nobody has claimed? Nearly every page will be unclaimed at launch.                                                                | The Priorities tab stays first, as the team built it. It says the page isn't claimed, then shows "Recent activity" from the public record underneath.                        | Keeps the team's tab order, and the page still opens on real content.                                                                                                                                    | To drop Recent activity: one line in `LegislatorTabs.tsx`.                                                 |
| Should the Priorities form refuse to save fewer than three priorities?                                                                                                      | No. It asks for three to five and saves what it is given.                                                                                                                    | An office can publish its first priority and add the rest later. Refusing felt heavy-handed for a brand-new page.                                                                                        | One word: `ENFORCE_MIN_PRIORITIES` in `components/LegislatorProfile/priorities.ts`.                        |
| The team's sidebar shows "Others' testimony on their bills" on every page. You decided the Testimony tab stays grayed out until a page is claimed. Does the sidebar go too? | Kept the sidebar on every page.                                                                                                                                              | It lists testimony residents wrote about the bills; it shows no counts or stances, and it isn't the legislator's own testimony. Removing it would make the team's page do less.                          | One line in `LegislatorSidebar.tsx`.                                                                       |
| The Votes tab has a short "How to read Massachusetts votes" box from the rebuild. Does that count as editorializing?                                                        | Kept it.                                                                                                                                                                     | It describes the process (few bills get a roll call; many roll calls are lopsided), not any legislator.                                                                                                  | Delete the `<HowToRead />` line in `TabComponents/VotesTab.tsx`.                                           |
| The prompt names a branch `guided-signup-issue-first`. It isn't on your fork. Which branch is the issue-first tour?                                                         | Used `guided-signup-everyday`.                                                                                                                                               | Ticket #2411 is a draft pull request, and its code comes from `guided-signup-everyday`. Its description calls it "the issue-first version". It also carries the address lookup (#2391).                  | Turn off `guidedSignUp` and `legislatorAddressLookup`, or revert the merge "Merge guided-signup-everyday". |
| Which sub-issues does the tour offer to follow?                                                                                                                             | The part of the issue the person picked first, then the parts with the most bills, five at most, plus a link to the whole issue.                                             | An issue can have a dozen parts; a short list keeps the step quick. Only parts whose name says what they are about are offered ("Late Files" is not).                                                    | The number is `SUB_ISSUES_OFFERED` in `components/getStarted/FollowSubIssues.tsx`.                         |
| When a legislator files a priority under an issue, what happens to the old topic tag?                                                                                       | It stays stored as it was. The issue is stored in a new field beside it and is shown in its place.                                                                           | You asked to keep the old tags' stored fields. Turning the switch off shows the page as before.                                                                                                          | Switch `issuesEverywhere`.                                                                                 |
| Where do legislators find Ask MAPLE and the research brief?                                                                                                                 | A "Tools for your office" panel on their own claimed page, plus "Your Legislator Page" in their account menu.                                                                | You asked for a clear way in from the claimed page or the account menu. Who else can use either tool is unchanged (decision 20 is still open).                                                           | Its own commit: "a way in to Ask MAPLE and the research brief".                                            |
| Someone signed in with an ordinary account opens an unclaimed page. What does "Claim this page" say?                                                                        | It tells them to sign out and sign up with a State House email address.                                                                                                      | Decision 17: a claim starts from a State House address. An existing account can't be turned into a legislator's.                                                                                         | Wording: `claim.signedIn` in `public/locales/en/legislators.json`.                                         |
| The team's header had a "Terms Served" tile that showed "?".                                                                                                                | Replaced it with a count of committees. Funds Raised shows only when there is a figure.                                                                                      | MAPLE has no reliable source for terms served, and the rule is never to ship placeholder figures.                                                                                                        | In `LegislatorProfilePage.tsx`.                                                                            |
| How long can a priority be?                                                                                                                                                 | Name up to 60 characters, text up to 250, the "in their own words" statement up to 1,000.                                                                                    | The team's wording already said 250 for the text. The other two are my guess at what keeps the page readable.                                                                                            | Three numbers at the top of `priorities.ts`.                                                               |
| Turn on "how each legislator voted" (`billVotes`) in development?                                                                                                           | Yes, development only.                                                                                                                                                       | It works against the development data: the names under Yea matched the tallies on the two bills checked.                                                                                                 | Switch `billVotes`.                                                                                        |
| On the long phone page, should a long bill history be folded?                                                                                                               | Yes: the latest ten actions, with "Show all".                                                                                                                                | The budget bill's phone page was about a quarter shorter.                                                                                                                                                | Revert "a long bill history opens at its latest actions".                                                  |
| Co-signing when you have an unfinished draft of your own testimony on that bill?                                                                                            | The co-sign replaces the draft. The form warns first.                                                                                                                        | The server keeps one testimony per person per bill.                                                                                                                                                      | Wording: `cosign` in `public/locales/en/testimony.json`.                                                   |
| Does "About This District" need its own switch, since it shows nothing until its data is built?                                                                             | Gave it one, `districtProfile`.                                                                                                                                              | So it can be dropped with one change, like the rest.                                                                                                                                                     | Switch `districtProfile`.                                                                                  |
| In the one-word conflict in `rollCalls.test.ts`, which example surname should stay?                                                                                         | Kept "Rowe" (from the issue pages branch).                                                                                                                                   | The other side used the surname of a real senator. The project's rule is that test examples use invented names.                                                                                          | One word in `components/bill/rollCalls.test.ts`.                                                           |

## 2. What works, and how I tested it

### Part 1: the three branches, combined

Merged in the order you gave, each as its own merge so the history shows where each piece came from. Nothing was squashed or rebased, so Andre Coullard's commits and everyone else's keep their authorship.

1. `legislator-signup` (055df416): merged cleanly.
2. `claude/peaceful-ramanujan-sks4hw` (c0030579): three conflicts, resolved as you described (see section 5). I also fixed the break Git doesn't warn about: the new bill page now uses `PageBanner`.
3. `issue-pages-clearer` (4065205d): two conflicts, resolved as you described.

**Tested:** on the combined code I ran the five checks the project runs on every pull request. All passed: types, formatting, lint (no errors), 884 website tests and 303 Cloud Functions tests. These are the same numbers as the Dec 27 trial merge.

**GitHub's checks:** the Integration Tests job on GitHub failed on the first two pushes, and it is not this branch's fault. Three tests for the weekly conference email fail whenever they run in the first hour of a Monday, Eastern time, and the pushes landed at 12:25 and 12:46 a.m. Each of the three branches passes on its own, and so does main. I've left a suggested task for fixing those tests on main. _(Later pushes are noted below as their results come in.)_

### Part 2: one legislator page, built on the team's

There is now one legislator page: the team's (`components/LegislatorProfile`). The rebuilt page's separate folder and its `legislatorProfileV2` switch are gone. Section 4 lists what was kept, improved and replaced. In short:

- **Claimed or unclaimed** shows as a marker in the header of every page.
- **"Claim this page"** opens the legislator sign-up with that legislator already chosen. It used to be an email link.
- **Only an account with the legislator role** counts as having claimed a page. The rebuild accepted any public profile that named the legislator; that is not carried over.
- **Testimony tab** is grayed out with a lock until the page is claimed. **Elections tab** is hidden until it has content.
- **Priorities** (ticket #2127): three to five priorities, one form with one Save, and a clear empty state for visitors and for the legislator.
- **Bills tab:** each recent bill links to its page and shows a stage tracker; committees show House or Senate chair and their next hearing; upcoming and recent hearings are listed with links.
- **Votes tab:** floor roll calls with the full tally, and posted committee votes.
- **Legislators' tools:** on their own claimed page, a way in to Ask MAPLE and the research brief.

The whole page is behind the existing `legislators` switch, which is off on the live site.

**Tested:**

- The five checks, on the finished Part 2 code: types, formatting, lint (no errors), 913 website tests and 303 Cloud Functions tests, all passing.
- New automated tests (29 added): who counts as having claimed a page (legislator role yes; pending, ordinary, organization and admin accounts no; a legislator account for a different page no); the Priorities view in each empty state and with three and five priorities; the form (starts at three, stops at five, one save, error messages); how priorities are stored and read back; the Testimony tab locked and unlocked; Elections hidden; sign-up opening on the right legislator; the stage tracker in Recent Bills; the tools panel.
- In a browser, at desktop and phone widths, on Rep. Madaro's page (`/legislators/194/ACM1`) against MAPLE's development data: the header, and the Priorities, Bills and Votes tabs. Nothing runs off the side of a phone screen. The Recent Bills and Committee tables used to run off the side on a phone; they now stack.
- The Priorities view, the form and the tools panel, each state, on a scratch page with invented data (see "couldn't test" for why).
- **Floor roll calls on the Votes tab**, on the preview at phone width at the end of the night: 281 roll calls for Rep. Madaro, each with its tally and a link to the official roll call. Earlier in the night this tab said the records weren't available. The page was asking the database for them in an order it has no index for; I changed the request to match the index the project already defines, and it works against the development data.

### Part 3: the new bill page

Built by a second session working alongside me, in six commits, then merged. On the new bill page (`billPageV2`):

- The trail to the bill's issue and proposal (where issue pages are on), and the research brief link (behind `legislatorBrief`).
- The Overview opens with the summary and topic tags. Lobbying carries its BETA tag again.
- The redesign's look (#2287): breadcrumb (Home > Bills > number), topic tags, tab spacing.
- On phones, one long page with jump links (decision 5), behind `billPageJumpLinks`.
- How each legislator voted is on in development.
- Legislators' names (the sponsor, the cosponsor list, each name on a roll call or a committee vote) open MAPLE's own legislator page where those pages are on. A name MAPLE has no page for keeps its link to the Legislature's site. I added this after Part 3 was merged, so a bill leads to its legislators and back.

**Nothing the current bill page offers was dropped.** The full list, with where each thing is on the old page and on the new one:

| What the current page gives                                                  | On the new page                                                                  |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Banners: pending upgrade, older session, ballot initiative, conference       | Top, same components                                                             |
| Way back to the bill list                                                    | Breadcrumb: Home > Bills > number                                                |
| Bill number linking to malegislature.gov                                     | Number line above the title                                                      |
| Status and latest action                                                     | Status flag plus "Latest action" line                                            |
| Full bill history                                                            | History & votes tab                                                              |
| Follow button (signed in)                                                    | Header, same conditions                                                          |
| Trail to issue and proposal                                                  | Under the header (added)                                                         |
| Bill text and PDF                                                            | Text & summary tab                                                               |
| Testimony counts by position                                                 | First stat tile and "Testimony at a glance"                                      |
| Hearing video and transcript                                                 | Hearing tab; linked from the header and the Overview (one more click than today) |
| AI summary with its disclaimer                                               | First on the Overview (added); also on Text & summary                            |
| Topic tags, opening a search in a new tab                                    | With the summary                                                                 |
| Sponsors and cosponsor list                                                  | Header: lead sponsor with photo; "N cosponsors" opens the same list              |
| Testimony list with author filter, sorting, report, edit and delete your own | Testimony tab, plus a position filter and copy link                              |
| Lobbying, marked BETA, with a link to the Explorer                           | Lobbying tab, BETA tag added                                                     |
| Current committee, upcoming hearing date                                     | Header and Overview                                                              |
| Add-testimony panel, research brief link, bill tracker                       | Sidebar; on a phone, the add-testimony panel comes before the sections           |

**Tested:** the five checks on the merged code (1,213 website tests and 347 Cloud Functions tests, all passing). Twelve new tests: the trail and brief behind their switches, the long phone page (sections, jump links, folded history, landing on a section), tabs kept where the switch is off or the screen is wide, the breadcrumb, topic tags. In a browser against development data, at desktop and phone widths: H.5000, H.868, H.4000, H.4746, S.3 and an older-session bill. I looked at H.4746 again at both widths after merging.

For the legislator links: four more tests, and in a browser on the budget bill (H.4000) I opened every roll call and committee vote. 1,771 names led to MAPLE's pages and the three members MAPLE doesn't have (codes AMF1, RME1, V_H1) kept the Legislature's link. I opened three of the MAPLE pages; each loaded the right legislator.

**Left as it is, and worth knowing:**

- Between small-laptop and desktop widths (about 992 to 1199 pixels) the six tabs don't fit on one line and the strip scrolls sideways.
- On phones the lobbying table's "Most recent position" heading is cut off.
- A few committee-vote names show as member codes (for example AMF1) because those members aren't in the session's member list.

### Part 4: the server-side switch, and opening on last session

Built by a second session working alongside me, in two commits kept apart so the first can be its own pull request.

**The switch.** Bill-movement and sub-issue news in the email digests, and the daily sub-issue job, now sit behind one server-side switch, `ISSUE_UPDATES`. It is **off for the live site** and on for development. It is a line in a committed settings file, the way the server's other settings already work.

- With it off, the digest emails are the same as today's (new testimony only) and the daily job reads and writes nothing.
- **To turn it on at launch:** change `ISSUE_UPDATES=off` to `ISSUE_UPDATES=on` in `functions/.env.digital-testimony-prod` and merge. It takes effect with the next release to the live site.
- The newsfeed on the site and the follow buttons are not covered; they stay behind the website's `issuePages` switch.

**The new session.** Once the 2027-2028 session is added to the code:

- `/issues` keeps opening on 2025-2026 until the new session has bills. "Has bills" means at least 1,000 of its bills are with a committee; the site counts this by itself, so nobody has to flip anything.
- Until then the page says "You are looking at last session, 2025–2026, not the current one. It ended January 5, 2027", explains that the new session's bills are not on MAPLE yet, and links to the new session's list.
- An issue's page and a hearing's page say the same and link to their counterpart in 2027-2028, where its parts can be followed.
- From January 6 the 2025-2026 pages say the session ended, and their "Write testimony" and follow buttons go.

The 2027-2028 session is **not** added. The tests add it for themselves.

**Tested:** the five checks on the merged code: 1,242 website tests and 358 Cloud Functions tests, all passing. New tests cover the digest with the switch on, off, missing and set to a wrong value; the daily job doing nothing when off; the live and development values read from the settings files; the opening rule; and the wording at 11:59 pm on January 5 and midnight on January 6, Boston time. With the switch off, the email came out identical to main's. In a browser at phone and desktop widths against development data: `/issues`, an issue, a hearing and a proposal page, as they are today, and again with the new session added by a temporary local edit (thrown away afterwards) and the clock moved to January 7.

After everything was merged I looked again at a proposal page on a phone-width screen and fixed one small thing: the lower boxes were six pixels wider than the top one.

**For whoever adds the session (ticket #2363):** two tests in `tests/integration/conferences.test.ts` will break when it is added, because they create bills in "the current session" but read them back from session 194. This is from reading the code; they were not changed.

### Part 5, piece 1: issues everywhere (decision 8)

Behind the new switch `issuesEverywhere`, and only where issue pages are on:

- **Homepage:** the six topics are back, in the panel at the top under "Browse by issue", and each opens its issues on the Issues page. The homepage has not shown its topics since the redesign (#2287); the redesign's code carries a note that they were to come back in that panel. The "Latest Features" tiles sit under them as before.
- **Legislator priorities:** the form's topic picker lists the 29 issues, grouped under the six topics. A priority filed under an issue is named for it and links to the issue's page.
- **Legislator Bills tab:** "Bills by Topic" becomes "Bills by Issue". Each issue with a bill of theirs links to its page, with up to four of the hearings that heard them. The Sponsored / Cosponsored / All buttons work as before.

The old topic tags stay stored everywhere. With the switch off, every page reads and looks as it did.

**Tested:** the five checks (955 website tests at that point, all passing). Seventeen new tests: the grouping rule, the Bills tab by issue (links, buttons, a failed read), priorities filed under an issue (stored beside the tag, named, linked, picker lists 29 issues under 6 topics), the homepage link. In a browser: Rep. Madaro's Bills tab by issue at desktop and phone widths against development data, and the priorities view and form with invented data.

For the homepage: three more tests (the topics show only with both switches on, and each links to its issues). In a browser against development data I looked at the homepage at phone, tablet and desktop widths, and clicked "Housing, Transit & Community" on a phone-width screen: it opened the Issues page with that topic's issues open.

### Part 5, piece 2: the guided sign-up, issue first (ticket #2411)

Merged `guided-signup-everyday` (23 commits): the tour at `/get-started` behind `guidedSignUp`, and the address lookup (#2391) behind `legislatorAddressLookup`. Then one commit of mine: on the tour's follow step, **the parts of the chosen issue are offered to follow**, each with the site's own follow button. A second small fix: a hearing whose name in the Legislature's data is just "Bill No" was listed under that name; the tour now calls it a hearing with no title, as the issue pages do.

**Tested:** the five checks (1,182 website tests at that point, all passing, including the branch's own 1,800-line tour test). Seven new tests for the sub-issue offer. In a browser at desktop and phone widths against development data: the welcome, the topic step and the issue step. The follow step needs a signed-in account, so I saw only its "create an account" message.

### Part 5, piece 3: co-signing bill testimony

Built by a second session working alongside me, in three commits (server, website, integration tests). Until now a person could co-sign only on conference pages. Behind the new switch `billCosigns`:

- Each testimony on a bill has a **Cosign** link, on the new bill page and the current one. Signed out, it opens the sign-in box.
- The form takes an optional short note. A testimony shows "Cosigned by N".
- You cannot co-sign your own testimony, a legislator's testimony, or another co-sign. A person still gets one say per bill: a co-sign counts as your testimony on that bill, so someone who has already testified there cannot also co-sign. The server enforces all of this, and the page explains a refusal in plain words.
- The count reads "Cosigned by 12 people, from 3 Senate districts and 5 House districts", as on conference pages.
- The server has its own switch, `BILL_COSIGNS`, off for the live site, so nobody can file a bill co-sign there even by going around the website.

**Tested:** the five checks on the merged code: 1,297 website tests and 370 Cloud Functions tests, all passing. About 50 new tests: the rule with the server switch on and off, the search filter, the button shown or hidden by rule and by switch, the form's states, the tally, the labels, and the testimony form never saving over a co-sign. In a browser, signed out, on H.4746 at desktop and phone widths: Cosign shows under both testimonies and opens the sign-in box; with the switch off no button shows. I looked again at phone width after merging.

The integration tests, which only GitHub can run, pass there after one fix to a test (see "GitHub's checks on later pushes").

**Not tested:** filing a co-sign for real in a browser. It needs a signed-in account.

### Part 5, piece 4: "About This District"

Merged `district-data-panel`: Census figures for a legislator's district beside the statewide ones, its cities and towns, and how the figures are made. Behind the new switch `districtProfile`. **It shows nothing yet**, because the district figures haven't been built for the development or live data; building them is a script for a person to run (section 6).

**Tested:** the five checks (1,201 website tests and 347 Cloud Functions tests, all passing; the branch brings 44 tests of its own). I looked at the panel at desktop and phone widths with the branch's sample district.

### Part 5, piece 5: small fixes

Merged as they were, each its own merge: `fix-testimony-links-overflow`, `fix-lobbying-bill-filters-mobile`, `ask-maple-answer-rules`, `ask-maple-interface-fixes` and `fix-legislator-links`. For the last one, legislator links go to MAPLE's own legislator page where the `legislators` switch is on, and to the Legislature's site where it is off; the branch already did exactly that, so nothing needed changing.

**Tested:** the five checks on the five merges together (942 website tests at that point, all passing). GitHub's checks passed, including the Ask MAPLE chat service's own tests. I did not look at these in a browser one by one.

### Part 5, piece 6: the layout audit script

Merged `qa-layout-audit`. I added a list of the 3.0 pages (`scripts/qa/routes-maple-3.json`), an option to name the browser to use, and one fix to the script itself: it was counting text inside closed fold-out sections as "covered", which gave about 900 false alarms on the Issues page.

I ran it twice at phone and desktop widths over 18 pages (the homepage, Issues, an issue, a hearing, the budget page, the bill list, two bills, a legislator and each of its tabs, both guided sign-up steps, hearings, testimony, conferences): once on the preview and once on my local copy with the latest code. **31 of 36 page loads came back clean.** What it flagged:

- **The homepage is 4 pixels too wide on a phone**, so it can be nudged sideways. Real, but it is already on main: a hidden "Copy" tooltip beside the feedback email address, from the redesign. I left a suggested task for fixing it on main.
- The budget page and the conference page: text "covered" by a link. I looked at both; these are rows where the whole row is the link, which is on purpose.

It found nothing wrong on the pages this branch adds or rebuilds.

### GitHub's checks on later pushes

The latest push passes every one of GitHub's checks: code quality, the Ask MAPLE chat service, the MCP server, and the Integration Tests (169 tests, all passing), which include the new co-sign tests.

Along the way:

- Every push from the third up to the co-sign merge passed, including the Integration Tests that failed in the first hour of Monday.
- **The co-sign merge failed the Integration Tests on GitHub, and I fixed it.** One new co-sign test left a stray draft behind for a test account, and an older test that checks that account's list of drafts then failed. Nothing was wrong with the feature. I changed the new test to use a different test account; the next run passed. Three pushes in between (the merge and two report updates) show a red X on GitHub for that reason.

### The preview itself

Everything above was looked at on my own copy of the site, which reads the same development data. At the end I also opened the preview link, to check that the real build works: the homepage with its six topics, the bill page (H.4746) with its trail and the Cosign link, and an issue page, at desktop and phone widths. I also opened Rep. Madaro's legislator page there: the top of the page at desktop width, and the Votes tab at phone width. All were right. The preview's host turned some of my automated visits away as a robot, so I did not get through every page at both widths there.

## 3. What I couldn't test or see

- A real legislator sign-up, the daily follower job and the digest emails. The preview's server only updates when code merges to main, so these are covered by automated tests only.
- Following while signed in. I have no MAPLE account to sign in with.
- **A claimed legislator page with real data.** No legislator account exists on MAPLE's development server, so I could not see a real claimed page. The claimed states (the Claimed marker, the legislator's statement and priorities, the unlocked Testimony tab, the edit form saving, the tools panel) are covered by automated tests, and I looked at the Priorities and tools pieces with invented data.
- **Co-signing, signed in.** Filing a co-sign, the count appearing, and editing a note are covered by tests only. There is also no way to withdraw a co-sign from the page except the existing "Report" request, the same as bill testimony today.
- **The email switch and the daily job, for real.** Nothing was deployed and no email was sent. That the server picks up the settings file when it is released is how the project's other settings already work; it was not exercised.
- **The switch-over to the new session with real bills.** There are no 2027-2028 bills anywhere yet.
- **The tour's follow step, signed in.** Offering sub-issues to follow is covered by tests; I could not press Follow.
- **"About This District" with real figures.** None are built yet (section 6).
- **The small fix branches** in a browser, one by one.
- **Saving priorities for real.** The save writes to the signed-in legislator's own profile; with no legislator account I could not try it against the database. The database rules already let an account change these fields on its own profile.

**Pages nobody looked at in a browser, by me or the helper sessions:**

- Anything behind a sign-in: the profile and its Following tab, the newsfeed, the testimony form, a legislator's own claimed page, the admin pages.
- The legislator sign-up after pressing Continue. I opened the form from "Claim this page" on a phone-width screen (it fits, and the legislator is already chosen) but did not submit it, since that would create an account.
- Ask MAPLE and the research brief.
- The hearings list and Browse Testimony at desktop width. I looked at both at phone width, and the audit script measured both widths with nothing flagged. They are unchanged from main except for the small fixes.
- Real phones and Safari. Phone widths were checked in Chrome only.

## 4. Legislator page: what I kept, improved and replaced

Written for sharing with the team. The page is still theirs: same files, same layout, same stored fields. Nobody's commits were rewritten.

### Kept as the team built it

| Part                                                                                              | Whose                   | Notes                                                         |
| ------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| Page layout, header card, stat tiles, sidebar, tab bar                                            | Merritt Baggett         | The base of the page.                                         |
| Links that open a tab directly (`#bills`, `#votes`)                                               | Eric Pastor (#2213)     | Unchanged. A link to a hidden or locked tab opens Priorities. |
| Finance tab                                                                                       | Janice Lichtman (#2195) | Unchanged. It already names its source and dates.             |
| District tab                                                                                      | the team                | Unchanged.                                                    |
| Bills by Topic, with its Sponsored / Cosponsored / All buttons                                    | LeniTarzwell (#2288)    | Unchanged, except the buttons now wrap on a phone.            |
| Testimony tab content                                                                             | the team                | Unchanged; it now opens only on a claimed page.               |
| "Others' testimony on their bills"                                                                | Merritt (#2234)         | Unchanged.                                                    |
| Biography, editable by the legislator                                                             | Merritt (#2181)         | Unchanged.                                                    |
| The stored fields: `inTheirOwnWords`, `priorityOne..ThreeIcon`, `priorityOne..ThreeText`, `about` | Merritt                 | Unchanged. Anything already saved still shows.                |

### Improved in place

| Part                                                | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Why                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Priorities tab** (Merritt, #2249; ticket #2127)   | Three to five priorities instead of exactly three (two more slots stored the same way). Each has a name the legislator chooses; without one the topic's name shows. One form with one Save, opened from an Edit button, instead of four forms that each reloaded the page. Empty states: "has not claimed this page yet" for visitors, "has not added priorities yet" on a claimed page, and "Add your priorities" with a button for the legislator. Storybook stories for each state. | The ticket asks for three to five, a name and text chosen by the legislator, and both empty states. Two things were bugs: the page showed the stored key ("fda") as the title, and the form saved its stand-in text "Add your own words" as if the legislator had typed it. Text saved that way is now treated as empty. |
| **Header** (Merritt)                                | A Claimed / Unclaimed marker; House Chair or Senate Chair of a committee; the room number; "Claim this page" for the legislator's office; a page title for the browser tab. "Terms Served ?" replaced by a Committees count.                                                                                                                                                                                                                                                           | The November decision to mark every page claimed or unclaimed. The "?" was a placeholder.                                                                                                                                                                                                                                |
| **Who counts as having claimed** (Merritt's lookup) | The lookup now requires the legislator role as well as a public profile naming the legislator, and lives in one tested file (`claim.ts`).                                                                                                                                                                                                                                                                                                                                              | Before, any public profile carrying the legislator's code would have been treated as the legislator.                                                                                                                                                                                                                     |
| **Recent Sponsored Bills** (LeniTarzwell)           | Each bill number links to its MAPLE page. The Status column, which the team had named but not filled, shows a six-step tracker and the latest action, quoted from the Legislature.                                                                                                                                                                                                                                                                                                     | The rebuild's stage tracker, on the team's table.                                                                                                                                                                                                                                                                        |
| **Committee Positions** (the team)                  | Role reads "House Chair", "Senate Chair" or "Member" (it was "Chair"/"Member", in English only). Full committee names. A "Next hearing" column linking to the hearing. Under it, upcoming and recent hearings of those committees, with links.                                                                                                                                                                                                                                         | The rebuild's committees and hearings, on the team's table.                                                                                                                                                                                                                                                              |
| **Both tables on a phone**                          | Rows stack instead of running off the side of the screen.                                                                                                                                                                                                                                                                                                                                                                                                                              | They overflowed at phone width.                                                                                                                                                                                                                                                                                          |
| **Upcoming Hearings sidebar** (Merritt, #2219)      | Each hearing links to its page. "No hearings scheduled" now shows when there are none (it never did, because of a check that was always true).                                                                                                                                                                                                                                                                                                                                         | Small fixes.                                                                                                                                                                                                                                                                                                             |
| **Tabs** (Eric, Merritt)                            | Testimony is locked until the page is claimed. Elections is hidden. A tab's content loads when it is first opened.                                                                                                                                                                                                                                                                                                                                                                     | The November decisions; and fewer database reads per visit.                                                                                                                                                                                                                                                              |
| A nested link in the Recent Bills footer            | Fixed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | It caused a browser warning on every visit.                                                                                                                                                                                                                                                                              |

### Replaced, because main had only a placeholder

| Part                                     | Now                                                                                                                                                                                                    | Why                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| **Votes tab** (showed "- Votes")         | The rebuild's votes section: floor roll calls with the full Yea/Nay tally and a link to the official roll call, a filter for "on bills they filed", and posted committee votes. No "contested" filter. | Main had nothing here.                              |
| **Elections tab** (showed "- Elections") | Hidden until it has content.                                                                                                                                                                           | As you asked. The file is still there for the team. |

### Added

- **Recent activity** under Priorities: up to six dated lines from the public record (floor votes, actions on their bills, hearings of their committees), each with a link.
- **"Where this information comes from"** at the foot of the page: the public record, MAPLE users and, on a claimed page, the legislator's office.
- **Tools for your office**, seen only by the legislator on their own claimed page.

### Added later, behind their own switches

- **Issues in place of topic tags** (`issuesEverywhere`): the Priorities form and the Bills by Topic block, as described in section 2. Leni's block and its buttons are the same component; with the switch on its rows are issues. Merritt's stored topic tags are untouched.
- **"About This District"** (`districtProfile`), at the foot of the team's District tab.

### From the rebuild, not carried over

- Its separate header, section menu and page shell: the team's are used.
- Its full bill list with ten-at-a-time paging: the team's five recent bills plus the link to bill search do this job.
- Its finance section: Janice's tab is kept.
- Its testimony section: the team's tab is kept.
- Its "Claim this page" email link: replaced by the real sign-up.
- Testimony counts, stance tallies, a "contested" vote filter and lobbying were never in the rebuild and are not here.

### For Merritt in particular

Ticket #2127 is still his. What I'd ask him to look at first: `TabComponents/PrioritiesTab.tsx` (his file, reworked), the small new file `priorities.ts` that reads and writes his stored fields, and the one new save function in `components/db/profile/profile.ts`. His seven single-field save functions are still there and still work; the form no longer calls them. I also fixed a one-word slip there (saving priority three's icon cleared the wrong "saving" marker).

## 5. Conflicts where I chose between two versions

| File                                                                              | The two versions                                                                                                                    | What I kept                                                                                                       |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `components/featureFlags.ts` (twice)                                              | Each branch added its own flags. The November branch also had conference pages switched off on the live site, which is out of date. | Every flag from every branch. For flags that already exist on main, main's settings, so conference pages stay on. |
| `firestore.indexes.json`                                                          | Main and the November branch each added database indexes in the same spot.                                                          | All of them from both sides (70 in total; none dropped).                                                          |
| `public/locales/en/legislators.json`                                              | Main and the November branch each added wording.                                                                                    | Both sides' wording.                                                                                              |
| `components/bill/rollCalls.test.ts`                                               | The same test file on two branches, one example surname apart.                                                                      | The invented surname (see section 1).                                                                             |
| `components/featureFlags.ts` (four more times)                                    | The guided sign-up, the district panel, the bill page work and co-signing each added switches.                                      | Every switch from every side.                                                                                     |
| The server settings files (`functions/.env.*`) and `functions/src/environment.ts` | Part 4 added the email switch and co-signing added its own, in the same spot.                                                       | Both switches.                                                                                                    |
| `components/getStarted/issues.ts`                                                 | The list of 29 issues exists on both `maple-3` and the guided sign-up branch.                                                       | `maple-3`'s, which is the later version of the same file (it shares its committee list with the server).          |
| `components/shared/FollowingQueries.tsx`                                          | The follow code, changed slightly on the guided sign-up branch and much more on `maple-3`.                                          | `maple-3`'s, which already includes the branch's change.                                                          |
| `components/LegislatorProfile/LegislatorProfilePage.tsx`                          | The district panel branch edited the old version of the page.                                                                       | `maple-3`'s page, plus the branch's three added lines.                                                            |

## 6. Waiting on you, and what still needs a person

Waiting on you (I did none of these):

- Opening a pull request, commenting on GitHub or messaging anyone.
- Deploying anything, or running scripts against MAPLE's development or live data.
- Adding the 2027-2028 session to the code (ticket #2363, assigned to Mephistic).
- **Building the district figures** for "About This District": `scripts/firebase-admin/buildDistrictProfiles.ts`, run against the development data first. Until then the panel shows nothing (see `docs/district-profiles.md`).
- **A fix for three tests on main** that fail in the first hour of every Monday (the weekly conference email tests). I left it as a suggested task rather than changing main's tests on this branch.
- **A fix for the homepage being 4 pixels too wide on a phone**, which is on main already. Also left as a suggested task.

Still needs a person:

- Someone at MAPLE approves the AI-drafted names: 29 issues and 189 sub-issues.
- Someone places the new bills that can't be sorted by title. In a test on 2023-2024's bills, 45% couldn't be.
- The live site is missing 98 hearings (50 with bills), so issue pages there would have gaps. Loading them waits on Nathan and Matt King.
- Nobody has tested following while signed in, or a real legislator sign-up.
- Merritt should review the legislator page before any pull request. His ticket #2127 is still assigned to him.
- A plan for splitting `maple-3` into small pull requests. My proposal, brought up to date on December 28 with rounds 2 and 3 (their items are in brackets, such as "R2 A5" for round 2's A5):

  | Order     | Pull request                       | What is in it                                                                                                                                                                                                                                                   | Who should look                                      |
  | --------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
  | **First** | **Newsfeed says who opposed what** | `fix-newsfeed-testimony-position`: one commit, on the team's current code (R3 A5). Wrong on the live site today.                                                                                                                                                | Any reviewer                                         |
  | Any time  | Five small fixes, one each         | `fix-testimony-links-overflow`, `fix-lobbying-bill-filters-mobile`, `ask-maple-answer-rules`, `ask-maple-interface-fixes`, `fix-legislator-links`. Each is already its own branch and needs nothing else.                                                       | Any reviewer                                         |
  | Any time  | Edit Profile and Following tab     | The page too wide on a tablet, and empty sections (R3 A6). The part about proposals waits for 4.                                                                                                                                                                | Dante Sanchez (#2415 is in the same area)            |
  | Any time  | Layout audit script                | `qa-layout-audit` plus the 3.0 page list. Changes no page.                                                                                                                                                                                                      | Any reviewer                                         |
  | Any time  | "About This District"              | `district-data-panel`, off behind `districtProfile`. Shows nothing until the figures are built.                                                                                                                                                                 | Whoever runs data scripts                            |
  | Any time  | District scraper                   | The fix for headings read as districts (R2 B2). It is already open as #2404.                                                                                                                                                                                    | Back-end maintainers                                 |
  | Any time  | Transcript search for Ask MAPLE    | R2 B1. It is already open as Nathan Sanders's #2433, so nothing new to open.                                                                                                                                                                                    | Nathan Sanders                                       |
  | Any time  | Legislature Wrapped                | R2 B4. It is already open as #2412. Its facts need checking first.                                                                                                                                                                                              | Someone who can check the laws                       |
  | Any time  | Fixes to pages that are live today | Session names, contrast, page not found, hearing tab titles, all behind `livePagePolish` (R2 A15, A17, A19).                                                                                                                                                    | Front-end reviewers                                  |
  | 1         | Legislator sign-up                 | `legislator-signup`, as merged in round 1.                                                                                                                                                                                                                      | The team; Andre Coullard's commits                   |
  | 2         | Where a bill stands                | The shared words and rules, with nothing on screen yet: status words (R2 A7), ballot petitions and the 2026 question files (R3 A1). Small, and most of the rest needs it.                                                                                       | Back-end and front-end                               |
  | 3         | New bill page and votes            | The November branch's bill page, roll calls and committee votes, with round 1's changes, "Where it stands" in place of the Bill Tracker (R2 A7), and counts, layout and sticky tabs (R3 A2, A4). Needs 2. Tell the team about the Bill Tracker first.           | Front-end reviewers                                  |
  | 4         | Issue pages: the website           | The pages, following and the newsfeed, behind `issuePages`, with plain hearing names and search (R2 A8, A9, A10), where a proposal is now (R3 A3), and petitions' own group (R3 A1). No emails, no daily job. Needs 2 and 3.                                    | Front-end reviewers                                  |
  | 5         | One legislator page                | Round 1's Part 2, with the phone fixes and the list at /legislators (R2 A5, A6, A12 to A14, A17). Needs 1 and 3.                                                                                                                                                | **Merritt first** (ticket #2127 is his)              |
  | 6         | **Emails and the daily job**       | The digest changes, the daily job, followers of a moved proposal (R2 C4) and what a committee did with a bill (R3 B4), behind `ISSUE_UPDATES`, off for the live site. Server code only. Round 2's `BILL_CHANGE_ALERTS` came and went, so leave its commits out. | Back-end maintainers; tell Nathan and Matt King      |
  | 7         | Opening on last session            | Round 1's Part 4, second commit. Needs 4. Worth merging before ticket #2363 adds the session.                                                                                                                                                                   | Mephistic (owns #2363)                               |
  | 8         | Issues everywhere                  | Homepage topics, priorities and bills by issue. Needs 4 and 5.                                                                                                                                                                                                  | Merritt and Leni (their tabs)                        |
  | 9         | Issue filter in bill search        | R3 C, behind `issueFilter` and `BILL_ISSUES`. Needs 4. Its first commit only moves the rules to the shared folder. The search index rebuilds when it merges.                                                                                                    | Back-end; Nathan Sanders (#2312 is nearby)           |
  | 10        | Signing in and coming back         | R2 A1, behind `signInResume`.                                                                                                                                                                                                                                   | Front-end reviewers                                  |
  | 11        | Guided sign-up                     | Ticket #2411's draft, plus the sub-issue offer and the fixes (R2 A2 to A4, R3 A6). Needs 4 and 10.                                                                                                                                                              | Whoever reviews #2411                                |
  | 12        | Co-signing bill testimony: server  | Behind `BILL_COSIGNS`: co-signs, their own counts, the version signed, and notices of an edit (R3 B1 to B3). Leave out round 2's withdrawal, which was removed.                                                                                                 | Back-end maintainers                                 |
  | 13        | Co-signing bill testimony: website | Behind `billCosigns`, with its tests. Needs 3 and 12.                                                                                                                                                                                                           | k-g-k (conference co-signs are theirs) and front-end |
  | 14        | Follow when you testify            | R3 B4's box, behind `followOnTestify`. Needs 4, 6 and 13.                                                                                                                                                                                                       | Front-end reviewers                                  |
  | 15        | Form letters shown once            | R2 C6, behind `formLetterGroups`. Needs 3.                                                                                                                                                                                                                      | Front-end reviewers                                  |
  | 16        | Committee pages                    | R3 D, behind `committeePages`. Needs 3, 4 and 5.                                                                                                                                                                                                                | Clara Nice and k-g-k for the menu                    |
  | 17        | Community Health needs             | R2 B3, behind `issueNeeds`. Needs 4. Its counts need checking first.                                                                                                                                                                                            | Someone who knows the assessments                    |

  Where a later round changed something an earlier one added, take the file as it is now on `maple-3`, not the old commits. Pull requests 4 and 6 come out of the same branch, so splitting them means sorting that branch's files into "website" and "server". The server files are all under `functions/`, which makes that a clean cut.

## 7. What I skipped or backed out

Nothing has been backed out. Left out on purpose, as you listed: `feedback-inbox`, `legislature-wrapped`, `law-summary-page-mockups`, `econdev-money-bill`, the other guided sign-up branches and `backfill-missing-hearings`.
