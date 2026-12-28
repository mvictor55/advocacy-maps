# MAPLE 3.0 branch: round 4 report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

Rounds 1 to 3 are in `docs/maple-3-morning-report.md`, `docs/maple-3-round-2-report.md` and `docs/maple-3-round-3-report.md`. This one covers round 4, done on December 28, 2026.

_All four parts are built and on the branch. The other 28 issues have not been touched._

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

You have not answered a question in this round yet. Each of these is built the way I'd pick, and each is quick to change.

**Three questions from the check-in, covering ten bills:**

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

**Could not be tested:** anything that needs a person signed in.

### Signed-in check

1. Sign in on the preview and open `/issues/194/housing/5474`. Press **Follow this**. It should change to **Following**.
2. Open your profile's **Following** tab. Under **Parts of Issues I Follow** you should see "Rent, landlords and tenants". Press it; it should open the same page.
3. If this account followed a Housing hearing before, it should still be listed under **Hearings I Follow**. Press it; MAPLE's page for that hearing should open.
4. Open `/issues/194/housing/other`. There should be no follow button. Open "Short term rental inspections"; **Follow this proposal** should be there and work.
5. Press **Following** on the first page to stop following. It should leave your Following tab.

## 5. What moving the other 28 issues would take

- **How many:** 5,610 proposals (7,110 bills, heard at 333 hearings). That is about 30 times Housing. Of those bills, 632 were heard at hearings whose titles name no subject.
- **How long:** reading and sorting Housing, with the second sort, took me about 7 minutes. At that pace the rest is about three and a half hours of my time, before the checks. Building what lets an issue move over is done.
- **What people would do:** agree on about 180 names and descriptions, and settle the doubtful bills. Housing had about one in five, which would be about 1,000 more. Asking about ten for each issue, as here, would cover the ones that matter most.
- **Joining and renaming alone would not get any issue right.** Housing's hearings had tidy titles too, and 37% of their bills were on a subject other than the hearing's main one. I drew 30 bills at random from each of six issues and compared titles with the hearing each is under now. About 3 or 4 in 30 were clearly out of place in Schools and Insurance, 5 or 6 in Taxes, Energy and Consumer protection, and 8 in Transportation.

I sorted the 28 into groups from that sample, the names of their hearings, and how many bills were heard at hearings with no subject. Only the six were sampled, so treat the rest as a first guess.

| Group                                                                                                                                   | Issues (proposals)                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Closest.** Most hearings kept to one subject. If one bill in ten in the wrong place is acceptable, these could be joined and renamed. | Insurance (352), Schools (287), Health care costs (108), Mental health (75), Older adults (59), Cannabis (47), Technology (40), Small business (32), Arts (18), Emergencies (9)            |
| **Some mixing.** The bills need sorting; most of today's names could stay.                                                              | Courts (632), Taxes (458), Environment (283), State government (262), Energy (195), Elections (176), Jobs (176), Families (115), Veterans (103), Colleges (60), Farming (48), Economy (45) |
| **Mix subjects worst.** New names as well as sorting.                                                                                   | Public health (325), Transportation (310), Public safety (267), Consumer protection (262)                                                                                                  |
| **Need a different decision first.**                                                                                                    | Public employees (513), Cities and towns (353)                                                                                                                                             |

The last two have large groups that are not subjects. Public employees has 206 bills mostly about one named person or one town's police or fire department, such as a disability pension. Cities and towns has 179 that mostly change how one town is run, such as its charter. They could stay as groups of their own, or be sorted by subject as Housing's local bills were.

**What I'd do next, if you like Housing:** the ten closest issues in one round. That is about 1,030 proposals, five times Housing. Then Transportation and Consumer protection, where readers would notice the most.

## 6. Waiting on a person

- **You:** look at Housing on the preview and say whether to go on; the three questions in section 3; the signed-in check in section 4.
- **An outside partner:** review `docs/housing-sub-issues.md`. It is written to be sent as it is.
- **The team, once this merges:** nothing new to switch on. Emails, notices and the search filter use the new parts once the code reaches the server, under the switches they already have.
- **Whoever sorts next session's bills:** `docs/issue-pages.md` says how, and gives the command for the list of unsorted ones.
