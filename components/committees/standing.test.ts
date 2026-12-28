import { renderHook } from "@testing-library/react"
import { createElement } from "react"
import type { BallotRecord } from "../../functions/src/shared"
import type { Bill, BillHistory } from "../db"
import { BallotRecordProvider } from "../bill/v2/ballotRecord"
import { useStandsSummary } from "../bill/v2/WhereItStands"
import { standsOf, standsWords } from "./standing"

jest.mock("next/router", () => ({ useRouter: () => ({ query: {} }) }))
jest.mock("../db/useBillStatus", () => ({ useBillTracker: jest.fn() }))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: mockT })
}))
const mockT = (key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key

const history = (...lines: [branch: string, action: string][]) =>
  lines.map(([Branch, Action], i) => ({
    Branch,
    Action,
    Date: `2026-0${i + 1}-10T00:00:00`
  })) as BillHistory

const PONDS: [string, string] = ["House", "Referred to the committee on Ponds"]
const OUT: [string, string] = [
  "House",
  "Bill reported favorably by committee and referred to the committee on House Ways and Means"
]

const cases: Record<string, [string, BillHistory]> = {
  "just filed": ["Bill", []],
  "sent to a chamber's committee": [
    "Bill",
    history(["House", "Referred to the committee on House Ways and Means"])
  ],
  reported: ["Bill", history(PONDS, OUT)],
  "passed by one chamber": [
    "Bill",
    history(PONDS, OUT, ["House", "Read third and passed to be engrossed"])
  ],
  "passed by the other first": [
    "Bill",
    history(
      ["Senate", "Referred to the committee on Ponds"],
      ["Senate", "Read third and passed to be engrossed"]
    )
  ],
  redrafted: [
    "Bill",
    history(PONDS, ["House", "New draft substituted, see H4746"])
  ],
  studied: [
    "Bill",
    history(PONDS, ["House", "Accompanied a study order, see H4900"])
  ],
  "in conference": [
    "Bill",
    history(PONDS, OUT, [
      "Senate",
      "Committee of conference appointed (Brandt)"
    ])
  ],
  "sent back": [
    "Bill",
    history(PONDS, OUT, [
      "Executive",
      "Governor returned to the House with recommendation of amendment"
    ])
  ],
  vetoed: [
    "Bill",
    history(PONDS, OUT, [
      "Executive",
      "Governor returned to the House with veto"
    ])
  ],
  "placed on file": ["Bill", history(PONDS, ["House", "Placed on file"])],
  "left when the session ended": [
    "Bill",
    history(PONDS, ["House", "No further action taken"])
  ],
  signed: [
    "Bill",
    history(PONDS, OUT, [
      "Executive",
      "Signed by the Governor, Chapter 20 of the Acts of 2026"
    ])
  ],
  "an order": ["Order", history(["House", "Order adopted"])],
  "an order not adopted": ["Order", history(PONDS)],
  "an amendment": ["Amendment", history(PONDS)]
}

const PETITION: [string, string] = [
  "Joint",
  "Referred to the Special Joint Committee on Initiative Petitions"
]
const onBallot = (
  ballotStatus: BallotRecord["ballotStatus"],
  electionYear = 2024
): BallotRecord => ({
  id: "25-01",
  electionYear,
  ballotStatus,
  ballotQuestionNumber: 4
})
const FILED: [string, string] = ["House", "Placed on file"]

/** Initiative petitions, with the record of the ballot question where MAPLE
 * has one, and what the list says. */
const petitions: Record<
  string,
  [lines: BillHistory, ballot: BallotRecord | null, stands: string]
> = {
  "before the Legislature": [history(PETITION), null, "inCommittee"],
  "on a ballot to come": [
    history(PETITION, FILED),
    onBallot("expectedOnBallot", 2098),
    "toVoters"
  ],
  "approved, by its history": [
    history(PETITION, FILED, [
      "Joint",
      "Approved by people at state election, Chapter 282 of the Acts of 2026"
    ]),
    null,
    "lawByVoters"
  ],
  "approved, by its ballot record": [
    history(PETITION, FILED),
    onBallot("accepted"),
    "lawByVoters"
  ],
  rejected: [history(PETITION, FILED), onBallot("rejected"), "rejected"],
  "not on the ballot": [
    history(PETITION, FILED),
    onBallot("failedToAppear"),
    "notOnBallot"
  ],
  "with no result on record": [history(PETITION, FILED), null, "noResult"]
}

describe("where a listed bill stands", () => {
  it.each(Object.entries(petitions))(
    "says what an initiative petition's own page says: %s",
    (_, [lines, ballot, expected]) => {
      const bill = {
        id: "H5000",
        history: lines,
        content: { LegislationTypeName: "Bill" }
      } as unknown as Bill
      const { result } = renderHook(() => useStandsSummary(bill), {
        wrapper: ({ children }) =>
          createElement(BallotRecordProvider, { value: ballot }, children)
      })
      const stands = standsOf({
        id: bill.id,
        type: "Bill",
        history: lines,
        ballot
      })
      expect(stands).toBe(expected)
      // Its page adds the committee's name.
      expect(result.current.text).toContain(
        standsWords(mockT, stands).replace("billStatus:stage.inCommittee", "")
      )
    }
  )

  it.each(Object.entries(cases))(
    "says what the bill's own page says: %s",
    (_, [type, lines]) => {
      const bill = {
        id: "H1234",
        history: lines,
        content: { LegislationTypeName: type }
      } as unknown as Bill
      const { result } = renderHook(() => useStandsSummary(bill))
      const listed = standsWords(
        mockT,
        standsOf({ id: "H1234", type, history: lines })
      )
      // Its page adds the chapter a law became.
      expect(result.current.text.replace(/, Chapter.*/, "")).toBe(listed)
    }
  )

  it("tells each of them apart", () => {
    const said = Object.values(cases).map(([type, lines]) =>
      standsOf({ id: "H1234", type, history: lines })
    )
    expect(said).toEqual([
      "filed",
      "filed",
      "advanced",
      "passed:House",
      "passed:Senate",
      "continues:H4746",
      "study",
      "conference:2026-03-10",
      "sentBackAmended",
      "vetoed",
      "onFile",
      "sessionEnded",
      "law",
      "adopted",
      "filed",
      "recorded:Amendment"
    ])
  })

  it("leaves out the committee's name, which the page is about", () => {
    const stands = standsOf({ id: "H1", type: "Bill", history: history(PONDS) })
    expect(standsWords(mockT, stands)).toBe("billStatus:stage.inCommittee")
  })
})
