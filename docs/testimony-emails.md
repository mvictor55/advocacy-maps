# Testimony emails

MAPLE can email testimony on a bill for its author: one email to their own
representative and senator, and a separate one to the committee. Before each
hearing it can also send the committee one summary of the public testimony on
every bill to be heard. It replaces opening the author's own email program.
Conference letters and ballot questions work as they did.

**It is switched off everywhere, development included, and its server code has
not been deployed.** No person has reviewed how it reads hearing notices.

![The emails as their author reads them, in a test copy with made-up people](images/testimony-emails.png)

## The two switches

| Switch                                  | Where                                 | What it does                                                                                    |
| --------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `TESTIMONY_EMAILS`                      | `functions/.env.<project>`            | The server takes and sends approved emails, and sends the summaries. Anything but `on`: neither |
| `testimonyEmails`                       | `components/featureFlags.ts`          | The pages show the emails and hand them to the server                                           |
| `testimonyEmails=enabled` in an address | Any copy where the page switch is off | The pages show as a test, say that nothing will be sent, and never call the server              |

Turn the server on first. A page that is on where the server is off tells the
author that MAPLE didn't take their emails.

Outside production every email goes to the one test address
(`LETTER_TEST_RECIPIENT`), with the author's copy left off. With no test address,
nothing is sent.

## The rule for sending, in plain words

This is written so it can be published as it is.

> MAPLE sends your emails within minutes of your approving them.
>
> If one office would get more than 20 in an hour, MAPLE spreads them out: 20 an
> hour, oldest first.
>
> An email about a hearing or a deadline in the next 24 hours goes first, even if
> that is more than 20.
>
> Before a hearing, MAPLE also sends the committee one summary of the public
> testimony on each bill. It goes at 9 a.m. on the last business day before the
> hearing, or before the deadline for testimony if that is first.
>
> If a hearing notice doesn't say clearly where to send testimony, MAPLE sends that
> committee nothing.
>
> The rule is the same for every person, every bill and every organization. Nobody
> at MAPLE picks which emails go out or when.

The numbers are in one place, `PACING` in
`functions/src/testimonyEmails/pacing.ts`. That file also has a place for an
office's own choice, which would win over the rule. Nothing sets it.

The summary doesn't count toward the 20.

## Who gets what

- **The author's own legislators** get one email, as from a constituent. Only
  those with an email address in the Legislature's record are named in it.
- **The committee** gets its own email. It never says "constituent".
- **A co-sign with a note** goes to the co-signer's own legislators. **A co-sign
  without a note** is only counted.

The author reads the exact emails and can turn either off. The page tells them
that a sent email can't be taken back. The server writes the emails again and
refuses any that isn't word for word what the author read. Each email has one id,
so a job that runs twice can't send it twice.

**An edit sends nothing by itself.** The author has to approve an email with the
new words. If those people already had one, it says "(updated)". If the old email
was still waiting, it is never sent: the author is told so before they publish the
edit and after, and asked to approve the new one.

The author needs a verified email address and a name on their profile.

## The summary for the committee

One email for each hearing, modeled on the weekly update to conferees. It comes
from MAPLE, and replies go to info@mapletestimony.org.

![A summary with made-up people and bills](images/hearing-summary-email.png)

- **What is in it:** each bill on the agenda that has public testimony on MAPLE,
  with the number for, against and neutral, each author's public name, the number
  of co-signs, and links to the testimony and the bill. Bills with none are left
  out. If no bill has any, no email goes.
- **Everyone's public testimony counts,** including that of authors who turned off
  their own email to the committee. The page tells them so while the summary is
  still to come. A co-sign is counted on the testimony it signs, not listed as its
  own.
- **When:** 9 a.m. on the last business day before the day of the hearing or of the
  notice's deadline, whichever is first. The state's legal holidays aren't business
  days. It is sent on that day only, and once for a hearing. A hearing or notice
  that changes afterwards gets no second one.
- **Where:** by the rules below, read for every bill in it. If the notice isn't
  clear for all of them, nothing goes. Where the notice gives one address for House
  bills and another for Senate bills, the same email goes to each address needed.
- **Long lists:** 50 names at most under each position on a bill, oldest first, then
  the number of others and a link. Ten bills at most in the subject line.

## The committee's address

It comes only from the hearing notice, for the bill's next hearing or, if none is
coming, its last. `functions/src/testimonyEmails/notice.ts` reads it. When it can't
be sure, MAPLE doesn't send, and shows the notice, a link to it, and how to submit
testimony yourself.

**It needs the full notice, which MAPLE's copy of hearings now keeps as `notice`.**
The field kept until now (`content.Description`) usually has only the topic. The
instructions are on the Legislature's web page for the hearing, so the job that
copies hearings (`scrapeHearings`) reads that page too. If the page can't be read,
the hearing is copied as before and the notice already kept stays. The change isn't
deployed. Once it is, it covers hearings from then on and those of the eight days
before, not older ones. Where a hearing has no `notice`, the old field is read.

Counted on December 29, 2026, over the 360 hearings of the 194th that list bills:

|                                              | The old field | The full notice |
| -------------------------------------------- | ------------: | --------------: |
| Clear address                                |             2 |             224 |
| Asks for a phone number or street address    |             0 |              80 |
| Wants testimony as an attached file          |             0 |              39 |
| Takes email but gives no address in the text |             0 |               9 |
| No instructions                              |           358 |               3 |
| Deadline that can't be read for certain      |             0 |               2 |
| Subject line MAPLE can't write               |             0 |               1 |
| Page not found                               |             – |               2 |

MAPLE doesn't ask authors for a phone number or address, so it doesn't send where a
notice wants one.

How it reads some cases:

- An address for each chamber: the one for the bill's chamber, or none.
- "Send it to A **or** B": A. "A **and** B": both.
- A deadline with a date and no time: 5 p.m. that day.
- A deadline whose weekday doesn't match its date: unclear, so nothing is sent.
- After the hearing: only if the notice gives a later deadline, or says testimony
  is taken until the bill is acted on and the bill is still with that committee.

## Records

Each approved email is a document in `testimonyEmails`, written by the server only
and readable by its author only (`firestore.rules`). Once sent it is also recorded
in `legislatorMail`, as conference letters are. The statuses are waiting, sent,
failed, and not sent with the reason. "Sent" means the mail service took it. MAPLE
doesn't know if it arrived or was opened, and doesn't say so. Summaries are recorded
in `legislatorMail` alone.

`campaignId` is an empty place for the April pilot. Nothing writes, reads or shows
it.

## Before this can be tried

1. A person reads the wording of the emails and pages, and this rule.
2. The team deploys `firestore.rules`, then the functions `scrapeHearings` (which
   keeps the full notice), `approveTestimonyEmails`, `sendTestimonyEmails` (every
   five minutes) and `sendHearingSummaries` (9 a.m. on weekdays), to development.
3. They set `TESTIMONY_EMAILS=on` for development, check the test address there,
   and only then turn on `testimonyEmails` for development.
4. Committee emails and summaries can be tried once a new hearing is posted, since
   only new ones have the full notice.
5. Before production, someone asks committee staff whether an email from MAPLE is
   accepted as testimony, and whether they want the summary. No page says that the
   emails count.
