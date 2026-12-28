# MAPLE 3.0 branch: morning report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

**Where things stand:** Parts 1, 2 and 3 are done and pushed, and so is most of Part 5. Part 4 (the server-side switch and the new-session opening) and co-signing on bill testimony are still being built; this report is updated as each piece lands, so anything not listed under "What works" is not built yet.

_Last updated: after Part 3 (the bill page) and the first five pieces of Part 5._

## How to read the preview

The preview uses MAPLE's development settings, so everything unreleased is switched on there. Nothing in this branch is switched on for the live site. To switch one feature off or on for a single visit, add it to the address, for example `?billPageV2=disabled`.

Good places to start:

| Page                                              | Address on the preview        |
| ------------------------------------------------- | ----------------------------- |
| Homepage (its six topics now open the issues)     | `/`                           |
| Issues (first in the menu)                        | `/issues`                     |
| An issue                                          | `/issues/194/housing`         |
| A bill (new bill page; open it on your phone too) | `/bills/194/H4746`            |
| A legislator                                      | `/legislators/194/ACM1`       |
| The same legislator's bills, by issue             | `/legislators/194/ACM1#bills` |
| The guided sign-up, issue first                   | `/get-started`                |
| Legislator sign-up (Legislator card)              | the Sign Up button, top right |

### The switches on this branch

Every piece is behind a switch that is **off on the live site**. To drop a piece, turn its switch off in `components/featureFlags.ts` (one word per environment). The ones marked "new" were added on this branch.

| Switch                          | What it turns on                                                      | Development and preview | Live site |
| ------------------------------- | --------------------------------------------------------------------- | ----------------------- | --------- |
| `issuePages`                    | Issue pages and following                                             | on                      | off       |
| `issuesEverywhere` (new)        | Homepage topics open issues; legislator priorities and bills by issue | on                      | off       |
| `billPageV2`                    | The new bill page                                                     | on                      | off       |
| `billPageJumpLinks` (new)       | On phones, the new bill page as one long page with jump links         | on                      | off       |
| `billVotes`                     | How each legislator voted, on the bill page                           | on (was off)            | off       |
| `legislators`                   | Legislator pages                                                      | on                      | off       |
| `districtProfile` (new)         | "About This District" on a legislator's District tab                  | on                      | off       |
| `guidedSignUp` (new)            | The guided sign-up at `/get-started`                                  | on                      | off       |
| `legislatorAddressLookup` (new) | Find your legislators by typing your address                          | on                      | off       |
| `legislatorBrief`               | Research brief                                                        | on                      | off       |

## 1. Questions I would have asked you

Most important first. Each row is something I decided without you. The last column says how to undo it.

