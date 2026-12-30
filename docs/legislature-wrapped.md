# Legislature Wrapped and the law pages

A recap of the laws a session of the Legislature made, at `/wrapped/<court>` (for now, `/wrapped/194`), and a page for each law, at `/laws/<court>/<year>-<chapter>` (`/laws/194/2026-113`).

- **Wrapped** counts the session's acts by type, issue, month and place. It lists the statewide laws under their issues, and every act in a table. Readers can narrow the table with filters, a search box (which also finds bill numbers), or by selecting a bar on a chart. The filters are kept in the page's address, so a filtered view can be shared (`/wrapped/194?issue=housing`).
- **A law's page** says what the act does, when it takes effect, how it became law step by step from the first bills filed, and where it sits among the issues, sub-issues and proposals.
- **The way back.** An issue's page lists its laws. The issue catalog counts them. A proposal's page and a bill's page link to the law they became, or that the record ties them to.

All of it is behind the `legislatureWrapped` feature flag: on in development and test, off in production. The flag is checked on the server, so where it is off the pages return "not found", and the `?flag=enabled` address override that some features use does not open them.

## Where the data comes from

| Data                      | Where it lives                                                             | Source                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The session's laws        | `components/wrapped/data/194.json` (`laws`)                                | The Legislature's list of session laws (`https://malegislature.gov/api/SessionLaws/2026`), read on the date in `readOn`, and the bills' own records in Firestore |
| What a statewide law does | `components/laws/summaries/194.ts`                                         | Drafted with AI from the text of each act. Each line names the sections it comes from                                                                            |
| How a law got there       | Worked out when its page is asked for, by `components/laws/lawPath.ts`     | The histories of the bills in `numbers`, from Firestore                                                                                                          |
| Its issue and proposal    | `components/laws/places.ts`                                                | The same sorting as the issue pages ([issue pages](issue-pages.md)). MAPLE's, not the Legislature's                                                              |
| Annual budgets' sections  | `components/wrapped/data/194.json` (`budgets`)                             | The first and last outside section numbers on the state budget site for each enacted annual budget (`sectionsUrl`)                                               |
| Conference committees     | Firestore, through `loadLandingAndRail` in `components/conference/load.ts` | The same data as the conference pages. If it can't be loaded within 8 seconds, the page leaves out its conference section                                        |

Each law in the data has:

- `year` and `chapter`: chapter `chapter` of the Acts of `year`.
- `approved`: the approval date the Legislature's list gives. For laws approved by voters, the election date. `corrections` holds the dates that were changed by hand, and why is below.
- `title`: the act's official title.
- `person`: true where the official title names a private person, such as an employee given a sick leave bank. `title` is then a short description written for MAPLE that leaves the name out. Keep it that way: the pages say that the name is left out and link to the act.
- `type`: one of `local`, `employee`, `statewide`, `budget`, `commemorative`, `borrowing`, `ballot` (defined in `public/locales/en/wrapped.json` under `typeDefinitions`).
- `places`: for a local law, the cities, towns or districts it names.
- `bill`: the bill that became the law, as the Legislature's list names it.
- `numbers`: every bill number the record ties to it, found by following the histories (`functions/src/shared/lineage.ts`).
- `filed`: the first day in those histories.
- `conference`: true where a conference committee wrote the final version.

## How the steps are read

`lawPathOf` reads each line of the bills' histories and keeps the ones that moved the text: filed, heard, rewritten, passed, sent to conference, enacted, signed. The page can show the Legislature's own wording under each step. It does not say how the text changed between versions, and it counts only the bills the record ties together. A proposal's page can also hold bills with the same title that the record does not tie to the law.

Where MAPLE's copy of a history stops before the last votes, the page says so. On December 30, 2026 that was so for chapters 219, 266, 272, 274, 289 and 296 of 2026.

## What has been checked, and what has not

Checked by program on December 30, 2026:

- The list names the bill behind all 400 acts. Where the bill's own record also gives a chapter number (385 of them), the two agree.
- Every section number a summary cites is in the act it cites, for the 23 laws from the Legislature.

Not checked by a person:

- **The summaries.** The pages say so. When someone has checked one against its act, set `checked` to the day, and the page says that in its place.
- **The dates laws take effect.** Where an act sets none for itself, `starts` is `signed` if its text has an emergency preamble, and `ninety` if not. The Governor can also declare a law an emergency after signing it, in a letter that is not in the act's text. The page says so.
- **Types and places.** They were read from the titles with an AI tool. At the 220 laws signed by July 2, 2026, the counts for each type matched Progressive Massachusetts' tally, by our count at the time. Chapter 145 of 2026 was first typed `statewide`; it covers culverts in Everett, Malden and Revere, and is now `local`.
- **Ballot questions.** Chapters 282 to 285 of 2026 are typed `ballot`.
- **Signing dates.** The list, the bills' records and the acts' own text differ by a few days for some laws. The pages use the list's, but for chapter 187 of 2026, where the other two agree on August 7.

## Updating it

- **More laws this session:** run `yarn session-laws --court 194`. It reads the Legislature's list and MAPLE's development bills, adds the new acts, refreshes the bill numbers of the rest, and keeps the types, places, titles and corrections already in the file. It prints the acts a person should look at: any whose type it could not tell from the title, and any whose title may name a person. New statewide laws also need a summary in `components/laws/summaries/194.ts`, and a test fails until they have one.
- **A new session:** add `components/wrapped/data/<court>.json` and register it in `components/wrapped/data/index.ts`, and add its summaries in `components/laws/summaries/index.ts`.
- **Counting rules:** the counts are worked out in `components/wrapped/stats.ts`. The data file holds no totals.
