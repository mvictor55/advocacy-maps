import { daysOnOneLine, lineageChartOf, scaleOf } from "./lineageChart"
import { PRIMARY_CARE } from "./primaryCare.fixture"

describe("lineageChartOf, on the primary care thread", () => {
  const chart = lineageChartOf(PRIMARY_CARE)!

  it("runs each bill number from its first recorded day to its last", () => {
    expect(chart.rows).toEqual([
      { id: "S867", heard: true, start: "2025-02-27", end: "2026-06-18" },
      { id: "S3116", heard: false, start: "2026-06-11", end: "2026-06-18" },
      { id: "S3141", heard: false, start: "2026-06-18", end: "2026-07-31" },
      { id: "H5618", heard: false, start: "2026-07-30", end: "2026-07-30" },
      { id: "H5630", heard: false, start: "2026-07-30", end: "2026-07-30" }
    ])
    expect([chart.from, chart.to]).toEqual(["2025-02-27", "2026-07-31"])
  })

  it("ties each pair once, on the first day a record ties them", () => {
    expect(
      chart.ties.map(t => `${t.date} ${t.from}>${t.to}${t.directed ? "" : "?"}`)
    ).toEqual([
      "2026-06-11 S867>S3116",
      "2026-06-18 S3116>S3141",
      "2026-07-30 H5618>H5630",
      "2026-07-30 H5618>S3141",
      "2026-07-30 H5630>S3141"
    ])
    expect(chart.ties[0].action).toBe(
      "Committee recommended ought to pass with an amendment, substituting a new draft, see S3116"
    )
  })

  it("gives each day something moved room, and the rest of the width to time", () => {
    const { knots, place } = scaleOf(chart, ["2025-05-12"])
    expect(knots.map(k => k.date)).toEqual([
      "2025-02-27",
      "2025-05-12",
      "2026-06-11",
      "2026-06-18",
      "2026-07-30",
      "2026-07-31"
    ])
    expect(knots[0].at).toBe(0)
    expect(knots[knots.length - 1].at).toBeCloseTo(1)
    // The week of June 2026 is a hair of seventeen months, and has room.
    expect(knots[3].at - knots[2].at).toBeGreaterThanOrEqual(0.12)
    expect(knots[5].at - knots[4].at).toBeGreaterThanOrEqual(0.12)
    // The thirteen months before it are still the chart's longest stretch.
    expect(knots[2].at - knots[1].at).toBeGreaterThan(0.3)
    // A day between two marked days sits between them, by the calendar.
    expect(place("2026-06-11")).toBeCloseTo(knots[2].at)
    expect(place("2025-11-25")).toBeGreaterThan(knots[1].at)
    expect(place("2025-11-25")).toBeLessThan(knots[2].at)
    expect(place("2024-01-01")).toBe(0)
    expect(place("2027-01-01")).toBe(1)
  })
})

