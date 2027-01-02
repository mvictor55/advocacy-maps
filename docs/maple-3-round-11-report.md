# MAPLE 3.0, round 11

All five steps are done and on the `maple-3` branch of the fork. Nothing was deployed to
the live site, no database was written to, no switch was turned on, no OpenAI key was
used, and no pull request was opened.

## After your answers

This part was added once you had answered. The rest of the report is as it was before that.

- **The rule.** Bills on the same subject are one proposal, even if one adds or leaves out
  something, such as an exemption, a duty or a group of people. "Differences across bills"
  shows it. AI is "unsure" only where it can't tell whether the subject is the same.
- **You split two more pairs**, recorded under your login: H.5652 and H.5653 (licenses for
  beer and wine, and for all alcohol), and H.913 and H.914 (drink containers, and food
  containers).
- **You kept the six splits.** AI decided them and no person has checked them, as their
  pages say. For a day the pages wrongly said that a person had.
- **The other 189 unsure pairs stay together.** The unsure list is empty, so the
  spreadsheet is gone. Nothing says that a person checked them.
- **The count now:** of the 959 pairs read, 951 are the same, 8 are different and none is
  unsure. 224 proposals show "Differences across bills".

## What the reading found

1,403 proposals have more than one bill. That makes 1,779 pairs of bills to compare.

|                                                                      | Pairs |
| -------------------------------------------------------------------- | ----- |
| No difference left once the text rule's clean-up is done, so skipped | 820   |
| Read from the full texts                                             | 959   |
| – same                                                               | 762   |
| – unsure, and kept together until you decide                         | 191   |
| – different, and split                                               | 6     |

A second agent read all the pairs marked "different", mixed with others so that it
couldn't tell which they were. It agreed on every one. It disagreed on four of the
others, and those are now "unsure".

H.1505 and H.1536 are back together, and so are H.4378 and H.5447.

## The pairs I split

AI decided these and no person has checked them. The pages say so.

| Pair                                      | Reason                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| H.4096 and H.4097                         | One lets residents aged 16 and older vote in Northampton's elections. The other lets residents vote whether or not they are citizens |
| H.2826 and S.1785                         | One is about prison workers' infectious diseases. The other is about their post-traumatic stress disorder                            |
| H.4603 and H.4752                         | One is about enforcing Revere's noise rules. The other is about its rooming house rules                                              |
| H.762 and each of H.783, H.4305 and S.472 | H.762 opens home care to people of any age with ALS. The other three open it to people of any age with HIV or AIDS                   |

The first three are yours. The last one (three pairs) is new.

All ten bills keep the sub-issues they had. I looked at each, and they all still fit.

## Differences across bills

**226 proposals** show the section. The other proposals with more than one bill differ
only in drafting, or not at all, so it is left out.

Nearly all the tables have one to four differences, in columns. On a phone each bill is a
block instead. Eight proposals have five or six differences, which don't fit across a
computer screen, so they use blocks there too.

## What a follower is told when a bill is taken out

One notice, in the newsfeed and the next email, under the proposal's name. For H.4096:

> **An Act amending the special act charter of the city of Northampton to allow residents
> sixteen years of age or older to vote in preliminary and city elections**
>
> H.4097 was taken out of this proposal. It is now in a separate one, An Act amending the
> special act charter of the city of Northampton to allow resident non-citizens to vote in
> preliminary and city elections. AI decided this, and no person has checked it. The
> reason: "H.4096 would let residents aged 16 and older vote in a city's elections, and
> H.4097 would let residents vote in them whether or not they are citizens."
>
> You still follow both proposals. Unfollow the separate one

The last four words are the link. The newsfeed leaves "An Act" off the titles.

When a bill joins, nobody gets a notice. Its first news says it is part of the proposal
they follow, by name, in the newsfeed and in the email.

The job that does this stays off. I tested it with made-up followers only.

## The 10 answers I'd most like you to check

1. **H.762 and H.783, H.4305, S.472: split.** Home care for people with ALS, or with HIV or
   AIDS. You could also see them as one subject: home care for younger people.
2. **H.5652 and H.5653: unsure.** Athol's five new licenses are for wine and beer only, or
   for all alcohol.
3. **H.913 and H.914: unsure.** Reusable containers for drinks only, or for food too.
4. **S.234 and S.2820: unsure.** One sets rules for bets on greyhound races shown from
   other states. The other takes greyhound races out.
5. **H.1467 and H.4409: unsure.** Each student must send in a financial aid form, or each
   school district has the duty, and only if it is funded.
6. **H.3422 and S.2944: unsure.** Both stop new prisons for five years. S.2944 also has a
   parking ban at Boston Medical Center.
7. **H.1126 and S.762: unsure.** The state "may" or "must" enforce the rules. H.527 and
   S.431 raise the same question, so one answer settles both.
8. **H.705, H.748 and S.359: unsure.** Only H.748 names threats among the things schools
   must try to settle before a suspension. The two agents disagreed here.
9. **H.1936 and H.4998: unsure.** Only H.1936 says its crime leaves out injuries that end
   in death. The two agents disagreed here too.
10. **H.2454, H.4394 and H.5127: same.** The age to buy kratom is 18 in one and 21 in the
    others. I read an age as a length of time, so they stay together.

All 191 unsure pairs were in a spreadsheet, `review/194-matching-bills-to-check.csv`, with
what differs, links to the preview, and an empty last column for your answer.

## Choices I made that you may want to change

- The line by the follow buttons says "The proposal covers H.341 and S.238." You had
  "Covers H.341 and S.238", but it sits under both buttons and could be read as being about
  "Just this bill".
- "And any bill that joins later" is behind a new switch, `proposalUpdates`. The website
  can't see whether the morning job is on. Turn the switch on once that job runs.
- Pressing "Just this bill" while you follow the proposal changes you from one to the other.

## Checks

All 3,057 tests pass, and so do GitHub's own checks. My first push went up before its full
run had finished, and 7 tests failed. The second push fixed them. They were the saved
lists of sub-issues, which had to be made again, and tests that still expected the old rule or the old button.

I looked at every page on your list on the preview, signed out, at computer and phone
width. They all show what you asked for. H.99, whose bills have identical texts, has no
new section. Two things I could not look at there:

- **H.3535 and H.4378 at phone width.** The preview's host stopped my automated browser
  after many pages. Both are right on the preview at computer width, and on a copy of the
  same code at phone width.
- **The bill page of H.341 signed in.** That needs an account, and following would write to
  the database. I pressed the buttons as a made-up reader on a copy of the site, with the
  follows kept only in the browser. Each showed the right thing, and a bill followed by
  itself stayed followed after the proposal was unfollowed. It is worth a minute of yours
  with your own account.
