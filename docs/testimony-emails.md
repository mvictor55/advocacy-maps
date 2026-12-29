# Testimony emails

MAPLE can email testimony on a bill for its author: one email to their own
representative and senator, and a separate one to the committee. It replaces
opening the author's own email program. Conference letters and ballot questions
work as they did.

**It is switched off everywhere, development included, and its server code has
not been deployed.** No person has reviewed how it reads hearing notices.

![The emails as their author reads them, in a test copy with made-up people](images/testimony-emails.png)

## The two switches

| Switch                                  | Where                                 | What it does                                                                                    |
| --------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `TESTIMONY_EMAILS`                      | `functions/.env.<project>`            | The server takes approved emails and sends them. Anything but `on`, and it takes and sends none |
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
> An email about a hearing, a deadline or a scheduled vote in the next 24 hours
> goes first, even if that is more than 20.
>
> The rule is the same for every person, every bill and every organization. Nobody
> at MAPLE picks which emails go out or when.

The numbers are in one place, `PACING` in
`functions/src/testimonyEmails/pacing.ts`. That file also has a place for an
office's own choice, which would win over the rule. Nothing sets it.

MAPLE has no list of scheduled votes. The rule would put them first, but today
only hearings and deadlines can.

## Who gets what

- **The author's own legislators** get one email, as from a constituent. Only
  those with an email address in the Legislature's record are named in it.
- **The committee** gets its own email. It never says "constituent".
- **A co-sign with a note** goes to the co-signer's own legislators. **A co-sign
  without a note** is only counted.
- **The number of co-signers** goes to the committee once, three hours before the
  hearing or the notice's deadline, whichever comes first, with the testimony as
  its author approved it. None goes if nobody co-signed, if the testimony was
  withdrawn, if it was edited and no updated email to the committee was approved,
  or if the hearing was canceled or is over.

The author reads the exact emails and can turn either off. The server writes them
again and refuses any that isn't word for word what the author read. An edit sends
nothing until the author approves an updated email, which says "(updated)". Each
email has one id, so a job that runs twice can't send it twice.

The author needs a verified email address and a name on their profile.

## The committee's address

It comes only from the hearing notice, for the bill's next hearing or, if none is
coming, its last. `functions/src/testimonyEmails/notice.ts` reads it. When it can't
be sure, MAPLE doesn't send, and shows the notice, a link to it, and how to submit
testimony yourself.

**MAPLE's copy of most notices is not the full notice.** The field it keeps
(`content.Description`) usually has only the topic. The instructions are on the
Legislature's web page for the hearing. Counted on December 29, 2026, over the 360
hearings of the 194th that list bills:

|                                              | MAPLE's copy | The Legislature's page |
| -------------------------------------------- | -----------: | ---------------------: |
| Clear address                                |            2 |                    224 |
| Asks for a phone number or street address    |            0 |                     80 |
| Wants testimony as an attached file          |            0 |                     39 |
| Takes email but gives no address in the text |            0 |                      9 |
| No instructions                              |          358 |                      3 |
| Deadline that can't be read for certain      |            0 |                      2 |
| Subject line MAPLE can't write               |            0 |                      1 |
| Page not found                               |            – |                      2 |

So as things stand almost every committee email would be "not sent". To change
that, the daily copy of hearings has to keep the full notice too. That isn't built.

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
doesn't know if it arrived or was opened, and doesn't say so.

`campaignId` is an empty place for the April pilot. Nothing writes, reads or shows
it.

## Before this can be tried

1. A person reads the wording of the emails and pages, and this rule.
2. The team deploys `firestore.rules`, then the functions `approveTestimonyEmails`
   and `sendTestimonyEmails` (every five minutes), to development.
3. They set `TESTIMONY_EMAILS=on` for development, check the test address there,
   and only then turn on `testimonyEmails` for development.
4. They decide whether to keep the full notice text. Without it, only the emails to
   a person's own legislators can really be tried.
5. Before production, someone asks committee staff whether an email from MAPLE is
   accepted as testimony. No page says that it is.
