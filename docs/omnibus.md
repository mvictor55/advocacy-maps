# Proposals inside other bills

A proposal that never gets a vote of its own can still become law as part of a
budget, a borrowing bill, an economic development bill, or a large bill on one
subject. MAPLE finds those proposals, shows what happened to them, and gives a page
to each one that has no bill of its own.

- **A bill that carries a proposal** holds it beside others. It doesn't matter what
  kind of bill it is, or whether it is an omnibus proposal.
- **An omnibus proposal** touches more than one sub-issue. This is a working line
  that MAPLE will come back to. A bill that covers so many subjects that it has no
  sub-issue (`many.txt`) is one too.
- **Replaced and attached** are facts from the Legislature's record. Neither makes a
  proposal omnibus.

Two bills have been read so far, both of the 2025–2026 session. Don't add others
without asking. The rest of the economic development bill, beyond housing, is for round
13 (decided January 2027).

| Bill                                                                              | Read for     | Proposals found                                           |
| --------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------- |
| The economic development bill: H.5576 (House), S.3228 (Senate), H.5386 (Governor) | Housing only | 29, by AI reading it, and the bills whose texts match     |
| The 2025 supplemental budget: H.4615 (House), S.2670 (Senate), H.4761 (final)     | Everything   | Every bill of the session whose text matches a part of it |

## How a match is found

`functions/src/shared/omnibus/` compares two texts, section by section. Steps 1 to 6
are fixed rules. They replace two looser ones from December 2026, "Shares wording
with" and "Similar to".

1. **The text is cleaned.** Some texts have a printed page's line numbers stuck to
   the words, such as "3099amended". They are taken out (`text.ts`).
2. **Long sections are split.** A section that writes a whole new law is cut into that
   law's own sections, and those are what is counted. H.4746 is one section long, and
   the law in it has 16.
3. **The start of each section is read for the law it changes, and left out**
   (`changes.ts`): "Section 3A of chapter 23A of the General Laws, as appearing in the
   2024 Official Edition, is hereby amended by striking out the words". "Said section"
   and "said chapter" are followed back to the law they mean.
4. **Both must change the same law:** the same chapter and section, or the same year,
   chapter and section of an act. For a new section the same chapter is enough, and a
   new chapter's number is ignored: the House and Senate often number the same new
   one differently.
5. **Only the words each one strikes and adds are compared.** They match if at least
   80% are the same, in the same order: twice the words they share, divided by the
   words in both together. Dates, amounts, percentages and lengths of time are blanks
   (`values.ts`), and the page lists them as differences. Two repeals of the same law
   match. Where there are only figures, such as "90" for "120", both must strike the
   same one.
6. **If neither names a law, all their words are compared** the same way. Sections
   that only borrow money, or only say when others take effect, are skipped.
7. **That settles two sections that change a chapter of the law that exists.** AI isn't
   asked. Of 275 such matches it read in round 12, it ruled out none. This is 171 of the
   202 matches here.
8. **AI reads the other 31:** sections that write a new chapter of the law, and sections
   that name no law. It says whether the section makes the change the bill is for. It
   goes by `llm/carried_proposal_guide.md`, and can only rule a match out. This is
   stricter than the check inside a proposal (`llm/same_proposal_guide.md`), where the
   same subject is enough.
9. **Anything else is no match.** That goes for 60% to 79% of the words, and for
   anything AI is unsure of. Nobody is told, and it goes on nobody's list.

**What differs.** The fixed rule lists the dates and amounts. The sentences on other
differences are by AI, which wrote them in round 12 as it judged each match. A new match
that the rule settles has no such sentence.

**A bill read for one issue is kept to it.** The economic development bill was read for
housing. A bill shows as part of it only if one of its sections matches a housing
section.

A person can rule a match out as well. No person has checked any of them yet, and the
pages say so.

**What it misses:** a proposal written in other words, or a short one with many
changes. H.2347, on apartments on religious groups' land, is 73% the same as the
House's section on it, so it isn't a match. The pages say "No earlier bill found", and
never that there was none.

