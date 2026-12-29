# Proposals inside bigger bills

**This work is paused (December 2026).** Connecting proposals to budget, bond and
economic development bills is a separate project that MAPLE will come back to.
Until then, don't add bills, issues or matches. The pages stay off on the live
site.

- **Finished:** the comparison, the pages, the review page, the notices, and what
  the pages say once a bill ends. Two bills are in: the economic development bill,
  read for housing (21 possible matches), and the supplemental budget for 2025
  (5).
- **Open:** no person has confirmed any match, or any pair listed as "looked at,
  and not matches". So nothing shows outside development, and no notice goes out.
  The economic development bill had no final text when this was written.
- **Still to do if that bill ends:** the steps in "The economic development bill"
  below.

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

A person can add a match the comparison missed. It is marked `added: true`, is
always "similar", and carries a `note` saying what is alike. S.981 is one.

**Whose summary it is.** Each summary names the bill it was written from
(`summarizes`), and the page says so: "As H.2347". When another bill carries the
proposal now, `now` says how that one's terms differ, and the page says which bill
it is. A place can have a `note` too, for a difference that a reader should know.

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
offered again. A whole match that is a "no" goes in `lookedAt`, with the reason
and whether a person or AI decided it, and is listed at the end of the bill on the review page. Neither shows to readers. AI must never fill in this line.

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

4. Read the final text beside each summary, and write what it does about the
   issue as a whole.
5. Run the five checks in `AGENTS.md`, and push.

If the bill has become law and nobody has done this yet, the pages say that the
final text hasn't been compared. If the Governor vetoed parts of it, they say so,
and that MAPLE hasn't checked whether a proposal's section was one of them.

### The economic development bill (H.5576 and S.3228)

On December 29, 2026 it was still with the conference committee.

**If it gets a final text.** This can be done as soon as the text is on the
Legislature's site, before the Governor signs:

1. Run this, with the final bill's number in place of `H0000`:

   ```bash
   yarn bigger-bills find 194 H5576 S3228 --final H0000 --out /tmp/bigger-bills
   ```

2. Fill in `functions/src/shared/biggerBills/194/economicDevelopment.ts` as in
   steps 2 to 4 above.
3. Run this, then the five checks:

   ```bash
   yarn bigger-bills check --out /tmp/bigger-bills
   ```

Nothing has to be run when the Governor signs. The pages read that from the
record.

**If the session ends on January 5 without one.** Nothing has to be run. From
January 6 the pages say that the session ended before the bill became law. Open
the bill's history on the Legislature's site that day, to be sure its last actions
reached MAPLE. The record can be a day or two late.

**If a final text reaches the Governor just before the end.** The Governor has 10
days to sign, so the pages go on saying it isn't law yet until January 18. Then
they go by the record.

**Keep the old session's bills up to date until then.** The daily copy of bills
reads the newest session only. If the 2027–2028 session is added before this is
settled, a late signing won't reach MAPLE by itself.

## Notices

A person who follows a proposal gets two notices at most, in the newsfeed and in
the email digest:

- one when a person confirms that the proposal is in a bigger bill
- one when that bill ends, saying what became of the proposal

Nothing goes out for a match nobody has confirmed, and nothing for one that is only
"similar", even once it is confirmed. That one shows on the page alone. A match confirmed after the
bill ended gets the second notice alone. When a bill becomes law, the second
notice waits until the final text has been compared. Each notice is given for 14
days, so someone who follows the proposal later isn't sent old news.

They are sent by the daily job (`tellBiggerBillFollowers.ts`).

## The switches

| Switch                                        | What it does                                  | Development | Test                       | Live site |
| --------------------------------------------- | --------------------------------------------- | ----------- | -------------------------- | --------- |
| `biggerBills` in `components/featureFlags.ts` | The pages                                     | On          | Off                        | Off       |
| `BIGGER_BILLS` in `functions/.env.<project>`  | The notices. `ISSUE_UPDATES` has to be on too | On          | Uses development's setting | Off       |

Even with the pages on, anywhere but development shows confirmed matches only. That
includes confirmed "similar" ones, labeled "Similar to" (decided December 2026).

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

**Who is told.** People who followed the proposal last session are told that it was
filed again, once a person confirms it is the same proposal (decided December
2026). Not before that, and not by the title or the texts alone. It would be one
notice, in the newsfeed and the email digest, with a link to the new proposal.
They would not follow the new one by themselves: the notice would ask.

**What it would need**

- a file for the pairs of bills between two sessions, in the same form as this
  one, saying where each pair came from and who checked it
- a step that reads the line from printed bills when a session's bills arrive
- one more line in the "Also in a bigger bill" section
- one more kind of notice, sent once for each confirmed pair

**When.** After the new session is added to MAPLE and its bills have numbers.
One thing needs a decision first: whether pairs that rest on the official line can
show on a page without a person's check. No notice goes out without one.