| Question                                                                                                                                                                    | What I did                                                                                                                                                                   | Why                                                                                                                                                                                     | How to change it                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Should the Priorities form refuse to save fewer than three priorities?                                                                                                      | No. It asks for three to five and saves what it is given.                                                                                                                    | An office can publish its first priority and add the rest later. Refusing felt heavy-handed for a brand-new page.                                                                       | One word: `ENFORCE_MIN_PRIORITIES` in `components/LegislatorProfile/priorities.ts`.                        |
| What should a visitor see first on a page nobody has claimed? Nearly every page will be unclaimed at launch.                                                                | The Priorities tab stays first, as the team built it. It says the page isn't claimed, then shows "Recent activity" from the public record underneath.                        | Keeps the team's tab order, and the page still opens on real content.                                                                                                                   | To drop Recent activity: one line in `LegislatorTabs.tsx`.                                                 |
| The Votes tab has a short "How to read Massachusetts votes" box from the rebuild. Does that count as editorializing?                                                        | Kept it.                                                                                                                                                                     | It describes the process (few bills get a roll call; many roll calls are lopsided), not any legislator.                                                                                 | Delete the `<HowToRead />` line in `TabComponents/VotesTab.tsx`.                                           |
| The team's sidebar shows "Others' testimony on their bills" on every page. You decided the Testimony tab stays grayed out until a page is claimed. Does the sidebar go too? | Kept the sidebar on every page.                                                                                                                                              | It lists testimony residents wrote about the bills; it shows no counts or stances, and it isn't the legislator's own testimony. Removing it would make the team's page do less.         | One line in `LegislatorSidebar.tsx`.                                                                       |
| How long can a priority be?                                                                                                                                                 | Name up to 60 characters, text up to 250, the "in their own words" statement up to 1,000.                                                                                    | The team's wording already said 250 for the text. The other two are my guess at what keeps the page readable.                                                                           | Three numbers at the top of `priorities.ts`.                                                               |
| The team's header had a "Terms Served" tile that showed "?".                                                                                                                | Replaced it with a count of committees. Funds Raised shows only when there is a figure.                                                                                      | MAPLE has no reliable source for terms served, and the rule is never to ship placeholder figures.                                                                                       | In `LegislatorProfilePage.tsx`.                                                                            |
| Someone signed in with an ordinary account opens an unclaimed page. What does "Claim this page" say?                                                                        | It tells them to sign out and sign up with a State House email address.                                                                                                      | Decision 17: a claim starts from a State House address. An existing account can't be turned into a legislator's.                                                                        | Wording: `claim.signedIn` in `public/locales/en/legislators.json`.                                         |
| Where do legislators find Ask MAPLE and the research brief?                                                                                                                 | A "Tools for your office" panel on their own claimed page, plus "Your Legislator Page" in their account menu.                                                                | You asked for a clear way in from the claimed page or the account menu. Who else can use either tool is unchanged (decision 20 is still open).                                          | Its own commit: "a way in to Ask MAPLE and the research brief".                                            |
| The prompt names a branch `guided-signup-issue-first`. It isn't on your fork. Which branch is the issue-first tour?                                                         | Used `guided-signup-everyday`.                                                                                                                                               | Ticket #2411 is a draft pull request, and its code comes from `guided-signup-everyday`. Its description calls it "the issue-first version". It also carries the address lookup (#2391). | Turn off `guidedSignUp` and `legislatorAddressLookup`, or revert the merge "Merge guided-signup-everyday". |
| Decision 5: on a phone, is the new bill page tabs or one long page?                                                                                                         | One long page with jump links below tablet width; tabs on wider screens.                                                                                                     | The Doc's suggestion.                                                                                                                                                                   | Switch `billPageJumpLinks`. Add `?billPageJumpLinks=disabled` to a bill's address to see tabs on a phone.  |
| Should the new bill page open with the AI summary?                                                                                                                          | Yes, first on the Overview, on every screen size.                                                                                                                            | The current page opens with it; the new page had it only on the last tab, so the page would have done less.                                                                             | Revert "New bill page: open with the summary".                                                             |
| On the long phone page, should a long bill history be folded?                                                                                                               | Yes: the latest ten actions, with "Show all".                                                                                                                                | The budget bill's phone page was about a quarter shorter.                                                                                                                               | Revert "a long bill history opens at its latest actions".                                                  |
| Turn on "how each legislator voted" (`billVotes`) in development?                                                                                                           | Yes, development only.                                                                                                                                                       | It works against the development data: the names under Yea matched the tallies on the two bills checked.                                                                                | Switch `billVotes`.                                                                                        |
| Decision 8: what does "by issue" mean for a legislator's bills?                                                                                                             | A bill is under an issue once one of that issue's committee hearings has heard it, the same rule the issue pages use. Bills not yet heard are counted in a line at the foot. | One rule across the site. The other choice, the committee a bill sits in today, would move bills out of Housing the day they reach Ways and Means.                                      | Switch `issuesEverywhere`. The rule is in `components/LegislatorProfile/data/billsByIssue.ts`.             |
| When a legislator files a priority under an issue, what happens to the old topic tag?                                                                                       | It stays stored as it was. The issue is stored in a new field beside it and is shown in its place.                                                                           | You asked to keep the old tags' stored fields. Turning the switch off shows the page as before.                                                                                         | Switch `issuesEverywhere`.                                                                                 |
| Which sub-issues does the tour offer to follow?                                                                                                                             | The part of the issue the person picked first, then the parts with the most bills, five at most, plus a link to the whole issue.                                             | An issue can have a dozen parts; a short list keeps the step quick. Only parts whose name says what they are about are offered ("Late Files" is not).                                   | The number is `SUB_ISSUES_OFFERED` in `components/getStarted/FollowSubIssues.tsx`.                         |
| Does "About This District" need its own switch, since it shows nothing until its data is built?                                                                             | Gave it one, `districtProfile`.                                                                                                                                              | So it can be dropped with one change, like the rest.                                                                                                                                    | Switch `districtProfile`.                                                                                  |
| In the one-word conflict in `rollCalls.test.ts`, which example surname should stay?                                                                                         | Kept "Rowe" (from the issue pages branch).                                                                                                                                   | The other side used the surname of a real senator. The project's rule is that test examples use invented names.                                                                         | One word in `components/bill/rollCalls.test.ts`.                                                           |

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

