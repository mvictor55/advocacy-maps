# Legislator sign-up

A legislator, or someone on their staff, can sign up for an account that manages the
legislator's page: adding to it and posting testimony in the legislator's name. The
Legislator card in the sign-up dialog shows while the `legislators` feature flag is on.

## Who gets a page

1. The person signs up with a State House address (`@mahouse.gov` or `@masenate.gov`),
   picks a legislator of the current session, and verifies the address. Both the dialog
   and `finishSignupV2` check the address. The account is a `pendingLegislator`: private,
   and with no say over the page.
2. If the address is the legislator's own official one, the page is theirs right away.
3. Otherwise MAPLE emails a link to the legislator's official address (`EmailAddress` on
   the member, from the Legislature). Whoever has that inbox opens it and says yes or no,
   with no account needed. The person who asked is emailed the answer.
4. With no State House address on file, or after five links with no answer, an admin
   approves the account by hand.

A page has one account. A second one that asks is told so, and an admin can take the
page back (Admin > Profiles) to free it.

An approved account is a `legislator`: public, under the legislator's official name. If
the page is taken back or turned down, it becomes an ordinary private `user` again.

## Where it lives

|                                   |                                                                              |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `functions/src/legislatorClaims/` | The rules, the emails and the three callables                                |
| `components/legislatorClaim/`     | The banner that follows a request, and the link's page (`/legislator-claim`) |
| `pages/api/users/[uid].ts`        | An admin's approval or removal                                               |

| Document                          |                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `/profiles/{uid}.memberId`        | Whose page the account asked for or has. Set only by the server; `firestore.rules` stops users changing it |
| `/legislatorClaims/{member code}` | The account that has the page, and how it was approved                                                     |
| `/legislatorClaimRequests/{uid}`  | The link waiting for an answer                                                                             |

Clients can't read the last two.

## The link

- It lasts seven days. A new one replaces the last, 10 minutes apart at the soonest.
- Only a hash of its secret is stored. The secret follows the `#`, so it isn't sent to
  the web server, and the page takes it out of the address bar.
- Opening it changes nothing, since mail scanners open links too. The page's buttons do.

## Trying it on dev

Outside production, every email goes to `LETTER_TEST_RECIPIENT` rather than to a
legislator, with the real recipient in the subject. `CLAIM_FROM` changes the sender.

Deploy the functions and `firestore.rules` along with the website: the page shows only
accounts with the `legislator` role, and the new dialog needs the new `finishSignupV2`.
