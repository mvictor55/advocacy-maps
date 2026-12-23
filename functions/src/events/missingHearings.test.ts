import { DateTime } from "luxon"
import {
  collectMissingHearings,
  missingHearingIds,
  yearAgainstCourt
} from "./missingHearings"
import type { Hearing } from "./types"

const zone = "America/New_York"

/** A hearing as the scraper returns it, with only what the walk reads. */
const hearing = (
  eventId: number,
  day: string,
  bills: string[] = [],
  name: string | null = `Hearing ${eventId}`
) =>
  ({
    id: `hearing-${eventId}`,
    type: "hearing",
    startsAt: {
      toMillis: () => DateTime.fromISO(`${day}T13:00`, { zone }).toMillis()
    },
    content: {
      Name: name,
      Description: "Sidewalks and crosswalks",
      Status: "Completed",
      HearingHost: { CommitteeCode: "J99", GeneralCourtNumber: 194 },
      HearingAgendas: [
        {
          DocumentsInAgenda: bills.map(BillNumber => ({
            BillNumber,
            GeneralCourtNumber: 194
          }))
        }
      ]
    }
  } as unknown as Hearing)

const reader = (hearings: Hearing[]) => {
  const asked: number[] = []
  const getHearing = async (eventId: number) => {
    asked.push(eventId)
    const found = hearings.find(h => h.id === `hearing-${eventId}`)
    if (!found) throw new Error(`no hearing ${eventId}`)
    return found
  }
  return { asked, getHearing }
}

describe("missingHearingIds", () => {
  it("keeps the listed hearings the database lacks, highest number first", () => {
    expect(
      missingHearingIds(
        [5001, 5004, 5002, 5004, 5003],
        ["hearing-5002", "session-194-5003"]
      )
    ).toEqual([5004, 5003, 5001])
  })
})

describe("yearAgainstCourt", () => {
  it("places a year against the session's two years", () => {
    expect(yearAgainstCourt(2024, 194)).toBe("before")
    expect(yearAgainstCourt(2025, 194)).toBe("in")
    expect(yearAgainstCourt(2026, 194)).toBe("in")
    expect(yearAgainstCourt(2027, 194)).toBe("after")
  })

  it("refuses a session it has no years for", () => {
    expect(() => yearAgainstCourt(2025, 3)).toThrow("no years on record")
  })
})

describe("collectMissingHearings", () => {
  it("lists the session's hearings and writes nothing on a dry run", async () => {
    const { getHearing } = reader([
      hearing(5002, "2025-04-09", ["H10", "S20", "H10"]),
      hearing(5001, "2025-04-02", [], null)
    ])
    const rows = await collectMissingHearings({
      court: 194,
      ids: [5002, 5001],
      zone,
      getHearing
    })
    expect(rows).toEqual([
      {
        eventId: 5002,
        date: "2025-04-09",
        committee: "J99",
        name: "Hearing 5002",
        bills: 2,
        status: "Completed",
        result: "dry_run_would_add",
        error: ""
      },
      {
        eventId: 5001,
        date: "2025-04-02",
        committee: "J99",
        name: "Sidewalks and crosswalks",
        bills: 0,
        status: "Completed",
        result: "dry_run_would_add",
        error: ""
      }
    ])
  })

  it("writes only the session's hearings when given a way to", async () => {
    const { getHearing } = reader([
      hearing(5003, "2027-01-20"),
      hearing(5002, "2026-06-11"),
      hearing(5001, "2024-11-13")
    ])
    const written: string[] = []
    const rows = await collectMissingHearings({
      court: 194,
      ids: [5003, 5002, 5001],
      zone,
      getHearing,
      write: async h => written.push(h.id)
    })
    expect(written).toEqual(["hearing-5002"])
    expect(rows.map(r => r.result)).toEqual([
      "other_session",
      "added",
      "other_session"
    ])
  })

  it("ends after enough hearings in a row from before the session", async () => {
    const { asked, getHearing } = reader([
      hearing(5006, "2025-01-15"),
      hearing(5005, "2024-12-04"),
      hearing(5004, "2025-01-08"),
      hearing(5003, "2024-10-02"),
      hearing(5002, "2024-09-18"),
      hearing(5001, "2025-02-05")
    ])
    const rows = await collectMissingHearings({
      court: 194,
      ids: [5006, 5005, 5004, 5003, 5002, 5001],
      zone,
      getHearing,
      stopAfter: 2
    })
    expect(asked).toEqual([5006, 5005, 5004, 5003, 5002])
    expect(rows.filter(r => r.result === "dry_run_would_add")).toHaveLength(2)
  })

  it("does not count a hearing from after the session toward ending", async () => {
    const { asked, getHearing } = reader([
      hearing(5004, "2027-02-03"),
      hearing(5003, "2027-01-27"),
      hearing(5002, "2027-01-20"),
      hearing(5001, "2026-12-09")
    ])
    await collectMissingHearings({
      court: 194,
      ids: [5004, 5003, 5002, 5001],
      zone,
      getHearing,
      stopAfter: 2
    })
    expect(asked).toEqual([5004, 5003, 5002, 5001])
  })

  it("reads every number given when told never to end early", async () => {
    const { asked, getHearing } = reader([
      hearing(5003, "2024-03-06"),
      hearing(5002, "2024-02-07"),
      hearing(5001, "2025-03-05")
    ])
    await collectMissingHearings({
      court: 194,
      ids: [5003, 5002, 5001],
      zone,
      getHearing,
      stopAfter: 0
    })
    expect(asked).toEqual([5003, 5002, 5001])
  })

  it("stops at the limit of hearings found", async () => {
    const { asked, getHearing } = reader([
      hearing(5003, "2025-05-07"),
      hearing(5002, "2025-05-06"),
      hearing(5001, "2025-05-05")
    ])
    const rows = await collectMissingHearings({
      court: 194,
      ids: [5003, 5002, 5001],
      zone,
      getHearing,
      limit: 2
    })
    expect(asked).toEqual([5003, 5002])
    expect(rows).toHaveLength(2)
  })

  it("records a hearing it could not read and carries on", async () => {
    const { getHearing } = reader([hearing(5001, "2025-05-05")])
    let pauses = 0
    const rows = await collectMissingHearings({
      court: 194,
      ids: [5002, 5001],
      zone,
      getHearing,
      pause: async () => pauses++
    })
    expect(rows.map(r => [r.eventId, r.result, r.error])).toEqual([
      [5002, "fetch_failed", "no hearing 5002"],
      [5001, "dry_run_would_add", ""]
    ])
    expect(pauses).toBe(2)
  })
})