### Part 3: the new bill page

Built by a second session working alongside me, in six commits, then merged. On the new bill page (`billPageV2`):

- The trail to the bill's issue and proposal (where issue pages are on), and the research brief link (behind `legislatorBrief`).
- The Overview opens with the summary and topic tags. Lobbying carries its BETA tag again.
- The redesign's look (#2287): breadcrumb (Home > Bills > number), topic tags, tab spacing.
- On phones, one long page with jump links (decision 5), behind `billPageJumpLinks`.
- How each legislator voted is on in development.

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

**Left as it is, and worth knowing:**

- Between small-laptop and desktop widths (about 992 to 1199 pixels) the six tabs don't fit on one line and the strip scrolls sideways.
- On phones the lobbying table's "Most recent position" heading is cut off.
- A few committee-vote names show as member codes (for example AMF1) because those members aren't in the session's member list.

### Part 5, piece 1: issues everywhere (decision 8)

Behind the new switch `issuesEverywhere`, and only where issue pages are on:

- **Homepage:** each of the six topics opens its issues on the Issues page. It used to open a bill search by topic tag.
- **Legislator priorities:** the form's topic picker lists the 29 issues, grouped under the six topics. A priority filed under an issue is named for it and links to the issue's page.
- **Legislator Bills tab:** "Bills by Topic" becomes "Bills by Issue". Each issue with a bill of theirs links to its page, with up to four of the hearings that heard them. The Sponsored / Cosponsored / All buttons work as before.

The old topic tags stay stored everywhere. With the switch off, every page reads and looks as it did.

**Tested:** the five checks (955 website tests at that point, all passing). Seventeen new tests: the grouping rule, the Bills tab by issue (links, buttons, a failed read), priorities filed under an issue (stored beside the tag, named, linked, picker lists 29 issues under 6 topics), the homepage link. In a browser: Rep. Madaro's Bills tab by issue at desktop and phone widths against development data, and the priorities view and form with invented data.

### Part 5, piece 2: the guided sign-up, issue first (ticket #2411)

