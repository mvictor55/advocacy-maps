# MAPLE 3.0, round 9

All six parts are done and on the `maple-3` branch of the fork. 3.0 is now frozen:
only fixes from here. Nothing was deployed, no database was written to, and no
email was sent to anyone. The team's main code hadn't moved, so there was nothing
to merge.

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
It has 53 hearings and 139 proposals, which matches your rough count. 70 rows name
the sorting rule that put the proposal there. The three columns for a person are
empty, and nothing was moved.

**3. The bigger-bill work is paused.** The note on H.4411 now says that AI compared
the two texts and no person has confirmed it. No other note claims a person's check.

**4. My office has a "Past bills" tab.** These are Senator Feeney's public bills,
shown in a test copy. That office has no part in this and may have no account.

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
  no internet: publishing, a co-sign with a note, the co-sign total, an edit, and an
  unclear notice. An account with an unverified email was refused. With the switch
  off, the form is as it was.
- **Automated tests cover every case you listed.** All five checks pass: 2,071 website
  tests and 789 server tests. Another 22 run the real sending job against a local
  test database.

**What I couldn't test:** the preview while signed in, My office with a real office's
account, a real email leaving MAPLE, and how it copes with a real flood. The
preview's bot check turns my browser away, so I looked at my own copy of the site.

## Hearing notices: the number that matters

You asked me to use the notice text MAPLE has stored. **That text almost never says
where to send testimony.** It is usually just the topic. The full notice is only on
the Legislature's website, so I read those pages too. Of the 360 hearings that list
bills:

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

So until MAPLE keeps the full notice, nearly every committee email would be "not
sent", with the notice and instructions shown instead. The emails to people's own
legislators don't depend on this.

## Before testimony emails can be tried

1. Someone reads the wording and the sending rule.
2. The team deploys the database rules and two server functions to development.
3. They turn on the server switch there, check the test address, then the page switch.
4. They decide about keeping the full notice.
5. Before the live site, someone asks committee staff if they accept these emails.

## Questions for you

1. **Should MAPLE's daily copy of hearings keep the full notice?** I'd say yes. It
   changes what the team's job saves, so I didn't build it.
2. **Should MAPLE ask people for a phone number or address when a notice wants one?**
   It could open up to 80 more hearings. For now MAPLE doesn't send, and says why.
3. **If an author edits testimony and doesn't approve a new email to the committee,
   should the co-sign total still go?** For now it doesn't, and the author is told.
4. **Is three hours before the hearing or deadline right for the co-sign total?**
   That is what I used. An email counts as urgent within 24 hours.
5. **"Withdraw" today means a moderator removes the testimony on request.** Authors
   can't do it themselves. Is that enough? I stop the email when it is removed.
6. **You asked for scheduled votes to go first. MAPLE has no list of them.** The rule
   allows for votes, but only hearings and deadlines can trigger it today.
7. **Three proposals look misplaced by our own rules.** H.1166 (rental cars) is in
   Transportation, and the rule points to Consumers. H.735 and S.392 (food literacy)
   are under school meals, and the rule points to what schools teach. I moved nothing.
8. **S.3331 isn't sorted into any part of an issue.** It is shown as not sorted yet.
9. **Still open from round 8: which bigger-bill matches do you confirm?** The numbers
   were blank in your message. None is marked confirmed.