Seven real cases are kept as tests, with the words of the bills
(`omnibus/cases.test.ts`). If one fails, the rule is wrong, not the test.

## What the files hold

| File                                           | What it has                                                                     | Who writes it       |
| ---------------------------------------------- | ------------------------------------------------------------------------------- | ------------------- |
| `functions/src/shared/omnibus/194/carriers.ts` | The bills that carry others: each version, and the final text when there is one | A person            |
| `functions/src/shared/omnibus/194/inside.ts`   | The proposals read from a carrier's own text, with their sections and addresses | AI, two readers     |
| `functions/src/shared/omnibus/194/carried.ts`  | The matches                                                                     | `yarn omnibus save` |
| `scripts/omnibus/194/ai.tsv`                   | AI's answer on each section it read, why, and what differs                      | AI                  |
| `scripts/omnibus/194/people.txt`               | What a person said of a match. **Only what a person said they checked**         | A person            |

## To look for matches

```bash
yarn omnibus find 194 --out /tmp/omnibus
```

reads the session's bills and compares them. It takes about a minute, and writes only
to that folder. It also says how many were close, with 10 picked at random. Matches that AI has to read, and hasn't yet, are in `to-judge.txt`. An
AI agent answers as the guide says, and its answers go in `ai.tsv`. Then

```bash
yarn omnibus save 194 --out /tmp/omnibus
```

writes `carried.ts`, with the dates and amounts that differ.

**When there is a new version, or a final one,** add its number to `carriers.ts`, with
the day it was compared, and run both again. Until the final text has been compared,
the pages say that it hasn't.

## What is one proposal

The same as everywhere: one subject. A part of a carrier that does two things is two
proposals. "Zoning boards" was one in December 2026, and is two now: the House part
trains board members, and the Senate part sets deadlines for hearings. Two AI readers
read all 21 parts on housing. They agreed on which to split: four, which made 29.

## Where a proposal's page is

- **It has a bill of its own** if everything that some bill does belongs to that
  proposal. The omnibus page then links to that bill's page. S.2002 is one, on saving
  for a first home.
- **It has none** if every bill that carries it holds other proposals too, even if it
  was introduced before. Its page is then at an address made from its name:
  `/issues/194/proposals/housing-appeals-committee`. Who sits on the Housing Appeals
  Committee was in S.993 and S.2835, which both hold several other proposals.
- **If a bill of its own turns up later,** add its number to `own` in `inside.ts`. The
  proposal keeps its page and its address, and the bill's number leads there.

Never change a `key` in `inside.ts`, or take one out. People have the link. A test
holds the list.

## What the pages say

| Page                                                   | What it has                                                                                                                                                                                                                                          |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A proposal's, at the top                               | What happened to it in each bill that carries it, such as "Became law on Nov 25, 2025, as part of the supplemental budget, H.4761", how many of its sections are there, and both texts side by side. Each bill's own status is under that, unchanged |
| An omnibus proposal's, `/issues/194/omnibus/{address}` | Each proposal in it, whether it was introduced before, and which version has it                                                                                                                                                                      |
| A proposal's with no bill of its own                   | The bills that carry it, and how the House and Senate versions differ. Testimony goes on the bill that carries it                                                                                                                                    |
| A sub-issue's                                          | The proposals inside omnibus proposals that are associated with it                                                                                                                                                                                   |
| An issue's                                             | The omnibus proposals read for it                                                                                                                                                                                                                    |

"Part of this became law: 3 of 17 sections" is counted from the proposal's bill that
has the most of its own sections there. If the Governor vetoed part of a bill, the page
says so, and that MAPLE hasn't checked which part.

## Alerts (built, and off everywhere)

`functions/src/subIssues/tellCarriedFollowers.ts` runs once a day, after the job that
keeps followers up to date. It goes by the bills in `carriers.ts`, whatever kind they
are, and not by whether one is called an omnibus proposal.

- **What is news:** a bill that carries a proposal was posted, passed its chamber, was
  agreed on by both, or became law, or its final version leaves the proposal out. Only
  the latest of these is told, and for 14 days: from the day it happened, or from the
  day its text was compared if that is later. For a bill that became law, nobody is told
  until its final text has been compared.