Merged `guided-signup-everyday` (23 commits): the tour at `/get-started` behind `guidedSignUp`, and the address lookup (#2391) behind `legislatorAddressLookup`. Then one commit of mine: on the tour's follow step, **the parts of the chosen issue are offered to follow**, each with the site's own follow button.

**Tested:** the five checks (1,182 website tests at that point, all passing, including the branch's own 1,800-line tour test). Seven new tests for the sub-issue offer. In a browser at desktop and phone widths against development data: the welcome, the topic step and the issue step. The follow step needs a signed-in account, so I saw only its "create an account" message.

### Part 5, piece 4: "About This District"

Merged `district-data-panel`: Census figures for a legislator's district beside the statewide ones, its cities and towns, and how the figures are made. Behind the new switch `districtProfile`. **It shows nothing yet**, because the district figures haven't been built for the development or live data; building them is a script for a person to run (section 6).

**Tested:** the five checks (1,201 website tests and 347 Cloud Functions tests, all passing; the branch brings 44 tests of its own). I looked at the panel at desktop and phone widths with the branch's sample district.

### Part 5, piece 5: small fixes

Merged as they were, each its own merge: `fix-testimony-links-overflow`, `fix-lobbying-bill-filters-mobile`, `ask-maple-answer-rules`, `ask-maple-interface-fixes` and `fix-legislator-links`. For the last one, legislator links go to MAPLE's own legislator page where the `legislators` switch is on, and to the Legislature's site where it is off; the branch already did exactly that, so nothing needed changing.

**Tested:** the five checks on the five merges together (942 website tests at that point, all passing). GitHub's checks passed, including the Ask MAPLE chat service's own tests. I did not look at these in a browser one by one.

### Part 5, piece 6: the layout audit script

Merged `qa-layout-audit`. I added a list of the 3.0 pages (`scripts/qa/routes-maple-3.json`) and an option to name the browser to use. _(Its findings on the preview go here once the run finishes.)_

### GitHub's checks on later pushes

Every push after the first two has passed all of GitHub's checks that have finished, including the Integration Tests that failed in the first hour of Monday.

## 3. What I couldn't test or see

- A real legislator sign-up, the daily follower job and the digest emails. The preview's server only updates when code merges to main, so these are covered by automated tests only.
- Following while signed in. I have no MAPLE account to sign in with.
- **A claimed legislator page with real data.** No legislator account exists on MAPLE's development server, so I could not see a real claimed page. The claimed states (the Claimed marker, the legislator's statement and priorities, the unlocked Testimony tab, the edit form saving, the tools panel) are covered by automated tests, and I looked at the Priorities and tools pieces with invented data.
- **Floor roll calls on the legislator's Votes tab.** The development data does have roll calls (the bill page shows them). The legislator page reads them a different way, across every roll call at once, and that needs a database index that is defined in the code but not yet set up on the development server. Until it is, the tab says "Roll call records for this legislator aren't available yet". The index is set up automatically when this code merges to main. The list and tallies are covered by tests only.
- **The tour's follow step, signed in.** Offering sub-issues to follow is covered by tests; I could not press Follow.
- **"About This District" with real figures.** None are built yet (section 6).
- **The small fix branches** in a browser, one by one.
- **Saving priorities for real.** The save writes to the signed-in legislator's own profile; with no legislator account I could not try it against the database. The database rules already let an account change these fields on its own profile.

_(This list grows as I go.)_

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

| File                                                     | The two versions                                                                                                                    | What I kept                                                                                                       |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `components/featureFlags.ts` (twice)                     | Each branch added its own flags. The November branch also had conference pages switched off on the live site, which is out of date. | Every flag from every branch. For flags that already exist on main, main's settings, so conference pages stay on. |
| `firestore.indexes.json`                                 | Main and the November branch each added database indexes in the same spot.                                                          | All of them from both sides (70 in total; none dropped).                                                          |
| `public/locales/en/legislators.json`                     | Main and the November branch each added wording.                                                                                    | Both sides' wording.                                                                                              |
| `components/bill/rollCalls.test.ts`                      | The same test file on two branches, one example surname apart.                                                                      | The invented surname (see section 1).                                                                             |
| `components/featureFlags.ts` (three more times)          | The guided sign-up, the district panel and the bill page work each added switches.                                                  | Every switch from every side.                                                                                     |
| `components/getStarted/issues.ts`                        | The list of 29 issues exists on both `maple-3` and the guided sign-up branch.                                                       | `maple-3`'s, which is the later version of the same file (it shares its committee list with the server).          |
| `components/shared/FollowingQueries.tsx`                 | The follow code, changed slightly on the guided sign-up branch and much more on `maple-3`.                                          | `maple-3`'s, which already includes the branch's change.                                                          |
| `components/LegislatorProfile/LegislatorProfilePage.tsx` | The district panel branch edited the old version of the page.                                                                       | `maple-3`'s page, plus the branch's three added lines.                                                            |

## 6. Waiting on you, and what still needs a person

Waiting on you (I did none of these):

- Opening a pull request, commenting on GitHub or messaging anyone.
- Deploying anything, or running scripts against MAPLE's development or live data.
- Adding the 2027-2028 session to the code (ticket #2363, assigned to Mephistic).
- **Building the district figures** for "About This District": `scripts/firebase-admin/buildDistrictProfiles.ts`, run against the development data first. Until then the panel shows nothing (see `docs/district-profiles.md`).
- **A fix for three tests on main** that fail in the first hour of every Monday (the weekly conference email tests). I left it as a suggested task rather than changing main's tests on this branch.

Still needs a person:

- Someone at MAPLE approves the AI-drafted names: 29 issues and 189 sub-issues.
- Someone places the new bills that can't be sorted by title. In a test on 2023-2024's bills, 45% couldn't be.
- The live site is missing 98 hearings (50 with bills), so issue pages there would have gaps. Loading them waits on Nathan and Matt King.
- Nobody has tested following while signed in, or a real legislator sign-up.
- Merritt should review the legislator page before any pull request. His ticket #2127 is still assigned to him.
- A plan for splitting `maple-3` into small pull requests. _(My proposal will be written here once the pieces exist.)_

## 7. What I skipped or backed out

Nothing has been backed out. Left out on purpose, as you listed: `feedback-inbox`, `legislature-wrapped`, `law-summary-page-mockups`, `econdev-money-bill`, the other guided sign-up branches and `backfill-missing-hearings`.
