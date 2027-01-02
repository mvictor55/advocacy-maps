# MAPLE 3.0, round 12

All six steps are done and on the `maple-3` branch of the fork. Nothing was deployed, no
database was written to, no switch was turned on, and no pull request was opened.

The six splits from round 11 say "AI decided this" and "no person has checked it" again.

## After your answers

This part was added once you had answered. The rest of the report is as it was before that.

- **AI no longer rules out a match where both sections change a law that exists.** The
  fixed rule settles 171 of the 202 matches by itself. AI still reads the other 31: those
  that write a new chapter of the law, and those that name no law.
- **No match changed.** It is the same 193 sections of 40 bills as before. Of the 275
  matches of this kind that AI had read, it had ruled out none.
- **A new section added to a chapter that exists counts as changing a law that exists.**
  Only a whole new chapter counts as a brand-new law.
- **Pages name AI only where it was asked.** The rest say "Found by a fixed rule that
  compares the bills' texts. Not checked by a person yet".
- **New matches that the rule settles will have no AI sentence on how they differ.** The
  dates and amounts are still listed. The sentences on today's matches stay.
- **The rest of the economic development bill** is for round 13. It isn't started.
- **The alerts go on with the omnibus pages.** Both are off on the live site, and the
  guide says to turn them on together.
- **Following, signed in, works.** It was tried with the test account, on a copy of the
  site that uses the test database: the preview blocks automated browsers. H.341's
  proposal and its sub-issue, Horse racing, were followed and unfollowed, from the
  proposal's page and the bill's page. The saved records were right at each step. The account is as it was: it followed nothing before,
  and follows nothing now.
- **That test found two display faults, and both are fixed.** The offer's
  button had no words on it once it was pressed. On a phone, a long proposal name in the
  Following tab was cut off. Both were looked at again signed in, at phone and computer
  width, and are right.
- **Not tried signed in:** the preview itself, "Just this bill" on the bill page, an account
  that already follows things, a real phone, a keyboard or screen reader, and browsers
  other than Chrome's.

## Three things for you to decide

1. **Drop most of the AI step that rules matches out?** It ruled out 3 of 202, all one
   stock sentence. I'd drop it where a section changes a law that exists: it never ruled
   one out there, in 269. I'd keep it for sections of a brand-new law and for sections that
   name no law, where it did find false matches.
2. **Read the economic development bill beyond housing?** It was read for housing only.
   Raising the age of criminal majority (H.1923 and S.1061) matches 54 sections of the
   Senate's version, so its followers see nothing yet.
3. **When the omnibus pages go live, turn the alerts on with them.** The page of a proposal
   with no bill of its own says "We'll tell you if the final version keeps it, changes it or
   leaves it out." That is only true once the alerts are on.

## The test cases

All came out right, by fixed rule.

| Case                                     | Result                                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| H.341 in H.4615 and H.4761               | All 17 sections                                                                                 |
| H.432 in H.4615                          | A match, 16 of 18 sections. It lists December 15, 2030, where the budget says December 15, 2027 |
| S.3228 and H.940, two repeals            | Not a match: different laws                                                                     |
| The last 10 of H.4746's sections, pasted | "10 of 16"                                                                                      |
| H.482 and section 14 of S.3228           | Not a match: 70% the same. You had 71%                                                          |
| S.2835 and S.3228, section 54A           | Not a match                                                                                     |
| Standard borrowing wording               | Not a match                                                                                     |

They are kept as tests, with the bills' own words.

## The matches

- **On the site: 193 matching sections, from 40 bills.** Before, there were 26 possible
  matches, by bill. **15 of the 26 still count.**
- The 11 that no longer do: H.2347, H.1544, H.1572, S.2833, S.981, H.305, S.3091, S.642,
  H.3910, H.5464 and S.2762.
- **On all five big bills: 686 matching pairs of sections, from 136 bills.** You had about
  345, from 90. Counting a new law's own sections adds 168 of them. I can't say exactly
  where the rest comes from without your list. Counting one bill for each proposal, it is
  457 pairs, from 94 proposals.
- **55 pairs on the site are close, at 60% to 79%.** They aren't matches, and there is no
  alert. Ten at random:

| Section            | And section  | The same |
| ------------------ | ------------ | -------- |
| S.1969, 1          | S.3228, 139  | 76%      |
| S.1430, 1          | H.5576, 42   | 73%      |
| S.2820, 27         | H.4615, 74   | 74%      |
| S.2671, 9          | H.5576, 120B | 78%      |
| H.3440, 16         | S.2670, 11   | 64%      |
| S.1444, whole bill | S.2670, 11   | 73%      |
| S.998, 1           | H.5576, 133A | 62%      |
| H.4730, 3          | S.2670, 25   | 67%      |
| H.2347, 1          | H.5576, 42   | 73%      |
| H.5594, 12         | H.5576, 63   | 66%      |

## Review table

