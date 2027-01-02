# MAPLE 3.0, round 10

Steps 1 to 6, 8 and 9 are done and on the `maple-3` branch of the fork. **Step 7, sorting
the session again, waits for you**: my test of myself missed 4 sub-issues and added 12,
which is over your limit of about 5. The site keeps its old sub-issues until then.

Nothing was deployed, no database was written to, no email was sent, and no pull
request was opened.

## Step 7: what I need from you

Two agents that had not seen your answers sorted your 40 proposals from their full text and
the current law. You had picked 53 sub-issues for them. They found 49, missed 4 and added 12. They got 28 of
the 40 exactly right.

**The 4 they missed**

| Proposal | They left out                     | In your own trial AI was |
| -------- | --------------------------------- | ------------------------ |
| H.1499   | Zoning, permits and development   | unsure                   |
| H.1563   | Buying, owning and keeping a home | unsure                   |
| H.1952   | Courts, judges and juries         | unsure                   |
| H.3934   | Parks, trails and forests         | sure                     |

**The 12 they added.** They marked 10 of them unsure.

| Proposal | They added                                                | Marked unsure |
| -------- | --------------------------------------------------------- | ------------- |
| H.1504   | Condos and manufactured homes                             | No            |
| H.1556   | Condos and manufactured homes                             | No            |
| H.1477   | Condos and manufactured homes                             | Yes           |
| H.1499   | Affordable housing; Autism and developmental disabilities | Yes, both     |
| H.1508   | Rental assistance and preventing homelessness             | Yes           |
| H.1476   | Rent, landlords and tenants                               | Yes           |
| H.1473   | Home, property and flood insurance                        | Yes           |
| H.3934   | Town land and buildings                                   | Yes           |
| H.3988   | Affordable housing                                        | Yes           |
| S.1025   | Affordable housing; Property tax rules and bills          | Yes, both     |

They gave 19 of the 40 more than one sub-issue, and were unsure on 12. In your trial those
were 12 and 9. Most of the gap is that they added a second sub-issue whenever one was
possible, and marked it unsure.

**What I suggest**

1. Change one rule: add an unsure sub-issue only if it is more likely right than not.
   Group homes are now in the description of "Zoning, permits and development", as you
   asked, which should also fix H.1499.
2. Test again with new agents. That takes about 290,000 tokens, as the first test did.
   It is a weaker test, because the rule was changed after seeing these same 40.
3. If it passes, sort Housing (374 proposals), then tell you what it used. From the test,
   Housing should take about 2 million tokens, and the whole session 30 to 40 million.
   Those are rough.

The program that writes the answers into the site is still to be made. So how many
proposals change, how many have several sub-issues and how many picks are unsure can't be
said yet.

## The preview has a new address

[maple-challenge-git-maple-3-maple-testimony.vercel.app](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues)

Since about 5 PM Eastern on December 31, pushes to your fork build in the MAPLE team's
Vercel account, not in yours. I didn't change that, and I don't know who did. The old address
still opens, but it shows the site as it was before this round, and proposal links there
say "not found". The new one uses the development database, like the old.

## What changed

