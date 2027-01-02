# MAPLE 3.0: a guide for reviewers

MAPLE 3.0 follows a proposal, not a bill number. Bills whose text is at least 95% the
same are one proposal. Each proposal has a page of its own, under its committee's issue
and under each of its sub-issues, with where each bill stands, what people said and who
heard it. It also adds a new bill page, co-signing, legislator accounts and
committee pages. It is on the branch `maple-3` of `mvictor55/advocacy-maps`, frozen
except for fixes. See it on the
[preview](https://maple-challenge-git-maple-3-maple-testimony.vercel.app), where
most of it is on. Add `?billPageV2=disabled`, or any other switch, to an address to
see a page without it.

## The principles

They hold for every round of work from round 12 on.

1. A bill is a number, a proposal is an idea, and a sub-issue is a subject. (This is
   the one place we use "idea".)
2. Proposals come first, but bills still count. Hearings, votes, signatures and
   testimony all belong to a bill.
3. Steer people to sub-issues.
4. Use the law as evidence. The sections a bill would change help show what it does,
   next to its text. They don't decide anything alone: two sections match only if the
   law and the words are both the same.
5. The official record comes first. MAPLE adds to it and labels what it added.
6. Explain differences. Bills on the same subject stay in one proposal, whatever else
   differs, and its page shows how. Bills on different subjects are different
   proposals.
7. AI can take a bill out of a proposal, but never put one in. When it's unsure, the
   default holds: bills stay together, and a match isn't called a match.
8. Say where everything comes from: the Legislature, a fixed rule, AI or a person, and
   whether a person has checked it.
9. Check the rule, not every result. A person checks a random sample of each kind of
   AI decision. If too many are wrong, we fix the rule and run it again. "AI was
   unsure" never adds to anyone's to-do list.
10. Use a fixed rule wherever one works. AI handles only what a rule can't settle.

## How bills are organized

There is one name for each level: **topic, issue, sub-issue, proposal, bill**. An
**omnibus proposal** touches more than one sub-issue. This is a working line that we
will come back to. A proposal is "associated with" a sub-issue, not "in" it.

| What                                            | Who decides it                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which bills are one proposal                    | A fixed rule: their texts are at least 95% the same. Titles don't count. Bills for different towns or people stay apart                                                                                                                                                                                                                                                |
| Taking a bill out of a proposal                 | A fixed rule settles bills that differ only in drafting or numbers: they stay. For the rest, AI or a person, where the bills are about different subjects. Bills on the same subject stay together, even if one has another date or amount, or adds or leaves out something, such as an exemption. If AI can't tell whether the subject is the same, the bill stays in |
| How a proposal's bills differ                   | A fixed rule finds the words that differ, and lists dates, amounts, percentages and lengths of time. AI says what the rest mean. The page says that no person has checked it                                                                                                                                                                                           |
| Which bills were replaced or attached           | The Legislature's record. Neither makes a proposal omnibus. How much of a replaced bill is in the new one: a fixed rule that compares them section by section                                                                                                                                                                                                          |
| Which proposals are inside another bill         | A fixed rule: two sections match if they change the same law and at least 80% of the words each strikes and adds are the same. Where they write a new chapter of the law, or name no law, AI then says whether they make the change the bill is for. It can only rule a match out. If it is unsure, it isn't a match                                                   |
| What a large bill holds with no bill of its own | AI, by reading the bill, where two readers agree                                                                                                                                                                                                                                                                                                                       |
| A proposal's sub-issues, one or more            | AI, by what it would change. A replacement keeps those of what it replaced                                                                                                                                                                                                                                                                                             |
| A proposal's issues                             | Its committee's issue, and the issue of each sub-issue. The Legislature picks the committee; MAPLE matches it to an issue                                                                                                                                                                                                                                              |
| The labels "Home rule" and "One person"         | "Home rule": a fixed rule reads the Legislature's note. "One person": AI                                                                                                                                                                                                                                                                                               |
| Where each bill stands                          | The Legislature's record, read by a fixed rule                                                                                                                                                                                                                                                                                                                         |
| The laws a proposal would change                | A fixed rule that reads the bill's text. The names come from the Legislature's site                                                                                                                                                                                                                                                                                    |

People can follow a sub-issue, a proposal or a bill, and move along with it when it is
replaced or attached to another. Following a proposal covers every bill in it. With
`ISSUE_UPDATES` on, that includes one that joins later. A bill's page has both choices:
"Follow this proposal" and "Just this bill". Right after someone follows a proposal, it
offers the sub-issues it is associated with. In sign-up, sub-issues come before bills.
The details are in [issue-pages.md](issue-pages.md).

## The switches

All are **off on the live site**. Page switches are in `components/featureFlags.ts`,
server switches (in capitals) in `functions/.env.<project>`. `AI_SORTING` is in
`llm/.env.<project>`, and is off in development too.

| Switch                                | Turns on                                                                                           | Alone? | Needs first                                                                                                                                                                                                      |
| ------------------------------------- | -------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `billPageV2`                          | The new bill page                                                                                  | Yes    |                                                                                                                                                                                                                  |
| `billPageJumpLinks`, `oneBillTracker` | One long page on phones; one tracker                                                               | No     | `billPageV2`                                                                                                                                                                                                     |
| `billVotes`                           | How each member voted                                                                              | No     | Vote records in the live database                                                                                                                                                                                |
| `issuePages`                          | Issues and proposals                                                                               | Yes    | The hearings missing from the live database (98 when last counted); a look at the names and sorting                                                                                                              |
| `issuesEverywhere`                    | Issues in place of the old topics                                                                  | No     | `issuePages`                                                                                                                                                                                                     |
| `issueNeeds`                          | What communities say they need                                                                     | No     | `issuePages`; its counts checked                                                                                                                                                                                 |
| `proposalUpdates`                     | On a bill's page, "Follow this proposal" says that it covers any bill that joins later             | No     | `issuePages`; `ISSUE_UPDATES` on and the functions deployed, since that job does it                                                                                                                              |
| `plainHearingMenuLabel`               | A plainer button on phones                                                                         | No     | `issuePages`                                                                                                                                                                                                     |
| `issueFilter`                         | Bill search by issue                                                                               | No     | `BILL_ISSUES` on, the search index rebuilt, one daily run                                                                                                                                                        |
| `omnibusProposals`                    | Omnibus proposals, and what happened to a proposal inside another bill                             | No     | `issuePages`; a look at a sample of the matches; `OMNIBUS` on with it (decided January 2027), since the page of a proposal with no bill of its own says it will tell its followers. See [omnibus.md](omnibus.md) |
| `legislators` (older)                 | Legislators' pages and sign-up                                                                     | Yes    | Functions and rules deployed together                                                                                                                                                                            |
| `districtProfile`                     | "About This District"                                                                              | No     | `legislators`; the Census script run                                                                                                                                                                             |
| `myOffice`                            | Tools for a legislator's account, with Past bills                                                  | No     | `legislators`; `legislatorBrief` and `askMaple` for two tabs; a decision on what is private                                                                                                                      |
| `committeePages`                      | A page for each committee                                                                          | Yes    | The two new `events` indexes deployed. Its issue links need `issuePages`                                                                                                                                         |
| `guidedSignUp`                        | A tour that ends in an account                                                                     | Yes    | Its issue links need `issuePages`                                                                                                                                                                                |
| `signInResume`                        | Sign in and return to what you were doing                                                          | Yes    |                                                                                                                                                                                                                  |
| `legislatorAddressLookup`             | Find your legislators by address                                                                   | Yes    |                                                                                                                                                                                                                  |
| `billCosigns`                         | Co-signing testimony on bills                                                                      | No     | `BILL_COSIGNS` on                                                                                                                                                                                                |
| `followOnTestify`                     | Follow a proposal as you testify                                                                   | No     | `notifications`; `issuePages` to follow more than the bill                                                                                                                                                       |
| `formLetterGroups`                    | A form letter listed once                                                                          | No     | `billPageV2` or `issuePages`                                                                                                                                                                                     |
| `testimonyEmails`                     | MAPLE emails testimony                                                                             | No     | `TESTIMONY_EMAILS` on, and the steps in `testimony-emails.md`. **Off in development too**                                                                                                                        |
| `legislatureWrapped`                  | A recap of the laws a session made                                                                 | Yes    | Its facts checked                                                                                                                                                                                                |
| `livePagePolish`                      | Small fixes to today's pages                                                                       | Yes    |                                                                                                                                                                                                                  |
| `ISSUE_UPDATES`                       | News of bills and proposals in the emails; a daily job that moves followers along with their bills | Yes    | `issuePages`, for its links to open                                                                                                                                                                              |
| `BILL_COSIGNS`                        | The server accepts co-signs on bills                                                               | Yes    |                                                                                                                                                                                                                  |
| `BILL_ISSUES`                         | A daily job that stores each bill's issues                                                         | Yes    |                                                                                                                                                                                                                  |
| `TRANSCRIPT_SEGMENTS`                 | Hearing transcripts searchable by meaning                                                          | Yes    | The `transcriptSegments` indexes                                                                                                                                                                                 |
| `TESTIMONY_EMAILS`                    | The server sends testimony                                                                         | No     | The team's review                                                                                                                                                                                                |
| `PROPOSALS`                           | A daily job that works out which new bills are one proposal                                        | Yes    | A new session with bills                                                                                                                                                                                         |
| `AI_SORTING`                          | AI picks new bills' sub-issues                                                                     | No     | `PROPOSALS` on, and its score on 40 checked proposals seen                                                                                                                                                       |
| `OMNIBUS`                             | Alerts when another bill carries a proposal. **Off in development too**                            | No     | `ISSUE_UPDATES`, `omnibusProposals`, and a look at a sample of the matches                                                                                                                                       |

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
| `firestore.indexes.json`                      | Six new indexes: two for committee pages, three for transcripts, one for corrections                                                                                                 |
| Functions: legislator accounts                | `requestLegislatorClaim`, `readLegislatorClaimLink`, `answerLegislatorClaimLink`, and a changed `finishSignupV2`. They confirm who speaks for a legislator                           |
| Functions: news                               | `updateSubIssueFollowers` (with the alerts of `tellCarriedFollowers.ts`), `tellCosignersOfEdits`, and changes to the notification functions and email digest                         |
| Functions: proposals                          | `updateProposals`, and in `llm/` a new daily `check_same_proposals` and a change to the job that reads each new bill. All do nothing until their switch is on                        |
| Functions: co-signs                           | Changes to publishing testimony and to its search                                                                                                                                    |
| Functions: search                             | `updateBillIssues`, `syncTranscriptSegmentToVectorIndex`, and new fields in bill search, so **its index rebuilds**                                                                   |
| Functions: testimony emails                   | `approveTestimonyEmails` takes what an author approved. `sendTestimonyEmails` sends it, every five minutes. `sendHearingSummaries` sends each committee one summary before a hearing |
| Functions: hearings                           | `scrapeHearings` also keeps the full hearing notice, in a new field                                                                                                                  |
| `chat-agent` and `mcp-server`, deployed apart | Ask MAPLE's answer rules, and its hearing and transcript lookups                                                                                                                     |

## What no person has checked

- The AI's sorting of more than 5,800 proposals, and the names of the sub-issues.
  `hearing-review-list.csv` is a good place to start.
- The list that matches committees to issues, and the list of bills about one person.
- The words that say where a bill stands, beyond the bills looked at while building.
- The matches between proposals and the bills that carry them, and the 29 proposals on
  housing that AI found in the economic development bill ([omnibus.md](omnibus.md)).
- How hearing notices are read for testimony emails, and the wording of the emails and the summary.
- The facts in Legislature Wrapped, and the counts of community needs.
- A real legislator's sign-up, and My office with a real legislator's account.
