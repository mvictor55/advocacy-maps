import { OTHER_PART } from "../shared"
import { placeSession, SessionBill, SessionHearing } from "./placeSession"

const bill = (
  id: string,
  {
    hearings = [],
    actions = [],
    committee,
    title = `An Act about ${id}`
  }: {
    hearings?: number[]
    actions?: string[]
    committee?: string
    title?: string
  } = {}
): SessionBill => ({
  id,
  title,
  hearingIds: hearings.map(n => `hearing-${n}`),
  history: actions.map(Action => ({ Action })),
  ...(committee ? { currentCommittee: { id: committee } } : {})
})

const hearing = (
  eventId: number,
  CommitteeCode: string,
  bills: (string | { id: string; title: string })[] = [],
  { year = 2025, court = 194 }: { year?: number; court?: number } = {}
): SessionHearing => ({
  eventId,
  startsAt: Date.UTC(year, 5, 3, 14),
  host: { CommitteeCode, GeneralCourtNumber: court },
  bills: bills.map(b => (typeof b === "string" ? { id: b, title: "" } : b))
})

// Housing's committee is J28, schools' J14, taxes' J26, transportation's J27 and
// insurance's J11; no issue has X99.
const place = async (
  bills: SessionBill[],
  hearings: SessionHearing[],
  court = 194
) => Object.fromEntries(await placeSession(court, bills, hearings))

describe("placeSession, where the parts are hearings", () => {
  it("puts a heard bill under its hearing's issue, whatever committee has it now", async () => {
    expect(
      await place(
        [bill("H1", { hearings: [9001], committee: "J26" })],
        [hearing(9001, "J14", ["H1"])]
      )
    ).toEqual({ H1: [{ issue: "schools", part: 9001 }] })
  })

  it("puts a later number where the bill it came from was heard", async () => {
    const places = await place(
      [
        bill("H1", {
          hearings: [9001],
          actions: ["Accompanied a new draft, see H40"]
        }),
        bill("H40", { actions: ["New draft of H1"], committee: "H34" }),
        bill("S50", { actions: ["Substituted as a new text of H40"] })
      ],
      [hearing(9001, "J14", ["H1"])]
    )
    const roof = [{ issue: "schools", part: 9001 }]
    expect(places).toEqual({ H1: roof, H40: roof, S50: roof })
  })

  it("puts a bill of a hearing two issues share under both, its page's first", async () => {
    // The insurance committee's hearing on auto insurance, which
    // transportation lists too. A bill's page names transportation.
    expect(
      await place(
        [bill("H2", { hearings: [5187] })],
        [hearing(5187, "J11", ["H2"])]
      )
    ).toEqual({
      H2: [
        { issue: "transportation", part: 5187 },
        { issue: "insurance", part: 5187 }
      ]
    })
  })

  it("puts a bill heard twice under both hearings, but not one no issue holds", async () => {
    expect(
      await place(
        [bill("H3", { hearings: [9001, 9002, 9003] })],
        [
          hearing(9001, "J14", ["H3"]),
          hearing(9002, "J14", ["H3"]),
          hearing(9003, "X99", ["H3"])
        ]
      )
    ).toEqual({
      H3: [
        { issue: "schools", part: 9001 },
        { issue: "schools", part: 9002 }
      ]
    })
  })

  it("does not take the hearing of an earlier session's bill of the same number", async () => {
    const hearings = [
      hearing(4626, "J26", ["H78", "H79"], { year: 2023, court: 193 }),
      hearing(9001, "J14", ["H78"])
    ]
    // H78's record names the 2023 hearing in place of its own, which has it on
    // its agenda. H79 was not heard this session: its committee has it.
    expect(
      await place(
        [
          bill("H78", { hearings: [4626] }),
          bill("H79", { hearings: [4626], committee: "J27" })
        ],
        hearings
      )
    ).toEqual({
      H78: [{ issue: "schools", part: 9001 }],
      H79: [{ issue: "transportation", part: null }]
    })
  })

  it("puts a bill with no hearing yet under its committee's issue, and no part", async () => {
    expect(await place([bill("H4", { committee: "J14" })], [])).toEqual({
      H4: [{ issue: "schools", part: null }]
    })
  })

  it("gives a bill in no issue no place, and still says so", async () => {
    expect(
      await place(
        [bill("H5"), bill("H6", { hearings: [9003], committee: "X99" })],
        [hearing(9003, "X99", ["H6"])]
      )
    ).toEqual({ H5: [], H6: [] })
  })
})

