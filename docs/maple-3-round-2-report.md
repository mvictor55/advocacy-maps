# MAPLE 3.0 branch: round 2 report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

Round 1's report is `docs/maple-3-morning-report.md`. This one covers round 2: fixes from the Dec 28 test walk (Part A), four pieces brought in (Part B) and roadmap items (Part C).

_This report is updated as the work goes. Items not yet listed as done are still in progress._

## 1. What changed

| Item | Status | In one line                                                                                                                                                       |
| ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A5   | Fixed  | A legislator's tabs are one row that scrolls sideways on a phone, each tab tall enough to press, the open one bold and underlined. The stray "undefined" is gone. |
| A6   | Fixed  | A page nobody has claimed opens on Bills. The Priorities tab is still there.                                                                                      |
| A12  | Fixed  | A legislator's Bills tab opens on the bills they filed (31 for Rep. Madaro), not all 737.                                                                         |
| A13  | Fixed  | Each vote gives a plain name for what was decided ("Final passage"), the bill's number and title, and the record's own wording underneath.                        |
| A16  | Fixed  | Home page: the six topics are in one order everywhere; on a phone "Browse by issue" is on the first screen; "Latest Features" names Issues; the typo is fixed.    |

## 2. How each fix was confirmed

- **A5.** Before: the stacked tabs are in round 1's phone screenshots of the preview, and the code showed where "undefined" came from. After: on my copy of the site at 375 and 1280 pixels wide, the tabs are one row, each 44 pixels tall; at 375 the row scrolls, and opening the page on Votes scrolls that tab into view. A test checks no stray "undefined" is printed. **Edit Profile:** since the home page redesign it no longer uses this tab bar (it uses the About pages' tabs), so there was nothing to change there. I read that in the code; I could not open Edit Profile, which needs a signed-in account.
- **A6.** On my copy at both widths, Rep. Madaro's unclaimed page opens on Bills. Tests cover: unclaimed opens on Bills, claimed opens on Priorities, and a link straight to Priorities still opens it.
- **A12.** On my copy at 375 pixels the tab opened on "All 737" before and on "31 Bills Sponsored" after. Tests cover both the opening view and a legislator who filed nothing.
- **A13.** On my copy: the Votes tab at 375 and 1280 pixels, and Recent activity at 375. Tests check 25 of the Clerk's real wordings against their plain names, and that every kind of question has a name.
- **A16.** On my copy: the home page at 375 and 1280 pixels, and the Issues page's topic order at 375. Tests cover the order and that the topics come before the training line.

## 3. Questions I would have asked you

| Question                                                                                                                          | What I did                                                                                                                                                                                                                                                                                                                                                                                                                        | How to change it                                                        |
| --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| A16: which order for the six topics, the home page's (Education first) or the Issues page's (Housing first)?                      | The home page's. The home page and the guided sign-up already used it, so only the Issues page changed.                                                                                                                                                                                                                                                                                                                           | One line in `components/issues/catalog.ts`.                             |
| A16: the typo is in wording the live site shows today. Fix it without a switch?                                                   | Yes. It is the one change in round 2 that is not behind a switch: "can be generally be" became "can generally be".                                                                                                                                                                                                                                                                                                                | `didYouKnow.deadline` in `public/locales/en/homepage.json`.             |
| A16: an Issues tile makes the panel at the top of the home page taller on a desktop, so it covers more of the statehouse drawing. | Added the tile anyway, since you asked for Issues to be named there.                                                                                                                                                                                                                                                                                                                                                              | Remove the `issues` entry in `components/homepage/NewFeaturesCard.tsx`. |
| A13: what should the plain names be?                                                                                              | I named fifteen kinds of question, read off 523 roll calls of two members in the development data: "Final passage" (the record's "Enacted"), "Passing the bill" ("Passed to be engrossed"), "A change to the bill (an amendment)", "Overriding the Governor's veto", "Accepting the version the House and Senate agreed on", "Attendance check" and so on. A question I couldn't classify keeps the record's wording as its name. | `record.votes.kind` in `public/locales/en/legislators.json`.            |
| A6: what should the page show for the moment before it knows whether it is claimed?                                               | Bills, since nearly every page is unclaimed. A claimed page then moves to Priorities.                                                                                                                                                                                                                                                                                                                                             | `openingTab` in `components/LegislatorProfile/LegislatorTabs.tsx`.      |
| A12: what about a legislator who filed no bills?                                                                                  | Their Bills tab opens on All, as before.                                                                                                                                                                                                                                                                                                                                                                                          | `BillsByTopic.tsx`.                                                     |

## 4. What I could not test

- Anything behind sign-in, as in round 1: following, co-signing, the sign-up's follow step, a claimed legislator page, Edit Profile.

## 5. Waiting on a person

- Testing while signed in: following, co-signing, the sign-up's follow step, a claimed legislator page.
- Approving the AI-drafted plain names for the 29 issues and 189 sub-issues.
- Real people trying it. The Part A list came from one careful walk-through, not from watching users.
- Not done, as instructed: opening a pull request, commenting on GitHub, messaging anyone, deploying, running scripts against MAPLE's data, and adding the 2027-2028 session.

## 6. Files changed that a teammate's open work also touches

| File                                                         | Whose open work                                                     | What I changed                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `components/EditProfilePage/StyledEditProfileComponents.tsx` | Dante Sanchez's #2415 is in the same folder (`EditProfilePage.tsx`) | One line: the tab bar no longer prints "undefined" when it is given no extra class. |
