import { render, screen } from "@testing-library/react"
import { sessionLawData, wrappedCourts } from "../wrapped/data"
import { lawKey } from "../wrapped/stats"
import type { SessionLaw } from "../wrapped/types"
import { LawCallout, LawsOfIssue } from "./LawCallout"
import { LawPage } from "./LawPage"
import type { LawPageProps } from "./loadLaw"
import { lawsFrom, lawsOfBill, lawsOfIssue, placesOfLaws } from "./places"
import { byIssue, roadFigures } from "./StatewideLaws"
import { summaryOf } from "./summaries"

jest.mock("next-i18next", () => {
  const files = {
    laws: jest.requireActual("../../public/locales/en/laws.json"),
    issues: jest.requireActual("../../public/locales/en/issues.json"),
    homepage: jest.requireActual("../../public/locales/en/homepage.json")
  } as Record<string, object>
  const loaded = jest.requireActual("i18next")
  const i18next = loaded.default ?? loaded
  const instance = i18next.createInstance()
  instance.init({
    lng: "en",
    resources: { en: files },
    ns: Object.keys(files),
    interpolation: { escapeValue: false }
  })
  return {
    useTranslation: (ns: string | string[]) => ({
      t: instance.getFixedT("en", ns),
      i18n: { language: "en" }
    })
  }
})

const law: SessionLaw = {
  year: 2025,
  chapter: 7,
  approved: "2025-08-05",
  type: "statewide",
  places: [],
  title: "An Act relative to widgets",
  bill: "H40",
  numbers: ["H40", "H10"],
  filed: "2025-02-27"
}

const props: LawPageProps = {
  court: 194,
  law,
  readOn: "2025-12-01",
  place: { issue: "schools", part: 5362, name: "Reading" },
  summary: {
    starts: "ninety",
    does: [{ text: "Bans loose widgets.", sections: "1, 2" }],
    dates: [{ when: "January 1, 2027", text: "The ban begins.", sections: "3" }]
  },
  billSummary: null,
  path: [
    {
      kind: "filed",
      date: "2025-02-27",
      bills: [{ id: "H10", sponsor: "Ada Example" }],
      said: []
    },
    {
      kind: "passed",
      date: "2025-06-01",
      bill: "H40",
      chamber: "House",
      tally: { yeas: 150, nays: 2 },
      as: null,
      said: [{ bill: "H40", action: "Passed to be engrossed" }]
    },
    { kind: "law", date: "2025-08-05", bill: "H40", said: [] }
  ],
  whole: true,
  chart: null,
  proposal: { href: "/issues/194/schools/5362/H40", to: "proposal" },
  others: []
}

describe("LawPage", () => {
  it("says what the act does, citing its sections, and that no one has checked it", () => {
    render(<LawPage {...props} />)
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Widgets"
    )
    expect(screen.getByText(/Bans loose widgets\./).textContent).toContain(
      "(Sections 1, 2)"
    )
    expect(screen.getByText(/No one has checked it yet/)).toBeTruthy()
  })

  it("counts 90 days from signing where the act sets no date", () => {
    render(<LawPage {...props} />)
    expect(screen.getByText("November 3, 2025")).toBeTruthy()
    expect(screen.getByText(/MAPLE counted 90 days/)).toBeTruthy()
  })

  it("tells each step in plain words, with its bills linked", () => {
    render(<LawPage {...props} />)
    expect(screen.getByText(/The House passed it, 150 to 2\./)).toBeTruthy()
    expect(
      screen.getAllByRole("link", { name: "H.10" })[0].getAttribute("href")
    ).toBe("/bills/194/H10")
    expect(
      screen.getByText(/It became Chapter 7 of the Acts of 2025/)
    ).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "See the full proposal" })
        .getAttribute("href")
    ).toBe("/issues/194/schools/5362/H40")
  })

  it("calls the bill's summary the bill's, and says the law can differ", () => {
    render(
      <LawPage {...props} summary={null} billSummary="It would ban widgets." />
    )
    expect(screen.getByText(/MAPLE’s summary of H\.40/).textContent).toContain(
      "The final law can differ"
    )
  })

  it("still shows the law where its bills could not be read", () => {
    render(<LawPage {...props} path={null} whole={false} />)
    expect(screen.getByText(/couldn’t read this law’s bills/)).toBeTruthy()
  })
})

describe("LawCallout", () => {
  it("tells the bill that became the law from one tied to it", () => {
    const { rerender } = render(
      <LawCallout court={194} of="bill" laws={[{ ...law, became: true }]} />
    )
    expect(screen.getByText(/This bill became law/)).toBeTruthy()
    rerender(
      <LawCallout court={194} of="bill" laws={[{ ...law, became: false }]} />
    )
    expect(screen.getByText(/record ties this bill to a law/)).toBeTruthy()
  })

  it("shows nothing where there is no law", () => {
    const { container } = render(<LawCallout court={194} of="proposal" />)
    expect(container.textContent).toBe("")
    render(<LawsOfIssue court={194} issueKey="schools" laws={null} />)
    expect(screen.queryByRole("heading")).toBeNull()
  })
})

describe.each(wrappedCourts)("the laws of court %i", court => {
  const { laws } = sessionLawData(court)!

  it("puts every law under an issue, or with the budgets and bonds", async () => {
    const places = await placesOfLaws(court, laws)
    expect(laws.filter(l => !places[lawKey(l)]).map(lawKey)).toEqual([])
    const grouped = byIssue(laws, places).flatMap(g => g.laws)
    expect(grouped).toHaveLength(
      laws.filter(l => ["statewide", "ballot"].includes(l.type)).length
    )
  })

  it("has a cited summary of every statewide law, and only of laws", async () => {
    const { summaries } = await import(`./summaries/${court}`)
    const statewide = laws.filter(l => ["statewide", "ballot"].includes(l.type))
    expect(Object.keys(summaries).sort()).toEqual(statewide.map(lawKey).sort())
    for (const l of statewide) {
      const summary = await summaryOf(court, lawKey(l))
      expect(summary!.does.length).toBeGreaterThan(0)
      // One or the other says when a law from the Legislature takes effect.
      if (l.type === "statewide")
        expect(
          Boolean(summary!.starts) !==
            summary!.dates.some(d => d.text === "The act takes effect.")
        ).toBe(true)
    }
  })

  it("finds a law by its bill and by an earlier number", async () => {
    const renumbered = laws.find(l => l.numbers.length > 1)!
    const earlier = renumbered.numbers.find(id => id !== renumbered.bill)!
    expect(lawsFrom(court, [renumbered.bill])).toHaveLength(1)
    expect(lawsOfBill(court, renumbered.bill)[0].became).toBe(true)
    expect(lawsOfBill(court, earlier).map(lawKey)).toContain(lawKey(renumbered))
    const issues = await lawsOfIssue(court, "transportation")
    expect(issues!.statewide.length + issues!.others).toBeGreaterThan(0)
  })

  it("counts how the statewide laws moved within their number", () => {
    const { total, renumbered, conference } = roadFigures(laws)
    expect(renumbered).toBeLessThanOrEqual(total)
    expect(conference).toBeLessThanOrEqual(renumbered)
  })
})
