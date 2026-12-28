import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { Bill } from "components/db"
import type { BallotRecord } from "functions/src/shared"
import { BallotRecordProvider } from "./ballotRecord"
import { useStandsSummary, WhereItStandsPanel } from "./WhereItStands"

const mockFlags: Record<string, boolean> = {}
jest.mock("components/featureFlags", () => ({ useFlags: () => mockFlags }))
jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/bills/[court]/[billId]",
    asPath: "/bills/194/H5000",
    query: { court: "194", billId: "H5000" }
  })
}))
jest.mock("components/db/useBillStatus", () => ({
  ...jest.requireActual("components/db/useBillStatus"),
  useBillTracker: () => ({ result: undefined })
}))

// The real wording, so what a reader sees is what is tested.
const mockWords: Record<string, any> = {
  billPage: require("public/locales/en/billPage.json"),
  billStatus: require("public/locales/en/billStatus.json")
}
const mockT = (key: string, opts: Record<string, unknown> = {}): string => {
  const [ns, path] = key.includes(":") ? key.split(":") : ["billPage", key]
  const words = path
    .split(".")
    .reduce((at: any, part) => at?.[part], mockWords[ns])
  if (typeof words !== "string") return key
  return words
    .replace(/\$t\(([^)]+)\)/g, (_, inner) => mockT(inner, opts))
    .replace(/\{\{(\w+)\}\}/g, (_, name) => String(opts[name]))
}
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: mockT, i18n: { language: "en" } })
}))

const line = (Action: string, Branch: string, Date: string) => ({
  Action,
  Branch,
  Date
})
const HISTORY = [
  line(
    "Referred to the Special Joint Committee on Initiative Petitions",
    "House",
    "2026-02-05T00:00:00"
  ),
  line(
    "Hearing scheduled for 03/16/2026 from 10:00 AM-01:00 PM in A-2",
    "Joint",
    "2026-03-06T00:00:00"
  ),
  line("Placed on file", "House", "2026-05-07T00:00:00")
]
const petition = (history = HISTORY) =>
  ({
    id: "H5000",
    court: 194,
    history,
    content: { Title: "A Law about ponds", LegislationTypeName: "Bill" }
  } as unknown as Bill)

const ballot = (over: Partial<BallotRecord> = {}): BallotRecord => ({
  id: "25-00",
  electionYear: 2026,
  ballotStatus: "expectedOnBallot",
  ballotQuestionNumber: null,
  ...over
})

function Summary({ bill }: { bill: Bill }) {
  return <p data-testid="summary">{useStandsSummary(bill).text}</p>
}

const show = (bill: Bill, record: BallotRecord | null) =>
  render(
    <BallotRecordProvider value={record}>
      <Summary bill={bill} />
      <WhereItStandsPanel bill={bill} hasHearing />
    </BallotRecordProvider>
  )
const summary = () => screen.getByTestId("summary").textContent
const steps = () =>
  screen
    .getAllByRole("listitem")
    .map(li => li.querySelector(".name")?.textContent)

beforeAll(() =>
  jest.useFakeTimers({ now: Date.parse("2026-12-28T12:00:00-05:00") })
)
afterAll(() => {
  jest.useRealTimers()
})
afterEach(() => {
  for (const flag of Object.keys(mockFlags)) delete mockFlags[flag]
})

describe("Where an initiative petition stands", () => {
  it("became law by the voters, by the bill's own record", () => {
    show(
      petition([
        ...HISTORY,
        line(
          "Approved by people at state election, Chapter 282 of the Acts of 2026",
          "Joint",
          "2026-11-03T00:00:00"
        )
      ]),
      ballot()
    )
    expect(summary()).toBe("Became law, approved by voters")
    expect(steps()).toEqual([
      "Filed",
      "Heard in committeeMar 16, 2026",
      "Sent to the voters",
      "Approved by votersNov 3, 2026"
    ])
    expect(screen.getByText("Became law")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Approved by voters on Nov 3, 2026 · Chapter 282 of the Acts of 2026"
      )
    ).toBeInTheDocument()
    expect(screen.queryByText(/Governor|Placed on file/)).toBeNull()
  })

  it("became law by its ballot question's record, and says whose it is", () => {
    show(
      petition(),
      ballot({ ballotStatus: "accepted", ballotQuestionNumber: 3 })
    )
    expect(summary()).toBe("Became law, approved by voters")
    expect(
      screen.getByText("Approved by voters · Question 3, November 2026")
    ).toBeInTheDocument()
    expect(
      screen.getByText("From MAPLE's record of the ballot question.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /Official ballot question results/ })
    ).toHaveAttribute("href", expect.stringContaining("year_from:2026"))
  })

  it("was rejected by the voters", () => {
    show(
      petition(),
      ballot({ ballotStatus: "rejected", ballotQuestionNumber: 7 })
    )
    expect(summary()).toBe("Rejected by voters")
    expect(steps().pop()).toBe("Rejected by voters")
    expect(
      screen.getAllByText("Question 7, November 2026").length
    ).toBeGreaterThan(0)
  })

  it("did not go on the ballot, and shows no vote to come", () => {
    show(petition(), ballot({ ballotStatus: "failedToAppear" }))
    expect(summary()).toBe("Did not go on the ballot")
    expect(steps()).toEqual(["Filed", "Heard in committeeMar 16, 2026"])
    expect(
      screen.queryByRole("link", { name: /Official ballot question results/ })
    ).toBeNull()
  })

  it("has no result on MAPLE, and is not called placed on file", () => {
    show(petition(), ballot())
    expect(summary()).toBe("Initiative petition: MAPLE doesn't have the result")
    expect(steps()).toEqual([
      "Filed",
      "Heard in committeeMar 16, 2026",
      "Sent to the voters",
      "Approved or rejected by voters"
    ])
    expect(screen.getByText(/law proposed by voters/)).toBeInTheDocument()
    // Whether it got that far is not known, so nothing is "Not yet".
    expect(screen.queryByText(/Not yet|Placed on file/)).toBeNull()
  })

  it("is in its committee until that has heard it", () => {
    show(petition(HISTORY.slice(0, 1)), null)
    expect(summary()).toBe(
      "In committee (Special Joint Committee on Initiative Petitions)"
    )
  })

  it("links to the ballot question only where its pages are on", () => {
    const { unmount } = show(petition(), ballot())
    expect(screen.queryByText("See the ballot question")).toBeNull()
    unmount()
    mockFlags.ballotQuestions = true
    show(petition(), ballot())
    expect(
      screen.getByRole("link", { name: "See the ballot question" })
    ).toHaveAttribute("href", "/ballotQuestions/25-00")
  })

  it("leaves any other bill placed on file as it was", () => {
    show(
      petition([
        line(
          "Referred to the committee on Ponds",
          "House",
          "2026-02-05T00:00:00"
        ),
        HISTORY[2]
      ]),
      null
    )
    expect(summary()).toBe("Placed on file")
    expect(steps()).toContain("Sent to the Governor")
  })
})
