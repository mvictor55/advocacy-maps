# MAPLE 3.0 branch: morning report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

**Where things stand:** Part 1 is done and pushed. The three branches are combined on `maple-3`, cut from the main MAPLE code, and every check passes. Parts 2 to 5 are in progress; this report is updated as each piece lands, so anything not listed under "What works" is not built yet.

_Last updated: after Part 1 (the three-branch merge)._

## How to read the preview

The preview uses MAPLE's development settings, so everything unreleased is switched on there. Nothing in this branch is switched on for the live site. To switch one feature off or on for a single visit, add it to the address, for example `?billPageV2=disabled`.

Good places to start:

| Page                                 | Address on the preview        |
| ------------------------------------ | ----------------------------- |
| Issues (first in the menu)           | `/issues`                     |
| An issue                             | `/issues/194/housing`         |
| A bill (new bill page)               | `/bills/194/H4746`            |
| A legislator                         | `/legislators/194/ACM1`       |
| Legislator sign-up (Legislator card) | the Sign Up button, top right |

## 1. Questions I would have asked you

Most important first. Each row is something I decided without you. The last column says how to undo it.

| Question                                                                                                            | What I did                                            | Why                                                                                                                                         | How to change it                                 |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| The prompt names a branch `guided-signup-issue-first`. It isn't on your fork. Which branch is the issue-first tour? | Not used yet. I plan to use `guided-signup-everyday`. | Ticket #2411 is a draft pull request, and its code comes from `guided-signup-everyday`. Its description calls it "the issue-first version". | Tell me the right branch and I'll swap it.       |
| In the one-word conflict in `rollCalls.test.ts`, which example surname should stay?                                 | Kept "Rowe" (from the issue pages branch).            | The other side used the surname of a real senator. The project's rule is that test examples use invented names.                             | One word in `components/bill/rollCalls.test.ts`. |

## 2. What works, and how I tested it

### Part 1: the three branches, combined

Merged in the order you gave, each as its own merge so the history shows where each piece came from. Nothing was squashed or rebased, so Andre Coullard's commits and everyone else's keep their authorship.

1. `legislator-signup` (055df416): merged cleanly.
2. `claude/peaceful-ramanujan-sks4hw` (c0030579): three conflicts, resolved as you described (see section 5). I also fixed the break Git doesn't warn about: the new bill page now uses `PageBanner`.
3. `issue-pages-clearer` (4065205d): two conflicts, resolved as you described.

**Tested:** on the combined code I ran the five checks the project runs on every pull request. All passed: types, formatting, lint (no errors), 884 website tests and 303 Cloud Functions tests. These are the same numbers as the Dec 27 trial merge.

**Not tested yet:** I have not looked at the pages in a browser yet. The Firestore rules tests and the integration tests need a database emulator, which may not run in this workspace; GitHub runs them after each push, and I read those results.

## 3. What I couldn't test or see

- A real legislator sign-up, the daily follower job and the digest emails. The preview's server only updates when code merges to main, so these are covered by automated tests only.
- Following while signed in. I have no MAPLE account to sign in with.

_(This list grows as I go.)_

## 4. Legislator page: what I kept, improved and replaced

_Not started yet. This section is written for sharing with the team once Part 2 is done._

## 5. Conflicts where I chose between two versions

| File                                 | The two versions                                                                                                                    | What I kept                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `components/featureFlags.ts` (twice) | Each branch added its own flags. The November branch also had conference pages switched off on the live site, which is out of date. | Every flag from every branch. For flags that already exist on main, main's settings, so conference pages stay on. |
| `firestore.indexes.json`             | Main and the November branch each added database indexes in the same spot.                                                          | All of them from both sides (70 in total; none dropped).                                                          |
| `public/locales/en/legislators.json` | Main and the November branch each added wording.                                                                                    | Both sides' wording.                                                                                              |
| `components/bill/rollCalls.test.ts`  | The same test file on two branches, one example surname apart.                                                                      | The invented surname (see section 1).                                                                             |

## 6. Waiting on you, and what still needs a person

Waiting on you (I did none of these):

- Opening a pull request, commenting on GitHub or messaging anyone.
- Deploying anything, or running scripts against MAPLE's development or live data.
- Adding the 2027-2028 session to the code (ticket #2363, assigned to Mephistic).

Still needs a person:

- Someone at MAPLE approves the AI-drafted names: 29 issues and 189 sub-issues.
- Someone places the new bills that can't be sorted by title. In a test on 2023-2024's bills, 45% couldn't be.
- The live site is missing 98 hearings (50 with bills), so issue pages there would have gaps. Loading them waits on Nathan and Matt King.
- Nobody has tested following while signed in, or a real legislator sign-up.
- Merritt should review the legislator page before any pull request. His ticket #2127 is still assigned to him.
- A plan for splitting `maple-3` into small pull requests. _(My proposal will be written here once the pieces exist.)_

## 7. What I skipped or backed out

Nothing so far.
