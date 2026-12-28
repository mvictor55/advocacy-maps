# MAPLE 3.0 branch: round 4 report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

Rounds 1 to 3 are in `docs/maple-3-morning-report.md`, `docs/maple-3-round-2-report.md` and `docs/maple-3-round-3-report.md`. This one covers round 4, done on December 28, 2026.

_All four parts are built and on the branch. The other 28 issues have not been sorted._

**Two follow-ups came after the first report,** also on December 28. [Part 1](#follow-up-part-1-sorted-by-subject-not-committee) sorts bills by subject, whichever committee heard them. [Part 2](#follow-up-part-2-tested-while-signed-in) tests what needs a person signed in. Sections 1 to 4 describe the round before that, so their counts of Housing are the old ones. Section 5 is redone.

## Follow-up, part 1: sorted by subject, not committee

**Moved into Housing: 80 proposals. Moved out: 2.** Housing went from 190 proposals to 268, under 361 bill numbers.

- **Into Housing.** Of the 156 marked as sorted under another issue, 79 are mainly about homes and moved in. One more came with them: S.1930, the Senate twin of H.3166.
- **Off the Housing page.** The other 77 are mainly about something else, and stay under the issue they had.
- **Out of Housing.** Assisted living (S.2701) is now under Older adults. Rural business growth (S.1009, S.2763) is now under Economy and business. The Housing page still lists both, marked with where they went.
- **One home each.** The Taxes page still lists the 37 its committee heard, marked "Sorted under Housing".

| Part of Housing                               | Before  | Now     | Bill numbers now |
| --------------------------------------------- | ------- | ------- | ---------------- |
| Rent, landlords and tenants                   | 30      | 37      | 64               |
| Rental assistance and preventing homelessness | 22      | 29      | 42               |
| Emergency shelter                             | 21      | 21      | 23               |
| Public housing                                | 20      | 20      | 22               |
| Condos and manufactured homes                 | 13      | 15      | 20               |
| Zoning and building more homes                | 38      | 70      | 86               |
| Affordable housing and homeownership          | 43      | 75      | 103              |
| Other housing bills                           | 3       | 1       | 1                |
| **All**                                       | **190** | **268** | **361**          |

**The second sort:** 49 of 50 matched. As before, a separate AI helper sorted a random 50 without seeing the first answers. The one that differed was a form that lists what is wrong with a property (H.1283). It is for any property, so it stays under Insurance, and there is now a rule for it.

**Two parts have grown too large.** Together they hold more than half of Housing. Nothing is split; these are suggestions:

1. **Zoning (70): make the MBTA Communities law its own part.** That would be 27 proposals, leaving 43. This law is what most of the new ones are about, and people follow it by name. I would do this one now.
2. **Affordable housing (75): make "Buying and owning a home" its own part.** That would be 21 proposals, on first-time buyers, mortgages and repairs, leaving 54 mostly about paying for affordable homes. I would wait on this one until the bills below are read, since about ten are on foreclosures and would join it.

### About 98 more housing proposals have not been read

Your 156 came from five hearings that shared a page with Housing. Checking the titles of every other bill that has been heard turned up about 98 more proposals (117 bills) that sound like housing. They are under other issues today and are in none of the counts above.

| Where they are now    | Proposals | About                                                             |
| --------------------- | --------- | ----------------------------------------------------------------- |
| Courts                | 32        | Evictions, foreclosures, the housing court, tenants' rights       |
| Taxes                 | 18        | Fees on property sales, mostly to pay for affordable homes        |
| Insurance and banking | 7         | Mortgages and foreclosures                                        |
| Thirteen other issues | 41        | Homelessness, starter homes, lead paint, window guards and others |

They are listed at the end of `docs/housing-bills.md`. Until they are read, someone who follows "Rent, landlords and tenants" won't hear about a bill on evictions that the courts committee heard. The Housing page says that some may still be under another issue.

### Also changed

- `docs/housing-sub-issues.md` now says AI proposed the seven subjects and one person at MAPLE approved them. Its part on other committees' bills is rewritten.
- `docs/housing-bills.md` has all 268, says which committee heard each, and lists what belongs to another issue and why.
- Your answer on the ten bills is recorded: all ten stay as they were.
- The Taxes list no longer has a part called "Housing taxes and credits", since those bills are in Housing now.
- On a legislator's page, "1 bills" now reads "1 bill".

**How it was checked:** on my own copy of the site with the development data, since the preview turns my browser away. I looked at the Housing page, the Zoning and Rent parts, the Taxes hearing, a moved proposal, a comparison of two texts, a bill's page, a legislator and the tour, at desktop and phone widths, and clicked between them. I tried 148 old and new addresses, and all of them led somewhere sensible.

## Follow-up, part 2: tested while signed in

**It works, and everything on your list was tested.** Following, testifying, co-signing, editing, "Ask to remove", the notices and the search filter all do what they should. I found five faults on the way, none of them in the notices or the filter, and fixed all five.

**How it was run:** MAPLE's own test setup, inside my session, signed in as its made-up test people. It was sealed off from the internet, so it couldn't reach the development or live database. I loaded 861 real bills and 359 real hearings of this session into it, so the Housing pages were the real ones.

| What was tested                            | Result                                                                                                                                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Follow and unfollow a part, proposal, bill | Works, and shows on the Following tab. Unfollowing a part keeps a bill you also follow through its proposal.                                                                                                                |
| Publish with the follow box ticked         | Works. The author then follows the bill and its proposal.                                                                                                                                                                   |
| Co-sign                                    | Works, with or without a note. Someone whose email isn't verified is told so and stopped.                                                                                                                                   |
| Edit the note                              | Works. It asks why you are changing the note, and earlier versions stay public.                                                                                                                                             |
| "Ask to remove"                            | Works from the bill, the co-sign's page and the profile. The moderator sees the request. When they approve it, the co-sign goes, the counts drop, and the person can co-sign again.                                         |
| Author edits, same side                    | The author is warned first. Co-signs still count and are marked as edited since.                                                                                                                                            |
| Author changes sides                       | The author is warned first. The count starts again at zero, and the earlier co-signs stay with the version people signed. They can sign the new one.                                                                        |
| The search filter                          | Works by topic, issue and part, on desktop and phone, and holds after a reload or the back button. Rent found its 64 bills, plus the made-up redraft. It is still switched off everywhere until the job that fills it runs. |

**Who was told what.** Each person got one notice for each event, and nobody was told of their own action. Running the daily job twice sent nothing twice.

| When this happened                   | These people were told                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Testimony or a co-sign was published | Followers of the bill, its proposal or its part                                                        |
| The author edited, same side         | People whose co-signs still count                                                                      |
| The author changed sides             | Everyone who had co-signed                                                                             |
| A committee acted on a bill          | Followers of the bill, its proposal or its part, in plain words with the Legislature's line under them |
| A bill moved to a new number         | The same people. Those following the proposal or part now follow the new number too, and were told so. |

**One gap to know about:** an author hears that someone co-signed only if they follow the bill. The follow box is ticked for them when they publish, so most will. Someone who unticks it won't hear. I left this as it is.

The newsfeed cards and the daily email said the same things. I made up the committee action and the new number to test this.

### Found and fixed

1. **"Co-sign" was offered to people who had already co-signed.** This was on the testimony's own page; the bill page was right. It now says "You co-signed this", or offers the new version if the author has edited it. People who wrote their own testimony on the bill are no longer offered it either.
2. **The menu beside testimony led co-signers to a dead end.** It said "Add Testimony" or "Edit Testimony", and both opened a page saying they couldn't. It now says "Your co-sign on S.1447" and opens that.
3. **Published testimony was listed twice on your profile,** the second time under "Draft Testimonies". Only real drafts are there now, including published testimony with changes you haven't published. This fault is older than this branch.
4. **The testimony form didn't fit a phone.** The page slid sideways, and the names of the three steps ran into each other. Also older.
5. **Two sentences ran together** where a co-sign says its author changed sides.

### Not tested

- **Real email.** The emails were written and read, but not sent.
- **The preview with a real account.** The check in section 4 covers that if you want it. It is no longer needed to know that following works.
- **Conference pages.** They weren't on the list, and nothing on them changed.

## 1. What changed

| Item | Status | In one line                                                                                                                                                                                                                       |
| ---- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1   | Done   | Pages opened by a click no longer show raw labels in place of words.                                                                                                                                                              |
| A1   | Done   | Each issue goes by its hearings or by subjects. Housing goes by subjects now; the other 28 go by hearings until the 2027–2028 session. Moving one over means adding its parts and its sorted bills.                               |
| A2   | Done   | Housing's seven parts, with their descriptions, are in one file. Public housing has the new number 1000001. The state counts its hearings upward and is at about 5,800, a few hundred a year, so it can't reach that.             |
| A3   | Done   | "Other housing bills" comes last, is hidden when empty, and can't be followed: no button, no place in the tour, and the server drops any attempt. "Not sorted yet" is separate, and empty for Housing.                            |
| A4   | Done   | Every older Housing address leads to a page. What the old hearing pages offered is still there (section 4).                                                                                                                       |
| B1   | Done   | 190 proposals under 267 bill numbers: all 223 bills the committee heard, the numbers they moved to, and the two ballot questions. The page's counts add to 224 because S.956 was heard twice. The committee has no unheard bills. |
| B2   | Done   | Each proposal was read and put in one place.                                                                                                                                                                                      |
| B3   | Done   | 48 of 50 matched on a second sort.                                                                                                                                                                                                |
| B4   | Done   | `docs/housing-sub-issues.md` for an outside reviewer, and `docs/housing-bills.md` with every proposal. The first runs a little over two pages.                                                                                    |
| B5   | Done   | One line a bill, in a file for each issue and session. Tests fail if a bill is in two places, in none or in a part that doesn't exist, or if a proposal is split.                                                                 |
| C1   | Done   | The Housing page lists the seven and "Other", in your order, with how many proposals each has.                                                                                                                                    |
| C2   | Done   | A part's page has its description, proposals, testimony, and "Hearings on these proposals", the next one first.                                                                                                                   |
| C3   | Done   | The same seven show in the tour, the search filter, the Following tab, legislator pages, and the line at the top of bill and proposal pages. The committee page links to the Housing page. The tour offers all seven.             |
| C4   | Done   | Readers no longer see "sub-issue" or "thread" anywhere, emails included.                                                                                                                                                          |
| C5   | Done   | Housing's pages say the sorting is a draft and give info@mapletestimony.org, the address in the pilot banner.                                                                                                                     |
| C6   | Done   | Each of the seven can be followed. Anyone who follows a Housing hearing keeps its bills, and the link on their Following tab opens MAPLE's page for that hearing.                                                                 |
| D1   | Done   | A new Housing bill is placed by last session's sorted bills. The other issues work as before.                                                                                                                                     |
| D2   | Done   | The new grouping placed 104 of 166 bills, against 97 with the old (section 2).                                                                                                                                                    |
| D3   | Done   | Bills nobody has sorted show on the issue page under "Not sorted yet", with how many. They stay in the full list too.                                                                                                             |
| D4   | Done   | An empty part says "No bills yet. Follow this to hear when there are."                                                                                                                                                            |
| D5   | Done   | A read-only script lists an issue's unsorted bills, with a suggestion where it has one.                                                                                                                                           |

Also done:

- The team merged your newsfeed fix, [codeforboston/maple#2440](https://github.com/codeforboston/maple/pull/2440), so the branch now has their latest code.
- Testing the new script turned up a fault: scripts could not find the list of sorted bills. That would have stopped the script that turns on round 3's search filter. It is fixed.

## 2. The numbers

| Part of Housing                               | Proposals | Bill numbers |
| --------------------------------------------- | --------- | ------------ |
| Rent, landlords and tenants                   | 30        | 55           |
| Rental assistance and preventing homelessness | 22        | 35           |
| Emergency shelter                             | 21        | 23           |
| Public housing                                | 20        | 22           |
| Condos and manufactured homes                 | 13        | 18           |
| Zoning and building more homes                | 38        | 50           |
| Affordable housing and homeownership          | 43        | 60           |
| Other housing bills                           | 3         | 4            |
| Not sorted yet                                | 0         | 0            |
| **All**                                       | **190**   | **267**      |

- **"Other"** holds 3 of 190, on three different subjects. The seven do not need changing on that account.
- **Not sure of:** 35 of 190. They are at the top of `docs/housing-bills.md` with the other place each could go.
- **The second sort (B3):** 48 of 50 matched. A separate AI helper did it, with the names and rules but not the first answers, so it checks whether the rules are clear, not whether a person would agree. The two that differed were a study of all housing policy (H.1479) and a bill on assisted living (S.2701). Both stayed where they were, and the rules now cover them.
- **Next session's method, tried on 2023–2024 (D2):**
  - 166 bills went to the housing committee. The old grouping placed 97 (58%), the new one 104 (63%).
  - The larger change is where they go. Of the 97 that both placed, 44 moved. Bed bugs, for one, went from "Emergency shelter" to "Rent, landlords and tenants".
  - I read 40 of the 104. All 40 were in the right part by the written rules. The reader and the sorter were the same AI, so take that as a check on the method and not as an outside opinion.
  - The other 62 (37%) matched no title, and would show as "Not sorted yet" for a person to sort.
  - The new script had a suggestion for 8 of those 62. All 8 look right from their titles. It stays quiet far more often than it guesses.

## 3. What you answered, and what you may want to change

**Three questions from the check-in, covering ten bills.** You answered: keep all ten as built.

1. **Homes sold at a reduced price under Chapter 40B** (H.1537, H.1563, S.1024). These are about resale prices and how long a home stays affordable. They are under Affordable housing. The alternative is Zoning, with the other 40B bills.
2. **Help for homeowners and people who are homeless** (H.1571 home repairs; H.1495 and S.1014 utility bills; H.1498 fines for sleeping outside). Repairs are under Affordable housing, the rest under Rental assistance. Your descriptions named neither repairs nor utility bills, so I added a few words to both. The alternative is "Other".
3. **Changes to the MBTA Communities law made for one group** (H.1472 and H.1512 for housing authorities, H.1514 for mobile home parks). All are under Zoning. The alternative is to put each with the group it is for.

**Choices I made, the most visible first:**

4. **An old link to a hearing can open something else.** Six of the seven parts kept a hearing's number, as you asked. So a shared link to the November 19 hearing now opens "Rent, landlords and tenants", which lists that hearing further down.
5. **I put your descriptions in plainer words**, since readers see them. "Right to counsel" is "the right to a lawyer", and "siting, funding" is "where shelters go, and what they cost".
6. **People who follow a Housing hearing are not moved to a part**, because its bills went to several. They keep the bills they had.
7. **MAPLE's own page for a Housing hearing** says "Issue: Housing" where it said "Part of the issue: Housing".
8. **The bill on pets in rentals (S.1022) was later joined to bills on animal cruelty.** The whole proposal is under Rent, since it can't be split.

## 4. What was looked at, and what could not be

The preview's bot check turns my browser away. I looked at everything on my own copy of the site, with the development data.

| Page                                                                            | Looked at                                                  |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| The Housing page and its menu, Rent, Other                                      | Desktop (1280) and phone (375)                             |
| Housing's other six parts                                                       | Desktop, by clicking to each from the menu; one on a phone |
| "Not sorted yet" with bills in it, by taking eight off the list on my copy only | Desktop, and its fit on a phone                            |
| A Housing proposal, the page comparing two texts, a bill's page                 | Desktop and phone                                          |
| The tour with Housing chosen, through to its list of bills                      | Desktop and phone                                          |
| The issue list, a legislator, the housing committee, a hearing's page           | Desktop and phone                                          |
| Transportation, which still goes by hearings                                    | Desktop and phone                                          |
| Housing in the next session, and an empty part                                  | Desktop and phone for the issue, phone for the part        |

- **By clicking:** 28 trips from one kind of page to another showed no raw labels.
- **Old links:** all 19 hearing addresses under Housing, and 44 proposal addresses under them, led to a working page. Each proposal went to the part it is sorted in.
- **What the old hearing pages offered:**

| It offered                               | Now                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| Committee, date and list of bills        | MAPLE's page for the hearing, linked from "Hearings on these proposals" |
| The video, and a search of what was said | The same page, and "At the hearing" on each proposal's page             |
| Proposals to search and filter           | The part's page, and the Housing page                                   |
| Testimony                                | The part's page, and each proposal's page                               |
| Follow this hearing                      | "Follow this" on the part's page                                        |

**Covered by tests only**, because the development server updates when code reaches the team's main branch: emails, newsfeed notices, the two daily jobs and the search filter. The list script ran on a local copy of the database, not on MAPLE's.

**Could not be tested then:** anything that needs a person signed in. That has since been done on a test copy: see [Follow-up, part 2](#follow-up-part-2-tested-while-signed-in).

### Signed-in check

1. Sign in on the preview and open `/issues/194/housing/5474`. Press **Follow this**. It should change to **Following**.
2. Open your profile's **Following** tab. Under **Parts of Issues I Follow** you should see "Rent, landlords and tenants". Press it; it should open the same page.
3. If this account followed a Housing hearing before, it should still be listed under **Hearings I Follow**. Press it; MAPLE's page for that hearing should open.
4. Open `/issues/194/housing/other`. There should be no follow button. Open "Short term rental inspections"; **Follow this proposal** should be there and work.
5. Press **Following** on the first page to stop following. It should leave your Following tab.

## 5. What moving the other 28 issues would take

_Redone for the new rule._

**My advice: sort every bill in one pass, then show the issues one at a time as you approve their names.**

- **How many are left:** about 5,530 proposals.
- **How many would change issue:** about 600, or one in nine. I drew 150 bills at random from the 28 issues and read their titles, and 17 looked like they belong somewhere else. Six of the 17 were housing. The Courts bills moved most: five of its 16.
- **How long:** about three and a half hours of my time, the same as before, plus the second sorts and the checks. Both rounds of Housing went at about that pace (190 proposals in 7 minutes, then 157 in 6).

**Why one pass is better:**

- **A bill is read once.** Going issue by issue, each issue has to look through all the others for its bills. Those get read twice, or missed if the title doesn't give them away.
- **The parts are sized right the first time.** Housing's part on zoning nearly doubled after you had approved it. That would happen again with most issues.
- **Nothing is left between two issues.** Every bill gets an issue and a part at the same time, so the 98 above would be settled too.

**What it costs:** the names and descriptions of about 180 parts have to exist, at least as drafts, before the sorting starts. If you later change what a part covers, only that part's bills need sorting again.

**What people would do** is the same either way: agree on the names and descriptions, and settle the doubtful bills. About one Housing proposal in six was doubtful, which would be about 900 more. Asking you about ten for each issue would cover the ones that matter most.

**An order for showing them,** from how mixed each issue's hearings are now. Only six issues were sampled closely, so treat the rest as a first guess.

| Group                                                                                                                                   | Issues (proposals)                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Closest.** Most hearings kept to one subject. If one bill in ten in the wrong place is acceptable, these could be joined and renamed. | Insurance (352), Schools (287), Health care costs (108), Mental health (75), Older adults (59), Cannabis (47), Technology (40), Small business (32), Arts (18), Emergencies (9)            |
| **Some mixing.** The bills need sorting; most of today's names could stay.                                                              | Courts (632), Taxes (458), Environment (283), State government (262), Energy (195), Elections (176), Jobs (176), Families (115), Veterans (103), Colleges (60), Farming (48), Economy (45) |
| **Mix subjects worst.** New names as well as sorting.                                                                                   | Public health (325), Transportation (310), Public safety (267), Consumer protection (262)                                                                                                  |
| **Need a different decision first.**                                                                                                    | Public employees (513), Cities and towns (353)                                                                                                                                             |

Public employees and Cities and towns each have a large group that is not a subject: 206 bills mostly about one named person or one town's police or fire department, and 179 that mostly change how one town is run. They could stay as groups of their own, or be sorted by subject as Housing's local bills were. That needs your answer before the pass, not after.

## 6. Waiting on a person

- **You:** look at Housing on the preview; say whether to split Zoning, whether to read the 98, and whether to sort the other issues in one pass.
- **An outside partner:** review `docs/housing-sub-issues.md`. It is written to be sent as it is.
- **The team, once this merges:** nothing new to switch on. Emails, notices and the search filter use the new parts once the code reaches the server, under the switches they already have.
- **Whoever sorts next session's bills:** `docs/issue-pages.md` says how, and gives the command for the list of unsorted ones.
