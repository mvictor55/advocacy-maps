# Filling gaps in the hearings

## Why a hearing can be missing

`scrapeHearings` runs every hour. It reads the Legislature's list of hearings
and stores each one, and it stops at the first hearing that started more than
8 days ago (`functions/src/events/EventScraper.ts`). So a hearing is stored
only while it is coming up or just past. If the scraper did not reach it in
that time, nothing fetches it later, and it stays missing from Firestore and
from the hearings search index.

## Listing and filling the gap

`backfillMissingHearings` compares the Legislature's list with the `events`
collection and reads each hearing the database lacks, the way the scraper
does. By default it writes nothing.

List the missing hearings of the current session:

```
yarn firebase-admin run-script backfillMissingHearings --env dev
```

Write them:

```
yarn firebase-admin run-script backfillMissingHearings --env dev --commit true
```

Each hearing is written to `events/hearing-{EventId}` with the same record the
scraper writes. The hearings search index follows that collection, so a
written hearing should appear in search without another step; check the first
one before writing the rest.

Flags:

- `--court 194` picks the session. A hearing belongs to the session whose two
  years hold the year it starts in, as in the search index.
- `--limit 3` stops after that many of the session's hearings, for a first
  small run.
- `--ids 5146,5162` reads only those hearing numbers.
- `--output missing.csv` saves every hearing read, with what was done.
- `--stopAfter 25` sets when the walk ends. The Legislature's list covers
  every session and gives only hearing numbers, so the script reads missing
  hearings from the highest number down and ends after this many in a row
  from before the session. Hearing numbers do not rise strictly by date; if a
  hearing early in the session is still missing, raise the number, or use 0
  to read every missing hearing the Legislature lists.
- `--allowProd true` is needed with `--commit true` on production. Run it on
  dev first.

## What it leaves out

- **Videos and transcripts.** The script does not look for a hearing's video
  or send it for transcription. `backfillHearingTranscription` does that for
  hearings already stored, and `scrapeSingleHearingv2` does both steps for one
  hearing. Transcription is a paid service, so decide how many hearings need
  it before running either.
- **The cause.** The script fills a gap; it does not stop the next one. A
  pass that rechecks the whole session on a schedule would.
