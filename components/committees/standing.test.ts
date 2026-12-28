import { renderHook } from "@testing-library/react"
import type { Bill, BillHistory } from "../db"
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

describe("where a listed bill stands", () => {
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