| Rule                                                                                  | Who decides | Cases it decided                                                  | AI was unsure                      | What happened to those                              | Second agent, without seeing the first answers                 |
| ------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| Two sections match: same law, and at least 80% of the words struck and added the same | Fixed rule  | 202 matches and 55 close pairs, on what the site shows            | –                                  | –                                                   | –                                                              |
| A match makes the change the bill is for                                              | AI          | 202: 199 yes, 3 no                                                | 0                                  | –                                                   | 50 at random: agreed on all 50                                 |
| What is one proposal in the economic development bill                                 | AI          | 21 parts: 17 stay one, 4 split. That makes 29 proposals           | 0                                  | –                                                   | All 21, as there are fewer than 50: agreed on all              |
| Whether a bill found for a proposal is just that proposal, or holds others too        | AI          | 73 bills: 29 are, 44 aren't                                       | 0                                  | –                                                   | All 73, by the same second agent, instead of 50: agreed on all |
| Which sub-issues those 29 proposals are associated with                               | AI          | 46 listed                                                         | 18 of the first agent's 53 choices | Listed only if both agents chose them               | All 29 proposals: the same list for 21, and part of it for 8   |
| Two bills of a proposal differ only in drafting or numbers                            | Fixed rule  | 1,169 of 1,779 pairs                                              | –                                  | AI had read 349 of them and called all 349 the same | –                                                              |
| How much of a replaced bill is in the new one                                         | Fixed rule  | Each page with a replaced bill, as it is drawn                    | –                                  | –                                                   | –                                                              |
| Which laws a proposal would change                                                    | Fixed rule  | 6,644 of 7,748 bills name one                                     | –                                  | –                                                   | –                                                              |
| What is an omnibus proposal                                                           | Fixed rule  | 77 proposals: 64 on many subjects, 13 with two or more sub-issues | –                                  | –                                                   | –                                                              |

- Of the 199 yes answers, 6 are for H.4375, which isn't about housing, so the site leaves
  them out. That is why it shows 193.
- The second agent read every case where there were fewer than 50.
- Two of the 29 bills stopped matching when Step 1's rule changed, so the pages list 27.
- AI also writes the sentences on what differs. I didn't have those read twice.

## How much still goes to AI

- **Pairs inside proposals:** the fixed rule settles 1,169 of 1,779. AI would read 610.
  None of the 8 split pairs is among the settled ones. The rule agrees with AI on all 349
  that AI had read. The other 820 had no difference left to read.
- Three settled pairs list a number that AI's table on the page doesn't have: H.304 and
  S.181 (a section number), and H.1411 and S.482, and S.482 and S.887 (the old amount, $60
  or $72.80).
- **Matches in other bills:** the fixed rule finds all of them, and AI then reads each. With
  the change above it would read far fewer.

## The alerts, word for word

These come from the real bills, sent to made-up followers. They are off everywhere.

**To someone who follows a proposal, H.432:**

> **The supplemental budget, H.4761, became law on Nov 25, 2025.** Read H.4761
>
> **An Act extending simulcasting and horse racing authorization**, a proposal you follow
>
> Part of this is in the supplemental budget: 16 of 18 sections. How it differs: H.4761
> moves the racing dates to December 15, 2027. H.432 said December 15, 2030. H.4761 lets the
> licensee take these bets until December 15, 2027. H.432 said until December 15, 2030, or
> until its sports betting license ends, whichever is later. Dates and amounts that differ:
> December 31, 2027, where H.432 says December 31, 2030.
>
> Found by comparing the bills' texts. Not checked by a person yet. AI says what differs.
> Report a mistake

**To someone who follows a sub-issue, Zoning, permits and development:**

> **The House passed its version of the economic development bill, H.5576, on Jul 8, 2026.**
> Read H.5576
>
> **Training for planning and zoning boards**, a proposal associated with Zoning, permits
> and development, which you follow
>
> This is in the economic development bill. It would offer free training every year to
> members of local planning and zoning boards, and have them take it.
>
> Found by AI, which read this bill. Not checked by a person yet. Report a mistake

**A correction** (an example: nobody has ruled this match out):

> **An Act extending simulcasting and horse racing authorization**
>
> A correction: we told you that H.4761, the final version of the supplemental budget, has
> all or part of H.432. That was a mistake. A person has compared the two since, and they
> don't match.

One alert covers everything a reader follows in one bill, so nobody hears the same news
twice. It names up to five proposals and links to the rest. News is told for 14 days.

## What I split or renamed

- **Zoning boards** is now two proposals, as you said: training for members, and deadlines
  for hearings. Three others had the same problem: property taxes is now two, saving is two,
  and borrowed money for homes is six.
- **21 of the 29 have a page of their own.** The other 8 have a bill of their own.
- "Combined proposal" and "bigger bill" are gone from the site and the guides. Old reports
  still have them.
- `docs/bigger-bills.md` is now `docs/omnibus.md`. The old address of the economic
  development bill's page leads to the new one.
- The switches are `omnibusProposals` for the pages and `OMNIBUS` for the alerts. The
  alerts' switch used to be on for the test site. It is now off there too.

## Choices I made that you may want to change

- **Proposals with no bill of their own say what they would do, not how they differ,** in an
  alert. There is no earlier bill to compare them with.
- **Someone who follows a single bill gets no alert** when another bill carries it.
- **H.4746's page counts sections in two ways.** "10 of 16" counts the new law's own
  sections. The text comparison says "3 numbered sections". I added a line to say why.

## Checks

- **Tests:** all 3,118 pass, and so do the 61 for the AI instructions and the drafting rule.
- **On the preview, at phone and computer width:** H.341, H.4746, H.1012, the economic
  development bill, a proposal with no bill of its own, one with its own bill, and a
  sub-issue. All open, show the right counts, and fit the screen.
- **Following, signed out:** it sends people to log in, names the proposal, and says they
  will be taken back to it. I didn't log in on the preview.
- **Following, signed in, and the offer of a sub-issue: not tried on the preview.** That
  would write to a database. Tests cover both.
- **The alerts** were run on the real bills with made-up followers, in the computer's memory
  only. I looked at them as an email and as a newsfeed card, at both widths.