**Proposals come from the text.** Bills whose text is at least 95% the same are one
proposal. Titles no longer count. Your two decisions, on H.1505 and H.1536 and on H.4378
and H.5447, are kept in
[a small file](https://github.com/mvictor55/advocacy-maps/blob/maple-3/functions/src/shared/proposals/194/apart.txt)
with who decided and why. All your test cases come out as you listed them.

**Each proposal has one page**, such as
[H.1548](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues/194/proposals/H1548).
Old addresses lead there.

**A proposal says what it replaced, and what was attached to it.**
[H.4746](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues/194/proposals/H4746)
replaced six bills. [S.43](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues/194/proposals/S43)
has one attached to it. The originals keep their pages and testimony.

**Each bill has its own status.**
[H.1744 and S.1196](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues/194/proposals/H1744)
says that S.1196 advanced and H.1744 was sent to study.

**A proposal can have several sub-issues**, and every listing says whether it is there
for its committee or for a sub-issue.
[Housing](https://maple-challenge-git-maple-3-maple-testimony.vercel.app/issues/194/housing)

**Two labels, "Home rule" and "One person".** "Town charters and local government" has its
new name. The old group of bills about one employee now holds only the 62 proposals about
a town's or county's department, and goes away with step 7.

**People can follow a sub-issue, a proposal or a bill.** They move along when it is replaced
or attached, and get one notice with a link to unfollow. Following a hearing is gone. The live site's
code never had it, so nobody on the live site loses anything.

**The wording is fixed.** Pages and docs say "sub-issue". They say that the Legislature sends a bill to a committee, that
MAPLE matches committees to issues, and that AI drafted that list and nobody has checked
it. I took out lines that said the same thing twice on the issue, sub-issue, proposal and
bill pages.

## Your counts and mine

| What                                          | You         | Me    |
| --------------------------------------------- | ----------- | ----- |
| Proposals in the session                      | about 6,800 | 6,850 |
| New drafts that name two or more bills        | 84          | 84    |
| New drafts that combine two or more proposals |             | 83    |
| Proposals with others attached                | 88 bills    | 74    |
| Home rule, by bill number                     | about 738   | 737   |
| One person, proposals                         | about 215   | 227   |
| About a town's department, waiting for step 7 | about 54    | 62    |

- **Attached:** I count 74 proposals that have a different proposal attached, 117 bills in all.
  Counted by bill and including matches of the same text, I get 106. I could not find the
  count that gives 88.
- **One person:** 227 proposals are 238 bill numbers. H.5110, S.3268, S.3269, S.3283 and
  S.3308 name a few people, and I kept them.
- **Home rule:** H.5217, on rat poisons, came from ten towns' petitions and one statewide
  bill. It has no label until a person decides.

## MAPLE's AI tool

It is built, switched off, and **not tested**: there is no OpenAI key here. This runs the
test on your 40 proposals. It takes a few minutes, costs about 15 cents, and never prints or
saves the key.

```bash
cd llm && python3 -m pip install -q openai requests && OPENAI_API_KEY="your key" python3 score_sub_issue_picks.py
```

Paste the result to me. Don't turn the tool on before we have seen it.

## What is switched off

All of these are off on the live site.

| Switch          | What it does                                                   | Before it goes on                                                             |
| --------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `PROPOSALS`     | Works out each morning which new bills are one proposal        | A new session with bills                                                      |
| `AI_SORTING`    | Picks new bills' sub-issues, and checks matching bills         | `PROPOSALS` on, and its score seen. Off in development too                    |
| `ISSUE_UPDATES` | Moves followers along, and sends the notices                   | The issue pages on, so its links open                                         |
| `BILL_ISSUES`   | Stores each bill's issues for search. Ask MAPLE reads them too | [The steps in issue-pages.md](issue-pages.md#the-issue-filter-in-bill-search) |

## Things I decided

- **Two "Also in" listings are gone,** S.1733 under Housing and H.2569 under Families. Under the
  95% rule they are one proposal, which has a sub-issue in each of those issues, so the
  listings said nothing new. The other 36 of your 38 stay.
- **News that a followed bill was replaced comes the next morning,** in one notice,
  instead of at once and then again.
- **Someone who follows two single bills that go into the same bill gets two notices,** since each
  names a different bill of theirs.
- **H.3758 and S.2373 are listed under S.3168,** with each one's own status. So H.3758's "No
  decision yet" is on its row but not in the counts at the top.
- **"How far this session's bills got" counts a bill by what it, or a bill it went into, did.**
- **"Took in N bills" on budget and bond bills** still uses the older way of counting.
- **Ask MAPLE never read sub-issues,** only the older AI topics, so your brief and the code
  disagreed. It now reads each bill's issues and sub-issues.
- **Nine bills about one person have a name MAPLE can't read.** None matches another bill, so there is
  nothing to check.
- **S.3331 keeps its sub-issue in our lists,** but the development database has no copy of the
  bill, so the preview can't show it.

## Two names that are easy to confuse

"Zoning and building more homes" (Housing) and "Zoning, permits and development" (Cities
and towns) both start with zoning. I suggest **"Building more homes"** and **"Local zoning
and permits"**. I changed neither.

## A problem I found and left alone

MAPLE's AI summary tool sends the same law text to the AI several times when a bill
changes several sections, and it turns off a security check when it fetches the laws. Both
are in `query_section_text_all_bills` in `llm/llm_functions.py`.

## What I checked, and what I couldn't

**Checked.** Types, lint and formatting are clean. All tests pass: 895 for the server, 2,087
for the website, 101 for Ask MAPLE, 59 for the MCP server and 34 for the Python. The
integration tests, which need a database, passed on GitHub for step 8. I looked
at twelve pages at phone and computer width, and none runs off the side: the issue list,
Housing, Taxes, a sub-issue, budget bills, five proposals, a text comparison and a bill.

**A known limit.** In a sample of 300 bills, the tool that gets the current law couldn't get
one of the laws for 14 of them. It says so, and marks all of such a bill's picks unsure.

**Not checked.**

- MAPLE's AI tool, for lack of a key.
- The emails, notices and daily jobs with real followers. I ran them only in tests with made-up
  people. The same goes for the page of someone who is signed in and following something.
- Anything that needs the live database. All counts are from the development one.
- The list of committees and issues, and the list of bills about one person. AI drafted
  both and no person has read them.