describe("lineageChartOf", () => {
  const line = (date: string, action: string) => ({
    date: `${date}T00:00:00`,
    branch: "Senate",
    action
  })

  it("points a tie two records turn on each other at the later bill", () => {
    const chart = lineageChartOf([
      {
        id: "H4206",
        heard: false,
        history: [
          line(
            "2025-06-01",
            "Read; and referred to the committee on Senate Ways and Means"
          ),
          line(
            "2025-07-10",
            "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S2722"
          )
        ]
      },
      {
        id: "S2722",
        heard: false,
        history: [line("2025-07-10", "Substituted, as amended for H4206")]
      }
    ])!
    expect(chart.ties).toEqual([
      expect.objectContaining({
        from: "H4206",
        to: "S2722",
        directed: true,
        date: "2025-07-10"
      })
    ])
  })

  it("gives no direction where they turn on each other and began together", () => {
    const chart = lineageChartOf([
      {
        id: "S868",
        heard: true,
        history: [line("2025-02-27", "Accompanied by S904")]
      },
      {
        id: "S904",
        heard: true,
        history: [line("2025-02-27", "Accompanied by S868")]
      }
    ])!
    expect(chart.ties).toEqual([
      expect.objectContaining({ from: "S868", to: "S904", directed: false })
    ])
  })

  it("leaves out a bill named that is not the thread's, and a study order's line", () => {
    const chart = lineageChartOf([
      {
        id: "H1",
        heard: true,
        history: [
          line("2025-03-01", "Accompanied a study order, see H50"),
          line("2025-03-01", "Accompanied a new draft, see H9")
        ]
      }
    ])!
    expect(chart.ties).toEqual([])
    expect(chart.rows).toEqual([
      { id: "H1", heard: true, start: "2025-03-01", end: "2025-03-01" }
    ])
  })

  it("draws nothing where no bill has a dated history", () => {
    expect(lineageChartOf([{ id: "H1", heard: true, history: [] }])).toBeNull()
  })

  it("puts a chart of one day in the middle, and shares room among many days", () => {
    const oneDay = { from: "2026-07-30", to: "2026-07-30", ties: [] }
    expect(scaleOf(oneDay).place("2026-07-30")).toBe(0.5)

    const days = Array.from({ length: 11 }, (_, i) => `2026-03-${10 + i}`)
    const busy = scaleOf({
      from: days[0],
      to: days[10],
      ties: days.map(date => ({
        date,
        from: "H1",
        to: "H2",
        action: "",
        directed: true
      }))
    })
    expect(busy.knots).toHaveLength(11)
    expect(busy.knots[1].at - busy.knots[0].at).toBeCloseTo(0.1)
    expect(busy.knots[10].at).toBeCloseTo(1)
  })
})

describe("daysOnOneLine, the dates a phone has room for", () => {
  const evenly = (dates: string[]) =>
    dates.map((date, i) => ({ date, at: i / (dates.length - 1) }))
  const labels = (days: { date: string; year: boolean }[]) =>
    days.map(d => (d.year ? d.date : d.date.slice(5)))

  it("labels the first and last days of a thread of a few, each with its year", () => {
    const chart = lineageChartOf(PRIMARY_CARE)!
    const { knots } = scaleOf(chart, ["2025-05-12"])
    // Six marked days: on a phone there is no room between the two ends,
    // not even for the hearing's.
    expect(labels(daysOnOneLine(knots, ["2025-05-12"]))).toEqual([
      "2025-02-27",
      "2026-07-31"
    ])
  })

  it("leaves the year off a last day in the first day's year", () => {
    const knots = evenly(["2025-03-01", "2025-05-12", "2025-11-19"])
    expect(labels(daysOnOneLine(knots))).toEqual(["2025-03-01", "11-19"])
  })

  it("labels the hearing's day before any other where a longer thread has room", () => {
    // Fourteen days a month apart: a chart a phone slides sideways.
    const knots = evenly([
      ...Array.from(
        { length: 12 },
        (_, i) => `2025-${String(i + 1).padStart(2, "0")}-10`
      ),
      "2026-01-10",
      "2026-02-10"
    ])
    const hearing = knots[5].date
    const days = daysOnOneLine(knots, [hearing])
    expect(days[0]).toEqual({ ...knots[0], year: true })
    expect(days[days.length - 1].date).toBe(knots[13].date)
    expect(days.map(d => d.date)).toContain(hearing)
    // The day before the hearing's would run into its date, and goes
    // without one.
    expect(days.map(d => d.date)).not.toContain(knots[4].date)
    expect(days.length).toBeGreaterThan(3)
    expect(days.length).toBeLessThan(knots.length)
    // They come back in the order of the days.
    expect(days.map(d => d.date)).toEqual(days.map(d => d.date).sort())
  })

  it("labels a chart of one day", () => {
    expect(daysOnOneLine([{ date: "2026-07-30", at: 0.5 }])).toEqual([
      { date: "2026-07-30", at: 0.5, year: true }
    ])
  })
})
