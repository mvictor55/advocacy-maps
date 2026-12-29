# Proposals inside bigger bills

A proposal that never gets its own vote can still become law as a section of a
budget, a bond bill or an economic development bill. These pages show where that
may have happened, and what became of it.

The first bill is the 2025–2026 economic development bill (H.5576 and S.3228),
read for housing. The second, to prove that the steps work on another bill, is
the supplemental budget for fiscal year 2025 (H.4615 and S.2670), which became
Chapter 73 of the Acts of 2025.

## What a match is

A match says that two texts are alike. It never says that a section came from a
bill, and it never changes a proposal's status.

The comparison looks at the words and at the section of law each text would
change. It decides alone. AI writes the short summaries and has no part in
deciding.

| Label                 | What it takes                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Shares wording with" | At least 50 of the same words, 20 of them in a row, making up a quarter of either section. A short section needs fewer if nearly all of it is there.                |
| "Similar to"          | At least 25 of the same words, 12 of them in a row. Also, either both change the same section of law, or the shared words are 15 percent of the proposal's section. |
| Doesn't count         | Words that many bills use, words already in the law being changed, sections that only say when others take effect, and the usual wording that borrows money.        |

**What it gets wrong.** It can miss a proposal that was rewritten from the start.
It can also find one that only sounds alike. H.934 and Senate section 50 of the
supplemental budget share 106 words of standard legal wording and do different
things. That is why a person has to check every match.

## Where a match shows

| Place                              | What it has                                                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| A proposal's page                  | "Also in a bigger bill": the version and section, what is different, the shared words, and links to both texts                |
| An issue's page, or one part of it | A short list of its proposals that are in a bigger bill                                                                       |
| One page for each bill and issue   | "What the economic development bill would do to housing", with the House beside the Senate, whether or not a proposal matches |
| The review page                    | Every match, numbered, with both texts side by side and the shared words marked                                               |

The review page is at `/issues/194/bigger-bills/review`. It works in development
only, and nothing on the site links to it.

## Checking a match

1. Open the review page and compare the two texts.
2. Answer with the numbers: "1 yes, 2 no". For a match with several places, name
   the ones that are different: "3 yes, except 3c".
3. A developer writes the answer beside each place, in the bill's file under
   `functions/src/shared/biggerBills/194/`:
   `checked: { holds: true, by: "Name", on: "2026-12-30" }`.
4. If only some of a match's places are confirmed, its summary is rewritten to
   cover those alone.

A "no" stays in the file with `holds: false`, so that the same match isn't
offered again. It shows nowhere. AI must never fill in this line.

## Adding a bigger bill

1. **Find the matches.** This reads every bill of the session and today's law,
   and writes only to the folder you name:

   ```bash
   yarn bigger-bills find 194 H5576 S3228 --out /tmp/bigger-bills
   ```

2. **Write the file.** Copy one of the files in
   `functions/src/shared/biggerBills/194/`, give the bill a name and an address,
   and add the matches with `checked: null`. Add the file to `BIGGER_BILLS` in
   `index.ts`. Never use a match's number twice.
3. **Read both versions for an issue**, and list everything they would do about
   it, with sections. Include the changes that match no proposal.
4. **Check the file against the texts.** Every section number and shared passage
   has to be found in both:

   ```bash
   yarn bigger-bills check --out /tmp/bigger-bills
   ```

The code has no list of kinds of bill and no fixed session. A bill in a later
session gets a folder for that session.

## When the bigger bill ends

The Legislature's record says whether the bill became law, became law with parts
vetoed, or died with its session. Until one of those has happened, the pages say
that it isn't decided.

What became of each proposal comes from the final text. When there is one:

1. Run `find` again with the final bill:

   ```bash
   yarn bigger-bills find 194 H4615 S2670 --final H4761 --out /tmp/bigger-bills
   ```

2. Put its number in `final`, the day in `compared`, and each place's result in
   its own `final`: the same, changed, or left out.
3. Run `check` again.

If the bill has become law and nobody has done this yet, the pages say that the
final text hasn't been compared. If the Governor vetoed parts of it, they say so,
and that MAPLE hasn't checked whether a proposal's section was one of them.

## Notices

A person who follows a proposal gets two notices at most, in the newsfeed and in
the email digest:

- one when a person confirms that the proposal is in a bigger bill
- one when that bill ends, saying what became of the proposal

Nothing goes out for a match nobody has confirmed. A match confirmed after the
bill ended gets the second notice alone. When a bill becomes law, the second
notice waits until the final text has been compared. Each notice is given for 14
days, so someone who follows the proposal later isn't sent old news.

They are sent by the daily job (`tellBiggerBillFollowers.ts`).

## The switches

| Switch                                        | What it does                                  | Development | Test                       | Live site |
| --------------------------------------------- | --------------------------------------------- | ----------- | -------------------------- | --------- |
| `biggerBills` in `components/featureFlags.ts` | The pages                                     | On          | Off                        | Off       |
| `BIGGER_BILLS` in `functions/.env.<project>`  | The notices. `ISSUE_UPDATES` has to be on too | On          | Uses development's setting | Off       |

Even with the pages on, anywhere but development shows confirmed matches only.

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
proposal and to the bigger bill's page, which both stay up. It would say
"last session" and never suggest that the same will happen again.

**What it would need**

- a file for the pairs of bills between two sessions, in the same form as this
  one, saying where each pair came from and who checked it
- a step that reads the line from printed bills when a session's bills arrive
- one more line in the "Also in a bigger bill" section

**When.** After the new session is added to MAPLE and its bills have numbers.
Two things need a decision first: whether people who followed a proposal last
session should be told that it was filed again, and whether pairs that rest on
the official line can show without a person's check.
