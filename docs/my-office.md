# My office

`/my-office` is one page of tools for a legislator's account. It takes the place
of the "Tools for your office" panel on the page the legislator claimed. The
switch is `myOffice` in `components/featureFlags.ts`: on in development, off in
test and in production. Where it is off the page is not found, the menu has no
link to it, and the old panel is still there.

## Who can open it

Only an account whose claim to a legislator's page was approved
(`docs/legislator-signup.md`). The server decides, not the page: the page asks
`/api/my-office` first and shows nothing of an office until it answers. The
server checks that the account's role is `legislator` in its sign-in token, which
only MAPLE's own server can set, and that its profile has the same role and
names the legislator, which the account can't change itself.

Anyone else sees what the page is for and how to claim one. An account still
waiting for the office's answer is told so.

The page says "Only your account can open this page." It promises nothing about
privacy or confidentiality, because what is public and what is not is undecided.

Who can use the brief and the chat elsewhere on the site hasn't changed: anyone
signed in.

## The tabs

| Tab        | Address                                                                 | Needs             |
| ---------- | ----------------------------------------------------------------------- | ----------------- |
| Research   | `/my-office/research`, and `/my-office/research/194/H3121` for one bill | `legislatorBrief` |
| Past bills | `/my-office/past-bills`                                                 | Nothing more      |
| Ask MAPLE  | `/my-office/ask-maple/new`, and one address for each conversation       | `askMaple`        |

A tab whose tool is switched off isn't shown. The tabs are links, so they work by
keyboard and the browser's Back button.

- **Research** lists the bills the member filed, newest number first, and finds
  others by number or by words in the site's own bill search. The brief is the
  one at `/brief/...`, opened inside the page.
- **Past bills** lists the bills the member filed in the 2025–2026 session that
  did not become law, the furthest along first: how each ended, the day of its last
  action, its page and its brief. More below.
- **Ask MAPLE** is the site's own chat, inside the page. "Ask a follow-up" on a
  brief opens it with the bill already named. A conversation started here is also
  at `/chat`, as before.

Nothing new is stored for an office: no notes, lists or searches. Conversations
are kept as they already were for anyone who uses the chat.

Every section AI wrote is labeled, links to its sources, and says that no person
has checked it.

## How Past bills reads the record

- **How a bill ended** comes from the shared rules in
  `functions/src/shared/stands.ts`, read from every number the proposal has.
  Until the session is over the page says when it ends, and that things can still
  change.
- **A bill that went on under another number** says so, with a link: "Went on as
  S.2945". Where the record didn't send it on, but a bill with the same title got
  further, it says "Went further as" and how this number ended by itself.
- **A proposal is listed once** when the member's own bill moved to a new number:
  under the last number, with "Also numbered" for the others. That covers a new draft
  in its place, and two of their bills with the same title. Two of their bills with
  different titles stay two, even where a committee took them up together.
- **One that became law under another number** is in a list of its own at the end,
  which says MAPLE hasn't checked how much of the bill is in the law.
- **Left out:** orders, resolutions and amendments, which aren't bills.
- **Which session:** the newest one that is over or, until one is, the one now
  closing (`pastSession`). When the new session is added, this stays on 2025–2026.
- The tab is hidden if the member filed nothing. After a change of session it shows
  only if the member's code and name are the same in both, since a code can pass to
  someone else.
- No count, rate or comparison, no filing deadline, and nothing is saved.

## When the brief or the chat can't answer

Both are written by a separate service that the site calls. A copy of the site
that wasn't told where the service is, such as a fork's preview, now says so
instead of "couldn't be built just now". It needs two settings on the server,
described in `infra/gcp/ask-maple/README.md`: `CHAT_AGENT_URL` and
`AGENT_SERVICE_TOKEN`. Whoever holds the second one can act as any user of that
service, so it belongs only in the host's own settings.

## Proposed, not built

### Has this been tried?, and older sessions

The member's own bills of 2025–2026 are built (Past bills, above). The rest belongs
to the separate project on past sessions.

**What it would show.** A search of past bills by number or words, with how each
one ended, and the member's own bills of earlier sessions.

**What the data supports.** MAPLE's development copy has bills from six sessions,
in the site's own search already:

| Session   | Bills |
| --------- | ----- |
| 2015–2016 | 7,300 |
| 2017–2018 | 7,733 |
| 2019–2020 | 8,253 |
| 2021–2022 | 8,644 |
| 2023–2024 | 8,184 |
| 2025–2026 | 9,072 |

In a sample of 300 bills from each of the last five sessions, every one had its
history of actions, and about 99 in 100 named the sponsor and had their text. So:

- _Their own bills_ is well supported. The member's list and every history are
  there, and the site already reads "how it ended" from a history, for the issue
  pages.
- _Has this been tried?_ is well supported as a search of titles, numbers and
  summaries. Only 131 of the 300 sampled bills from 2021–2022 have a summary, so
  that session is found mostly by title.
- _"This bill was filed before as..."_ is not supported yet. The Legislature
  doesn't link a bill to its earlier versions. Its list of similar bills was
  missing from the 2021–2022 and 2023–2024 samples. Matching by title would make
  mistakes, so it needs a check by a person or a careful trial first.
- _A member's record over several sessions_ is partly supported: 177 of 206
  members have the same code in the 2023–2024 list, and 146 in the 2021–2022 one.
  Most of the rest are probably new members, but nobody has checked.

Some past sessions were last copied before the final weeks of action were
posted. The 2021–2022 copy is from January 20, 2023 and the 2023–2024 copy is
from January 27, 2025, in the bills sampled. Laws signed late should be compared
with the Legislature's site before we say how a bill ended.

**Work.** Medium for the search, mostly for reading the endings of older sessions correctly and
testing them against the official record. Linking a bill to its earlier versions
is a project of its own.

**Rules it must keep.** No success rate, count of wins or ranking. A bill that
was folded into another isn't called dead.

### This week

**What it would show.** The member's committees, and each one's coming hearings
with the bills on the agenda.

**What the data supports.** The member's committees and the hearings are in
MAPLE now, and the legislator's page already lists coming hearings for them. In
a new session both start empty: committees are named some weeks after it opens.
The tab should stay hidden until the member has a committee with a hearing ahead,
because a tab shows only when it has something real in it.

**Work.** Small, once the new session is added.

## Waiting for May–June

- **Hearing prep.** A page for each hearing with the bills, briefs and testimony.
- **My district.** What people in the district say and file.
- **Other states.** Similar laws and bills elsewhere.
- **Notes and lists.** These would store something new for an office, so what is
  public and what is private has to be decided first. A new law makes many
  legislative records public from January 2027.

## Facts to keep right

- No "work session" tab. Massachusetts committees vote by roll call or electronic
  poll (Joint Rule 1D).
- If a filing deadline is ever shown, it comes from Joint Rule 12 of that
  session, with a link to the rule. Under the 2025–2026 rules, the one for 2027
  would be 5 p.m. on Friday, January 15. It isn't shown now.
- Transcripts label voices, not people. Never guess a speaker's name or side.
- No scores or rankings of legislators, and no drafting of bill text.
