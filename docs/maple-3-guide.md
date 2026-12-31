# MAPLE 3.0: a guide for reviewers

MAPLE 3.0 follows a proposal, not a bill number. Bills that say the same thing are
one proposal, sorted under 27 issues, with where each stands, what people said and
who heard it. It also adds a new bill page, co-signing, legislator accounts and
committee pages. It is on the branch `maple-3` of `mvictor55/advocacy-maps`, frozen
except for fixes. See it on the
[preview](https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app), where
most of it is on. Add `?billPageV2=disabled`, or any other switch, to an address to
see a page without it.

## The switches

All are **off on the live site**. Page switches are in `components/featureFlags.ts`,
server switches (in capitals) in `functions/.env.<project>`.

| Switch                                | Turns on                                               | Alone?           | Needs first                                                                                         |
| ------------------------------------- | ------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------- |
| `billPageV2`                          | The new bill page                                      | Yes              |                                                                                                     |
| `billPageJumpLinks`, `oneBillTracker` | One long page on phones; one tracker                   | No               | `billPageV2`                                                                                        |
| `billVotes`                           | How each member voted                                  | No               | Vote records in the live database                                                                   |
| `issuePages`                          | Issues and proposals                                   | Yes              | The hearings missing from the live database (98 when last counted); a look at the names and sorting |
| `issuesEverywhere`                    | Issues in place of the old topics                      | No               | `issuePages`                                                                                        |
| `issueNeeds`                          | What communities say they need                         | No               | `issuePages`; its counts checked                                                                    |
| `plainHearingMenuLabel`               | A plainer button on phones                             | No               | `issuePages`                                                                                        |
| `issueFilter`                         | Bill search by issue                                   | No               | `BILL_ISSUES` on, the search index rebuilt, one daily run                                           |
| `biggerBills`                         | Proposals inside bigger bills                          | No, it is paused | See `bigger-bills.md`                                                                               |
| `legislators` (older)                 | Legislators' pages and sign-up                         | Yes              | Functions and rules deployed together                                                               |
| `districtProfile`                     | "About This District"                                  | No               | `legislators`; the Census script run                                                                |
| `myOffice`                            | Tools for a legislator's account, with Past bills      | No               | `legislators`; `legislatorBrief` and `askMaple` for two tabs; a decision on what is private         |
| `committeePages`                      | A page for each committee                              | Yes              | The two new `events` indexes deployed. Its issue links need `issuePages`                            |
| `guidedSignUp`                        | A tour that ends in an account                         | Yes              | Its issue links need `issuePages`                                                                   |
| `signInResume`                        | Sign in and return to what you were doing              | Yes              |                                                                                                     |
| `legislatorAddressLookup`             | Find your legislators by address                       | Yes              |                                                                                                     |
| `billCosigns`                         | Co-signing testimony on bills                          | No               | `BILL_COSIGNS` on                                                                                   |
| `followOnTestify`                     | Follow a proposal as you testify                       | No               | `notifications`; `issuePages` to follow more than the bill                                          |
| `formLetterGroups`                    | A form letter listed once                              | No               | `billPageV2` or `issuePages`                                                                        |
| `testimonyEmails`                     | MAPLE emails testimony                                 | No               | `TESTIMONY_EMAILS` on, and the steps in `testimony-emails.md`. **Off in development too**           |
| `legislatureWrapped`                  | A recap of the laws a session made                     | Yes              | Its facts checked                                                                                   |
| `livePagePolish`                      | Small fixes to today's pages                           | Yes              |                                                                                                     |
| `ISSUE_UPDATES`                       | News of bills and proposals in the emails; a daily job | Yes              | `issuePages`, for its links to open                                                                 |
| `BILL_COSIGNS`                        | The server accepts co-signs on bills                   | Yes              |                                                                                                     |
| `BILL_ISSUES`                         | A daily job that stores each bill's issues             | Yes              |                                                                                                     |
| `TRANSCRIPT_SEGMENTS`                 | Hearing transcripts searchable by meaning              | Yes              | The `transcriptSegments` indexes                                                                    |
| `TESTIMONY_EMAILS`                    | The server sends testimony                             | No               | The team's review                                                                                   |
| `AI_SORTING`                          | AI picks new bills' sub-issues                         | No               | `PROPOSALS` on, and its score on 40 checked proposals seen                                          |
| `BIGGER_BILLS`                        | News of bigger bills                                   | No, it is paused | `ISSUE_UPDATES`, and a match a person confirmed                                                     |

## What changes on the live site with every switch off

- The newsfeed says endorsed, opposed or testified on, to match the position.
- Edit Profile fits a tablet, and its Following tab leaves out empty sections.
- The log-in page's footer shows words, not code names, and "Continue with Google"
  returns only to MAPLE's own pages. One typo on the home page is gone.
- Bill search knows more words that mean the same, such as "daycare".
- Ask MAPLE can look up hearings and search transcripts by word.
- A co-sign's note no longer turns up in the testimony form as your own draft.

## What the team deploys

| Piece                                         | What it does                                                                                                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `firestore.rules`                             | People can't change whose legislator page they manage. Only an author can read the status of their emails                                                                            |
| `firestore.indexes.json`                      | Five new indexes: two for committee pages, three for transcripts                                                                                                                     |
| Functions: legislator accounts                | `requestLegislatorClaim`, `readLegislatorClaimLink`, `answerLegislatorClaimLink`, and a changed `finishSignupV2`. They confirm who speaks for a legislator                           |
| Functions: news                               | `updateSubIssueFollowers`, `tellCosignersOfEdits`, and changes to the notification functions and email digest                                                                        |
| Functions: co-signs                           | Changes to publishing testimony and to its search                                                                                                                                    |
| Functions: search                             | `updateBillIssues`, `syncTranscriptSegmentToVectorIndex`, and new fields in bill search, so **its index rebuilds**                                                                   |
| Functions: testimony emails                   | `approveTestimonyEmails` takes what an author approved. `sendTestimonyEmails` sends it, every five minutes. `sendHearingSummaries` sends each committee one summary before a hearing |
| Functions: hearings                           | `scrapeHearings` also keeps the full hearing notice, in a new field                                                                                                                  |
| `chat-agent` and `mcp-server`, deployed apart | Ask MAPLE's answer rules, and its hearing and transcript lookups                                                                                                                     |

## What no person has checked

- The AI's sorting of more than 5,800 proposals, and the names of the parts of issues.
  `hearing-review-list.csv` is a good place to start.
- The words that say where a bill stands, beyond the bills looked at while building.
- The 26 possible matches between proposals and bigger bills. None is confirmed.
- How hearing notices are read for testimony emails, and the wording of the emails and the summary.
- The facts in Legislature Wrapped, and the counts of community needs.
- A real legislator's sign-up, and My office with a real legislator's account.
