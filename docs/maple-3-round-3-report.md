# MAPLE 3.0 branch: round 3 report

**Preview:** https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app

Rounds 1 and 2 are in `docs/maple-3-morning-report.md` and `docs/maple-3-round-2-report.md`. This one covers round 3, done on December 28, 2026.

_All four parts are built and on the branch._

## 1. What changed

### Part A: what the bill page and newsfeed got wrong

| Item | Status                              | In one line                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1   | Fixed, no switch of its own         | A ballot petition the voters approved reads as law, on every page and in emails, with the chapter number as the Legislature wrote it. A petition has its own path under "Where it stands": filed, heard, sent to the voters, approved or rejected. Where MAPLE has no result it says so; none ends on "Placed on file". The 2026 ballot question files have their results, but **a person has to load them** (section 5). |
| A2   | Fixed, with the new bill page       | Every count on a bill's page comes from the testimony the page lists. H.5000 says 3 and lists 3. If there is more than the page loads, it says so.                                                                                                                                                                                                                                                                        |
| A3   | Fixed, with the new bill page       | A bill whose proposal moved on says both things. H.4746: "This bill, H.4746: Advanced by a committee" and "The proposal, now S.2619: Went to a conference committee". The testimony button writes on S.2619.                                                                                                                                                                                                              |
| A4   | Fixed, with the new bill page       | The four tiles are gone; the tabs carry the counts. "History & votes" counts committee votes too, and a tab with nothing to count shows no number. The tabs stay in view on wide screens. "Reserved their rights" is said once. On a phone it says "tap a step".                                                                                                                                                          |
| A5   | Fixed, no switch, in its own commit | The newsfeed says endorsed, opposed or testified on, to match the position, and "Testimony posted". Profile and email versions were checked. It is with the team as its own pull request, [codeforboston/maple#2440](https://github.com/codeforboston/maple/pull/2440).                                                                                                                                                   |
| A6   | Fixed, no switch                    | Following tab: empty sections are left out, a followed proposal shows the number it has now, and someone who follows nothing is told how to start. Edit Profile no longer runs off the side at tablet widths. The tour's last screen leads with the issue the person picked.                                                                                                                                              |

### Part B: what you decided

| Item | Status                                        | In one line                                                                                                                                                                                                                                                                                                                                                                                       |
| ---- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1   | Done, behind `billCosigns`                    | Nobody can withdraw a co-sign, and what round 2 added for it is gone. A person edits their note instead; earlier versions are kept and shown, and the limit of 5 edits applies. The form that asks a moderator to remove testimony did not suit a co-sign, and could not be reached for one with no note. It now has its own wording and an "Ask to remove" button.                               |
| B2   | Done, behind `billCosigns`                    | "3 testimonies, 7 co-signs", never one unlabelled total, for the breakdown by position too. A bill now carries its own count of co-signs, so search and the bill page agree. The sort is called "Most testimony and co-signs" and adds the two.                                                                                                                                                   |
| B3   | Done, behind `billCosigns`                    | MAPLE records which version a person co-signed. After an edit each co-signer gets one notice, in MAPLE and in their next email digest, and the co-sign says "Edited since they co-signed" with a link to what they signed. When the author changes sides, the count starts at zero and the earlier co-signs show against the version they signed. The author is warned of this before publishing. |
| B4   | Done, behind the new switch `followOnTestify` | A box already ticked, "Follow this proposal, to hear when it moves", on the last step of testifying on a bill and in the co-sign form. Afterwards it says they are following and links to where they can stop. Round 2's separate alert is gone; where each kind of its news went is below.                                                                                                       |
| B5   | Kept as it was                                | A bill placed on file still counts as set aside. Only ballot petitions differ.                                                                                                                                                                                                                                                                                                                    |

**Where the old alert's news went.** Round 2 sent four kinds of news to people who had testified. Followers now get each one, in the newsfeed and under "What Moved" in the email digest:

| The news                           | What a follower was missing                               | Now                                                       |
| ---------------------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| The bill has a new number          | The new number was not linked or named                    | "H.4746 carries it forward", linked, with its title       |
| A committee reported it favorably  | Only the Legislature's own wording                        | A plain sentence, with the Legislature's wording under it |
| A committee recommended against it | The same                                                  | The same                                                  |
| It was sent to a study order       | Missed when the record named the order only by its number | Read from the order's title                               |

A follower also used to hear only the last line when several were added on one day, so a committee's news could be lost behind a formality. They now get both.

### Part C: filter bill search by issue

| Item | Status                                                         | In one line                                                                                                                                                                                                                                                                                                                        |
| ---- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C    | Built, behind the new switch `issueFilter`, **off everywhere** | Topic, then issue, then part of an issue, plus "No issue yet". It uses the same rules as the issue pages, works at phone width, and a filtered search can be shared as a link. The older Topics filter is back until this is turned on, and each session changes over once its bills have been placed. The steps are in section 5. |

### Part D: committee pages

| Item | Status                                        | In one line                                                                                                                                                                                                                                                            |
| ---- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D    | Built, behind the new switch `committeePages` | A list at /committees and a page for each of 38 committees: what it does, members, hearings, bills before it and reported out with a search, how members voted, and how to testify. With the switch on, committee names on bill, hearing and legislator pages open it. |

### Also fixed along the way

- Under "Where it stands", the note a step opens is now titled with the step's own words. "Advanced by a committee" used to open a note titled "reported favorably". The Legislature's term is explained in the text instead ("The Legislature calls this being reported favorably"). The notes for a passed bill, one sent to the Governor and one sent to study changed the same way.
- Hearing times on the new bill page and legislator pages were wrong for anyone whose device is not set to Massachusetts time. A noon hearing could show as 7 AM.
- The word was "cosign" in some places and "co-sign" in others. On bills it is now "co-sign" everywhere. Conference pages still say "cosign", as you decided (section 3).

### New switches

| Switch            | Where   | Development | Live site | What it turns on                              |
| ----------------- | ------- | ----------- | --------- | --------------------------------------------- |
| `followOnTestify` | Website | on          | off       | B4: the box that follows the proposal         |
| `issueFilter`     | Website | **off**     | off       | C: the issue filter in bill search            |
| `committeePages`  | Website | on          | off       | D: the committee pages                        |
| `BILL_ISSUES`     | Server  | on          | off       | C: works out each bill's issues every morning |

`BILL_ISSUES` was not in the brief. The server cannot see the website's switches, so the morning job needed one. Round 2's `BILL_CHANGE_ALERTS` is gone.

### What would reach the live site without a switch

The newsfeed fix (A5), and the Following tab and Edit Profile fixes (A6). Everything else is on pages, or in emails, that are behind a switch that is off there.

## 2. How each one was confirmed

Every page was looked at on my own copy of the site with the development data, because the preview's bot check turns my browser away. I did not try to get around that. "Both widths" means 375 pixels (a phone) and 1280 (a desktop).

| Item       | What I looked at                                                                                                                                                                                                                                | What tests cover                                                                                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1         | Both widths: H.5001, H.5000, H.5004, H.5007, H.2268, and H.4253 from last session; the proposal pages for H.5001 and H.5000; the elections issue page.                                                                                          | Every ending of a petition, the emails, and the 2026 files. "Did not go on the ballot", "Sent to the voters" and a rejected 2026 petition are tests only, because the development database still has the old files. |
| A2, A3, A4 | H.4746 at both widths; H.78, S.2619, H.5000, H.5001 and last session's H.4000.                                                                                                                                                                  | Counts, the two header lines, the tab numbers, the vote label.                                                                                                                                                      |
| A5         | The four kinds of card, before and after (`docs/images/newsfeed-before-after.png`).                                                                                                                                                             | Each position, on the newsfeed, the profile and in the email.                                                                                                                                                       |
| A6         | Edit Profile at six widths from 375 to 1280; the tour's last screen, signed out.                                                                                                                                                                | The Following tab, and the tour's ending for someone who picked an issue.                                                                                                                                           |
| B1 to B4   | Both widths, on a page made for it with example names: the co-sign form (new, again, edit, done), the request form, the count with earlier co-signs, both warnings to an author, the follow box in each state, and the five new newsfeed cards. | What the server accepts and records, who is told, what is followed, and the emails. The practice-server tests on GitHub cover editing a co-signed testimony from start to finish.                                   |
| C          | Both widths: search with the filter off, and with it on against example results.                                                                                                                                                                | The rules, the morning job and the filter. The practice-server tests on GitHub run a real search by issue.                                                                                                          |
| D          | Both widths: the list, House and Senate Ways and Means, Health Care Financing, Housing, Public Health, Transportation and Steering. The data for all 38 pages loaded without errors.                                                            | The lists, counts, links with the switch on and off, a committee with no members yet, and a finished session.                                                                                                       |

**Checked by Matt on December 28**, on the preview:

- With a real account: the newsfeed's wording, the Following tab, Edit Profile at tablet widths, the tour's last screen, and the follow box on the last testimony step and in the co-sign form (shown and ticked). All passed.
- On a real phone: tapping a step under "Where it stands" opens its note, and the note stays open.

Before each push I ran all five checks. All of them passed.

## 3. Decisions

### What you answered

1. **An author who changes sides.** Allowed, but the co-signs stay with the version people signed and the new version starts at zero. Co-signers are told and can sign again. An edit that keeps the same side keeps its co-signs, marked "Edited since they co-signed".
2. **Earlier sessions in the issue filter.** This session for now, with nothing in the code that assumes 2025 is the start. What the two earlier sessions would take is below.
3. **Sorting by testimony.** Adds testimony and co-signs, called "Most testimony and co-signs". The two numbers always show apart.
4. **The newsfeed fix.** Yes to a pull request holding only that. You opened it on December 28.
5. **"Cosign" on conference pages.** Leave them as they are. Bills say "co-sign" and conference pages say "cosign".

### Choices I made that you may want a say in

1. **The menu gets tighter.** On a screen about 1440 pixels wide, adding Committees to Browse More moves Conference Committees, Lobbying and Legislators in there too. They used to fit on the bar.
2. **Who sees the follow box.** Someone who follows only one bill number, not the proposal, still sees it. Nobody sees it once the proposal is law or the session is over.
3. **What each committee does** is AI-drafted, for all 38. The pages say it has not been fully reviewed.
4. **The House Committee on Rules page says it takes testimony only from House members**, and links House Rule 7B. Someone should confirm that reading.
5. **Signing a changed version uses one of a co-signer's 5 edits.** An author who changes sides and then changes back does not get the earlier co-signs back.
6. **Petitions without a result get their own group on issue pages**, "Petition, result not known", so they count neither as law nor as set aside. "Write testimony" is gone from a proposal's page once voters have decided.
7. **Issue filter.** A bill heard under two issues is found under both, so the numbers add up to more than the total. A new bill has no issue until the next morning.
8. **The budget hearings** the two Ways and Means committees hold together are listed on both of their pages.
9. **The Ways and Means testimony address** is not printed on MAPLE. The page links to the official one, which gives it.

### What the two earlier sessions would take in the issue filter

Counted in the development database on December 28.

|                                                       | 2025–2026 | 2023–2024 | 2021–2022 |
| ----------------------------------------------------- | --------- | --------- | --------- |
| Bills                                                 | 9,072     | 8,184     | 8,644     |
| Under an issue with today's rules                     | 8,638     | 107       | 160       |
| Under an issue after two additions to the code        |           | 7,820     | 8,105     |
| Under a part of an issue, with the hearings MAPLE has | 8,624     | 6,279     | 426       |

- **At the issue level: a small job for both.** Two additions to the code: find a bill's hearings from the hearings' own lists, and otherwise use the first joint committee it was sent to. Then a person decides where two committees go that have no issue (Bonding, and Covid-19 and Emergency Preparedness), and checks each session's hearings for ones held by another issue's committee.
- **At the sub-issue level: a fair job for 2023–2024, a large one for 2021–2022.** The missing hearings have to be fetched: mostly June 2023 for the first, everything before March 11, 2022 for the second. In a small sample the Legislature's service still had them. Then the names: 231 of 328 hearings in 2023–2024 have a usable subject and 97 need one written. For 2021–2022 it is 37 of the 106 MAPLE has, and unknown for the rest.
- **The website needs no change** for either. A session changes from Topics to the issue filter once its bills are placed.

## 4. What I could not test

- **Publishing testimony, co-signing, and following through the box.** Matt saw the box shown and ticked, but nobody has yet published with it and seen the follow made. Tests cover it.
- Co-signing, its notices and emails, the new counts and the issue filter cannot be tried on the preview until this merges, because the development server only updates then.
- Any real email.
- The preview in my own browser. Matt's checks above were made on it.
- The issue filter on MAPLE's own search index.
- Committee pages for a session whose members are not named yet, or once this session ends in January. Tests only.

## 5. Waiting on a person

**Matt**

- The newsfeed pull request is open on the team's repository: [codeforboston/maple#2440](https://github.com/codeforboston/maple/pull/2440). It needs a teammate's review.
- If a reviewer asks for changes to it, Matt will bring them back.
- Publish one piece of testimony with the follow box ticked, and check that the proposal then shows on the Following tab.

**Someone with access to MAPLE's data**

- **Load the 2026 ballot question files.** Until then every 2026 petition except H.5001, H.5005 and H.5009 says MAPLE doesn't have the result. **Loading them also sends an update to everyone who follows those questions**, so tell the team first. I confirmed the nine results on the state's own election results site (electionstats.state.ma.us).
- **Look at four out-of-date alerts** in those files: 25-12 (H.5003) and 25-21 (H.5008) still say there is an active legal challenge, and 25-14 (H.5004) and 25-37 (H.5010) that an advisory opinion was requested.
- **Decide how to record the firearms referendum (H.4885).** I left it alone. "Accepted" could mean the law was kept or struck down. The vote was 67.6% Yes.
- **Recompute the testimony counts** after the merge. In search, H.5000, H.5001, H.5002 and H.5008 still show older totals that include ballot question testimony.

**Turning on the issue filter, in order** (the commands are in `docs/issue-pages.md`, "Turning it on")

1. Merge. The development search index rebuilds itself, which can take an hour. Wait until the status command says "bills: done".
2. Place the bills: wait for the next morning's job, or run the script. Expect about 8,638 of 9,072 bills under an issue.
3. Wait ten minutes for the index to catch up.
4. Open `/bills?issueFilter=enabled` on the development site and check that Housing opens to its parts.
5. Turn on `issueFilter` for development and merge that.
6. For the live site: turn on `BILL_ISSUES`, release, wait for the rebuild and one morning's job, then turn on `issueFilter` and release again. The live database is missing some hearings; load those first.

**Before anything here is public**

- Approve the AI-drafted names for the 29 issues and 189 sub-issues, and the 38 sentences on what each committee does.
- Test signed in: making a new account, and publishing with the follow box, can be done now; co-signing and claiming a legislator page only after the merge.
- Tell the team before the Bill Tracker is hidden. Tell Nathan and Matt King that bill-movement emails start for development accounts at the merge.
- Fact-check the Community Health needs counts and the Legislature Wrapped summaries.

**Found and not fixed**

- **Two retired committees still claim bills.** About 109 bills in the development data name the old Agriculture (44) or Elder Affairs (65) committee as their current one. The nightly update (`functions/src/bills/updateBillReferences.ts`) lets the old records win. The committee pages work around it for the bills they list; the bill pages do not.
- **The 11 petitions' summaries say "written by AI".** The text matches the Attorney General's official summary. The older bill page has the same fault, so this is probably on the live site.

## 6. Files a teammate's open pull request also changes

I compared every file changed this round with every pull request open on the team's repository on December 28. Matt's own drafts are left out. Nothing here touches the files of Charlie Tonneslan's #2419 or Merritt Baggett's #2397.

| File                                                                                            | Whose open work                                               | What I changed                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------- |
| `components/Navbar.tsx`                                                                         | Clara Nice (#2416), fastfadingviolets (#2407)                 | 13 lines added, 4 changed: Committees in Browse More  |
| `components/NavbarComponents.tsx`                                                               | k-g-k (#2409), Clara Nice (#2416), fastfadingviolets (#2407)  | 31 lines added: the Committees link                   |
| `public/locales/en/common.json`                                                                 | k-g-k (#2409), Clara Nice (#2416)                             | New wording for the newsfeed and menu                 |
| `components/featureFlags.ts`                                                                    | fastfadingviolets (#2407)                                     | Three new switches                                    |
| `public/locales/en/editProfile.json`                                                            | Dante Sanchez (#2415)                                         | Wording for the Following tab                         |
| `scripts/firebase-admin/seedLocal.ts`                                                           | Dante Sanchez (#2415)                                         | Example data for the practice servers                 |
| `functions/src/index.ts`, `functions/src/testimony/index.ts`                                    | Nathan Sanders (#2312); others also touch the first           | Server functions added to and removed from the list   |
| `functions/src/index.ts`, `chat-agent/`, `mcp-server/queries.ts`, `public/locales/en/chat.json` | Nathan Sanders (#2433)                                        | Co-signs counted apart in Ask MAPLE                   |
| `.github/workflows/repo-checks.yml`                                                             | fastfadingviolets (#2407, #2414), rmabualhaija (#2395, #2396) | Adds this round's new test to the list the check runs |

## 7. The split into pull requests

Brought up to date in `docs/maple-3-morning-report.md`, section 6.
