# MAPLE 3.0, round 9

All six parts are done and on the `maple-3` branch of the fork. 3.0 is now frozen:
only fixes from here. Nothing was deployed, no database was written to, and no
email was sent to anyone. The team's main code hadn't moved, so there was nothing
to merge.

## Since this report

Its questions were answered, and these changes followed. The sections below are
updated to match.

- **The full hearing notice is kept in a new field.** Built, not deployed.
- **The co-sign emails are gone.** Each committee gets one summary before a hearing.
  [How it works](testimony-emails.md#the-summary-for-the-committee).
- **An email still waiting is dropped if its author edits the testimony.** They are
  told, and asked to approve the new one. They are also told that a sent email can't
  be taken back.
- **Votes are out of the published sending rule.**
- **H.1166, H.735 and S.392 stay where they are,** and the sorting rules now say why.
  Three more rows of the review list name a rule, 73 in all.
- **S.3331 is under Environment, "Drinking water."**
- **Past bills lists a proposal once** when the member's own bill moved to a new
  number. The pictures now show a made-up legislator.

## What changed

**1. Every issue has the Housing and Taxes layout.** All 27 show what comes from the
Legislature's record and what MAPLE added.
[Courts](https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app/issues/194/courts)
is the largest and
[Public health](https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app/issues/194/public-health)
had the double. S.1612 is listed once. A few other proposals were doubled the same
way, in Courts, Schools, Consumers, Colleges and Technology. They are fixed too.

**2. The hearing review list is ready:**
[`hearing-review-list.csv`](https://github.com/mvictor55/advocacy-maps/blob/maple-3/docs/hearing-review-list.csv).
It has 53 hearings and 139 proposals, which matches your rough count. 73 rows name
the sorting rule that put the proposal there. The three columns for a person are
empty, and nothing was moved.

**3. The work on proposals inside other bills is paused.** The note on H.4411 now says that AI compared
the two texts and no person has confirmed it. No other note claims a person's check.

**4. My office has a "Past bills" tab.** The pictures are from a
test copy, with a made-up legislator and made-up bills.

![Past bills on a computer](images/my-office-past-bills.png)

[On a phone](images/my-office-past-bills-phone.png)

**5. MAPLE can send testimony emails, switched off everywhere.** The author reads the
exact emails, turns either off, and sees where each one is.
[How it works, with the sending rule in plain words](testimony-emails.md).

![The emails, in a test copy with made-up people](images/testimony-emails.png)

[On a phone, with a notice MAPLE can't use](images/testimony-emails-phone.png)

To see it on the preview, sign in and open
[H.1166 with the switch in the address](https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app/submit-testimony?billId=H1166&court=194&step=position&testimonyEmails=enabled).
The last step says it is a test and nothing will be sent. Stop before "Publish":
that button still posts real testimony to the development site. This session's
hearings are over, so the committee's part will say so. The pictures show the rest.

**6. The team's guide:** [`maple-3-guide.md`](maple-3-guide.md). It runs over a page
because there are 29 switches to list.

## What I tested

- **All 27 issues, at computer and phone width.** Groups add up to the total, each
  proposal is counted once, and nothing runs off the side. The new session's 27 pages
  add up too, at computer width, with last session's bills standing in.
- **Speed.** The time for the server to answer, before and after:

  | Issue            | Proposals | Before      | After       |
  | ---------------- | --------: | ----------- | ----------- |
  | Courts           |       671 | 1.9 seconds | 1.8 seconds |
  | Public employees |       600 | 1.3         | 1.2         |
  | Taxes            |       474 | 1.4         | 1.3         |
  | Public health    |       421 | 1.4         | 1.3         |
  | Transportation   |       400 | 1.0         | 1.0         |

  Drawing the page on a slow phone took no longer either.

- **Past bills,** with three members' real records.
- **Testimony emails, from start to finish,** on a sealed copy with made-up people and
  no internet: publishing, a co-sign with a note, the summary for the committee, an
  edit while an email was waiting, and an unclear notice. An account with an unverified email was refused. With the switch
  off, the form is as it was.
- **Automated tests cover every case you listed.** All five checks pass: 2,077 website
  tests and 803 server tests. Another 23 run the real sending job against a local
  test database.

**What I couldn't test:** the preview while signed in, My office with a real office's
account, a real email leaving MAPLE, and how it copes with a real flood. The
preview's bot check turns my browser away, so I looked at my own copy of the site.

## Hearing notices: the number that matters

**The notice text MAPLE had stored almost never says where to send testimony.** It is
usually just the topic. The full notice is on the Legislature's website, so I read
those pages too. Of the 360 hearings that list bills:

|                                           | MAPLE's copy | The Legislature's page |
| ----------------------------------------- | -----------: | ---------------------: |
| **Clear address MAPLE can use**           |        **2** |                **224** |
| Asks for a phone number or street address |            0 |                     80 |
| Wants testimony as an attached file       |            0 |                     39 |
| Takes email, but no address in the text   |            0 |                      9 |
| No instructions                           |          358 |                      3 |
| Unclear deadline                          |            0 |                      2 |
| A subject line MAPLE can't write          |            0 |                      1 |
| Page not found                            |            – |                      2 |

MAPLE's copy now keeps the full notice, once the team deploys that. Until then nearly
every committee email would be "not sent", with the notice and instructions shown
instead. The emails to people's own legislators don't depend on this.

## Before testimony emails can be tried

1. Someone reads the wording and the sending rule.
2. The team deploys the database rules and four server functions to development.
3. They turn on the server switch there, check the test address, then the page switch.
4. Before the live site, someone asks committee staff if they accept these emails, and
   if they want the summary.

## One thing in the Legislature's own record

Its history of S.3249 (Newton pension bonds) says it is a new draft of S.3094
(Foxborough liquor licenses). It should say S.3092. So MAPLE's issue pages treat the
two as one proposal. Nothing was changed for it.
