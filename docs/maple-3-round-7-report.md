# MAPLE 3.0, round 7

Everything is on the `maple-3` branch of the fork. Nothing was deployed, no
database was written to, and nothing was sent to anyone.

## What changed

**Housing and Taxes: the record first, MAPLE's sorting on top**

- The committee a bill was sent to sets its issue, and the proposal stays on
  that issue's page. MAPLE's sorting is a second layer with its own label.
- Each proposal in a list says who heard it, when, and the committee's own topic
  in its own words. With no hearing, it says where the bill was sent.
- Each page has two groups, "Mainly about..." and "Also in another issue", and a
  filter for who heard it. Taxes has 472 proposals, and 54 of them are mainly
  about housing. Housing has 358.
- A proposal's page has two boxes, "From the Legislature" and "Where to find it
  on MAPLE". The second says that AI drafted the sorting and whether a person
  checked it, and has a link to report a wrong place.
- A bill in a new session appears under its committee's issue as "Not sorted
  yet". This was tested with a made-up bill. The session wasn't added.
- Other issues can be switched on from one list (`docs/issue-pages.md`).

**My office**

- A page for a legislator's approved account, with two tabs: Research and Ask
  MAPLE. It replaces the tools panel, which returns when the switch is off.
- It is on in development, and off in test and on the live site.
- `docs/my-office.md` has the proposals for "Past bills" and "This week", and
  what waits for May–June.

**The brief and Ask MAPLE**

- The site can now check who is signed in on a host that has no database key.
- Where the site isn't connected to the service that writes the answers, the
  brief and the chat say so.
- The AI-written parts of a brief say that no person has checked them.

## Second places to decide

`docs/also-in.md` lists 334 candidates. We suggest yes for 207 and no for 127.

| Group                                                       | Yes | No  |
| ----------------------------------------------------------- | --- | --- |
| Heard by the Revenue Committee, mainly about something else | 92  | 32  |
| Housing proposals another committee heard                   | 71  | 44  |
| New in Housing                                              | 22  | 29  |
| New in Taxes                                                | 4   | 8   |
| To a third issue                                            | 18  | 14  |

## Why the brief failed

The brief and the chat are written by a separate service. The fork's preview has
to be told where the service is and be given its password. Two things can stop
it, and both give the same message:

1. **In the code, now fixed.** With no database key on the host, the site
   couldn't confirm that anyone was signed in, and refused every request.
2. **In the settings, not fixed.** The preview needs `CHAT_AGENT_URL` and
   `AGENT_SERVICE_TOKEN`. Without them neither the brief nor Ask MAPLE can work.

We couldn't see the preview's settings or sign in there, so this comes from
the code and from tests on our own copy. The preview's new message will settle it:
"This copy of MAPLE isn't connected..." means the settings are missing.

To fix it, a MAPLE maintainer with access to the development project
(`digital-testimony-dev`) provides the two values, as in step 5 of
`infra/gcp/ask-maple/README.md`. The owner of the fork's Vercel project adds them
for Preview and redeploys. Whoever holds the password can act as any user of the
development chat, so the maintainers should decide whether a fork gets it. It
should go only into Vercel's settings.

## What was tested

- The five checks passed: 674 tests of the server code and 2,007 of the site.
- Housing, Taxes, Arts, Economy, Health care costs, Public safety and Schools
  were clicked through at phone and computer width: issue, part, proposal and
  back. No errors, and nothing ran off the side.
- My office was used on a sealed copy of the site by a made-up legislator, an
  account waiting for approval, an ordinary account and a visitor who wasn't
  signed in. The legislator got in. The server refused the others.
- There, the brief opened inside the page, the follow-up named the bill, and the
  chat answered. The service was the real program with a stand-in for the AI
  model, so this tests the connection and not the quality of the answers.
- The brief and the chat still work at their old addresses for other accounts.
- The preview's bot check turns our browser away, so nothing was clicked there.

## Speed

Fastest of five loads on the same machine, before and after this round:

| Page              | Before | Now    |
| ----------------- | ------ | ------ |
| Housing           | 1.07 s | 1.01 s |
| Taxes             | 1.00 s | 0.90 s |
| Health care costs | 0.92 s | 0.83 s |
| Public safety     | 0.92 s | 0.89 s |
| Economy           | 0.64 s | 0.63 s |
| Arts              | 0.56 s | 0.51 s |
| Schools           | 0.91 s | 0.81 s |

The differences are small enough to be chance. Housing and Taxes send about 3 KB
more.

## Known gaps

- H.5464, on Boston property sales and senior tax relief, isn't on the Taxes
  page. The Legislature's own list of the committee's bills left it out. It is a
  "yes" in `docs/also-in.md`.
- Nobody has checked MAPLE's sorting yet, and every page says so.