- **Who hears:** people who follow the proposal, and people who follow a sub-issue it is
  associated with. One alert covers one thing that happened to one bill, with every
  proposal in it that the reader follows either way. So nobody hears the same news twice.
  Someone who follows only a single bill isn't told.
- **What it says:** what happened, how much of the proposal is there ("10 of 16
  sections"), what differs, and where that comes from. An alert names five proposals at
  most, and links to the page with the rest.
- **Nobody checks an alert before it goes out.** Until a person has checked the match,
  it says "Found by comparing the bills' texts. Not checked by a person yet", with a link
  to report a mistake. One that AI read from the bill says that instead.
- **If a person rules a match out later**, everyone whose alert told of it gets a short
  correction. To do that, add a line with `no` and the reason to `people.txt`, then run
  `yarn omnibus save`. For a proposal with no bill of its own, write its address, such as
  `zoning-board-training`, where the bill's number goes, and take the text out of
  `inside.ts` too. If the alert and its correction would be in the same email, neither is.
- **Timing** is that of MAPLE's other news: in the newsfeed the same day, and in the
  email each reader chose.

It needs `ISSUE_UPDATES` and `OMNIBUS` on the server, and an index on `notification.refs`
(`firestore.indexes.json`) for the corrections.

## When a carrier ends

The pages read its end from the Legislature's record each time they are drawn:

- **Signed:** nothing has to be run, if the final text has been compared.
- **The session ends first:** the pages say so from the day after. If the bill reached
  the Governor just before the end, they wait the 10 days a signature can take.

**The economic development bill** was still with its conference committee on January 2,
2027, three days before the session ends. If a final text comes, compare it as above.
The daily copy of bills reads the newest session only. If the 2027–2028 session is
added first, a late signature won't reach MAPLE by itself.

## The switch

`omnibusProposals` in `components/featureFlags.ts` turns the pages on. It is on in
development and on previews, and off on the live site. `OMNIBUS` turns the alerts on. It
is off everywhere. **On the live site the two go on together** (decided January 2027): a
proposal with no bill of its own tells its followers that they will hear how it ends.

## A proposal for the next session (not built)

When a proposal is filed again, its page could say: "Last session, this was in
the economic development bill, sections 41 and 48 of the House version. It was
left out of the final version."

**How MAPLE would know it is the same proposal.** In this order:

1. **The bill says so.** The printed copy of a refiled bill often has a line
   such as "Similar matter filed in previous session. See Senate, No. 880 of
   2023-2024." That one is on S.998. The line is part of the official record. In
   a sample of 12 printed bills from this session, 3 had it. The text MAPLE
   stores leaves it out for nearly every bill, so MAPLE would have to read the
   printed copies, which it can already do for other bills.
2. **The texts are nearly the same.** The comparison above, run between the two
   sessions' bills, finds the rest. These would be possible matches, checked by a
   person in the same way.
3. **The same title is not enough.** Different bills often share one.

**What the page would say.** It would use only matches a person confirmed last
session, and only once that bill had ended. It would link to last session's
proposal and to the page of the bill that carried it, which both stay up. It would say
"last session" and never suggest that the same will happen again.

**Who is told.** People who followed the proposal last session are told that it was
filed again, once a person confirms it is the same proposal (decided December
2026). Not before that, and not by the title or the texts alone. It would be one
notice, in the newsfeed and the email digest, with a link to the new proposal.
They would not follow the new one by themselves: the notice would ask.

**What it would need**

- a file for the pairs of bills between two sessions, in the same form as this
  one, saying where each pair came from and who checked it
- a step that reads the line from printed bills when a session's bills arrive
- one more line in the box at the top of the proposal's page
- one more kind of notice, sent once for each confirmed pair

**When.** After the new session is added to MAPLE and its bills have numbers.
One thing needs a decision first: whether pairs that rest on the official line can
show on a page without a person's check. No notice goes out without one.