describe("placeSession, for an issue whose bills are sorted one by one", () => {
  // H1573 is under "Other housing bills" and H5000 under zoning, in
  // functions/src/shared/sortedBills/194/housing.ts.
  it("goes by where each was sorted, and says of the rest that it is not", async () => {
    expect(
      await place(
        [
          bill("H1573", { hearings: [9001] }),
          bill("H9001", { hearings: [9001] }),
          bill("H9002", { actions: ["New draft of H1573"], committee: "H34" })
        ],
        [hearing(9001, "J28", ["H1573", "H9001"])]
      )
    ).toEqual({
      H1573: [{ issue: "housing", part: OTHER_PART }],
      H9001: [{ issue: "housing", part: null }],
      H9002: [{ issue: "housing", part: OTHER_PART }]
    })
  })

  it("puts a bill another committee heard where it was sorted, first", async () => {
    // The revenue committee's hearing on housing taxes. H3166 is under
    // affordable housing, and H9003 is in no file.
    expect(
      await place(
        [
          bill("H3166", { hearings: [5366] }),
          bill("H9003", { hearings: [5366] })
        ],
        [hearing(5366, "J26", ["H3166", "H9003"])]
      )
    ).toEqual({
      H3166: [
        { issue: "housing", part: 5240 },
        { issue: "taxes", part: 5366 }
      ],
      H9003: [{ issue: "taxes", part: 5366 }]
    })
  })

  it("gives a bill sorted under an issue that goes by its hearings no part there", async () => {
    // S2701 is under older adults, in sortedBills/194/elsewhere.ts.
    expect(
      await place(
        [bill("S2701", { hearings: [9001] })],
        [hearing(9001, "J28", ["S2701"])]
      )
    ).toEqual({
      S2701: [
        { issue: "older-adults", part: null },
        { issue: "housing", part: null }
      ]
    })
  })

  it("sorts a petition whose committee no issue has", async () => {
    expect(
      await place(
        [bill("H5000", { hearings: [5598] })],
        [hearing(5598, "X99", ["H5000"])]
      )
    ).toEqual({ H5000: [{ issue: "housing", part: 5367 }] })
  })
})

describe("placeSession, where the parts are the standing list's", () => {
  // Home insurance, under insurance (J11), was drawn from hearing 5372 of the
  // session before, which housing lists too.
  const before = hearing(5372, "J11", [
    { id: "H100", title: "An Act to insure old roofs" }
  ])
  const next = (id: number, code: string, bills: string[]) =>
    hearing(id, code, bills, { year: 2027, court: 195 })

  it("puts a bill filed again where its title was heard, heard yet or not", async () => {
    const title = "An Act insuring old roofs"
    expect(
      await place(
        [
          bill("H1", { title, committee: "J11" }),
          bill("H2", { title, hearings: [9101] }),
          bill("H3", { committee: "J11" }),
          // The title of another issue's: it stays in its own.
          bill("H4", { title, committee: "J28" }),
          bill("H5", { title })
        ],
        [before, next(9101, "J11", ["H2"])],
        195
      )
    ).toEqual({
      H1: [{ issue: "insurance", part: 5372 }],
      H2: [{ issue: "insurance", part: 5372 }],
      H3: [{ issue: "insurance", part: null }],
      H4: [{ issue: "housing", part: null }],
      H5: []
    })
  })

  it("keeps a later number under a new title with the bill it came from", async () => {
    const places = await place(
      [
        bill("H1", {
          title: "An Act insuring old roofs",
          hearings: [9101],
          actions: ["Accompanied a new draft, see H40"]
        }),
        bill("H40", { actions: ["New draft of H1"] })
      ],
      [before, next(9101, "J11", ["H1"])],
      195
    )
    expect(places.H40).toEqual([{ issue: "insurance", part: 5372 }])
  })

  it("does not take the session before's hearing of a bill's number", async () => {
    expect(
      await place([bill("H100", { hearings: [5372] })], [before], 195)
    ).toEqual({ H100: [] })
  })
})
