import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import { Bill } from "components/db"
import type { BallotRecord } from "functions/src/shared"
import { BallotRecordProvider } from "./ballotRecord"
import {
  StandsWords,
  useStandsSummary,
  WhereItStandsPanel
} from "./WhereItStands"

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

/** What the top of the page says. */
function Summary({ bill }: { bill: Bill }) {
  const summary = useStandsSummary(bill)
  return (
    <p data-testid="summary">
      <StandsWords summary={summary} court={bill.court} />
    </p>
  )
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
    // The top says it became law; the chapter is all that is left to add.
    expect(screen.getAllByText(/Became law/)).toHaveLength(1)
    expect(
      screen.getByText("Chapter 282 of the Acts of 2026")
    ).toBeInTheDocument()
    expect(screen.queryByText(/Governor|Placed on file/)).toBeNull()
  })

  it("became law by its ballot question's record, and says whose it is", () => {
    show(
      petition(),
      ballot({ ballotStatus: "accepted", ballotQuestionNumber: 3 })
    )
    expect(summary()).toBe("Became law, approved by voters")
    expect(screen.getAllByText("Question 3, November 2026")).toHaveLength(1)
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
    expect(screen.getAllByText("Question 7, November 2026")).toHaveLength(1)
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

describe("the note a step opens", () => {
  const ON = "2025-06-02T00:00:00"
  const panel = (lines: [action: string, branch: string][]) => {
    const history = lines.map(([action, branch]) => line(action, branch, ON))
    return render(
      <>
        <Summary bill={petition(history)} />
        <WhereItStandsPanel
          bill={petition(history)}
          hasHearing={false}
          now={new Date("2025-07-01T12:00:00Z")}
        />
      </>
    )
  }
  const REFERRED: [string, string] = [
    "Referred to the committee on Housing",
    "House"
  ]
  const REPORTED: [string, string] = [
    "Bill reported favorably by committee and referred to the committee on House Ways and Means",
    "House"
  ]
  /** Opens the note of the step or status named, and reads it. */
  const open = (name: string | RegExp) => {
    fireEvent.focus(screen.getByRole("button", { name }))
    return {
      title: screen.getByRole("tooltip").querySelector("h3")?.textContent,
      text: screen.getByRole("tooltip").textContent
    }
  }

  it("is titled with the step's own words, and says the Legislature's in the text", () => {
    panel([REFERRED, REPORTED])
    const { title, text } = open("Advanced by a committee")
    expect(title).toBe("Advanced by a committee")
    expect(text).toContain(
      "The Legislature calls this being reported favorably. The committee recommended that the bill"
    )
    // And its line of the record, as before.
    expect(text).toContain(REPORTED[0])
  })

  it.each([
    [
      "Passed the House",
      "The Legislature calls this being passed to be engrossed",
      [["Passed to be engrossed", "House"]]
    ],
    [
      "Sent to the Governor",
      "which the Legislature calls enacting it",
      [
        ["Passed to be engrossed", "House"],
        ["Passed to be engrossed", "Senate"],
        ["Enacted", "House"],
        ["Enacted and laid before the Governor", "Senate"]
      ]
    ],
    [
      "Sent to study",
      "The Legislature calls this a study order",
      [["Accompanied a study order, see H5100", "House"]]
    ],
    [
      "Placed on file",
      "Set aside without further action",
      [["Placed on file", "House"]]
    ]
  ] as [string, string, [string, string][]][])(
    "matches for %s",
    (step, words, lines) => {
      panel([REFERRED, REPORTED, ...lines])
      const { title, text } = open(step)
      expect(title).toBe(step)
      expect(text).toContain(words)
    }
  )

  it("matches for a conference committee, whose status adds the day", () => {
    panel([
      REFERRED,
      REPORTED,
      ["Passed to be engrossed", "House"],
      ["Passed to be engrossed", "Senate"],
      ["Committee of conference appointed (Smith-Jones-Lee)", "House"]
    ])
    const { title } = open(/^In a conference committee/)
    expect(title).toBe("In a conference committee")
  })
})

describe("how a bill came out", () => {
  const filed: [string, string] = [
    "Referred to the committee on Housing",
    "2025-02-27T00:00:00"
  ]
  const came = (...lines: [action: string, date: string][]) =>
    show(
      petition(
        [filed, ...lines].map(([action, date]) => line(action, "House", date))
      ),
      null
    )

  it.each([
    [
      "Signed by the Governor, Chapter 82 of the Acts of 2026",
      "Became law, Chapter 82 of the Acts of 2026"
    ],
    [
      "Signed (in part) by the Governor, Chapter 9 of the Acts of 2026",
      "Became law, Chapter 9 of the Acts of 2026 (in part)"
    ],
    ["Accompanied a study order, see H5100", "Sent to study"],
    ["Placed on file", "Placed on file"],
    ["Accompanied a new draft, see H4746", "Continues as H.4746"]
  ])("is said at the top and not again under the steps: %s", (action, said) => {
    came([action, "2026-06-26T00:00:00"])
    expect(summary()).toBe(said)
    const panel = document.getElementById("where-it-stands")!
    expect(panel).not.toHaveTextContent(said)
    expect(panel).not.toHaveTextContent(/H\.4746|H\.5100/)
  })

  it("leads on to the bill it continues as, and explains a new draft", () => {
    came(["Accompanied a new draft, see H4746", "2026-06-26T00:00:00"])
    expect(screen.getByRole("link", { name: "H.4746" })).toHaveAttribute(
      "href",
      "/bills/194/H4746"
    )
    fireEvent.focus(screen.getByRole("button", { name: "Continues as" }))
    const note = screen.getByRole("tooltip")
    expect(note).toHaveTextContent("A rewritten version of a bill")
    expect(note).toHaveTextContent("Accompanied a new draft, see H4746")
  })
})
