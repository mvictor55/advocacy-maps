import {
  deriveThreads,
  laterNumbers,
  lineageLinks,
  lineageReach,
  lineageRefs,
  studyOrders,
  ThreadBill,
  unknownRefs
} from "./threads"

const bill = (
  id: string,
  title: string,
  actions: string[],
  lastDate: string | null = null
): ThreadBill => ({ id, title, actions, lastDate })

describe("lineageRefs", () => {
  it.each([
    ["Accompanied a new draft, see H4746", ["H4746"]],
    ["Accompanied S43", ["S43"]],
    ["Accompanied by S36", ["S36"]],
    [
      "New draft of H78, H80, H86, H96, H103 and H104",
      ["H78", "H80", "H86", "H96", "H103", "H104"]
    ],
    ["New draft substituted, see S2608", ["S2608"]],
    ["New draft substituted (Rivera), see S2608", ["S2608"]],
    [
      "Committee recommended ought to pass with an amendment, substituting a new draft, see S2608",
      ["S2608"]
    ],
    [
      "Amended by substitution of bill with the same title, see H4500",
      ["H4500"]
    ],
    ["Reprinted, as amended, see S2619", ["S2619"]],
    ["S2608, reprinted as amended", ["S2608"]],
    ["Text of an amendment, see S2619", ["S2619"]],
    ["Text of H5472 amended, published as H5479", ["H5472", "H5479"]],
    ["Consolidated with H12", ["H12"]],
    ["Also based on S. 45", ["S45"]],
    ["See S2619", ["S2619"]]
  ])("reads %s", (action, refs) => {
    expect(lineageRefs(action)).toEqual(refs)
  })

  it.each([
    "Accompanied a study order, see H4678",
    "Accompanied a study order, see H4678 (under House Rule 24)",
    "Sections 1 to 3, inclusive, accompanied a study order, see H4678",
    "For majority report, see H5001",
    "For message, see H5002",
    "Reported on a part of H1",
    "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1",
    "Passed to be engrossed -see Roll Call #71 (Yeas 40 to Nays 0)",
    "Passed to be engrossed - 146 YEAS to 0 NAYS (See YEA and NAY No. 208)",
    "Reporting date extended to Wednesday, November 12, 2025",
    "Bill reported favorably by committee and referred to the committee on House Ways and Means"
  ])("reads no lineage in %s", action => {
    expect(lineageRefs(action)).toEqual([])
  })
})

describe("lineageLinks and unknownRefs", () => {
  it("quotes the action behind each link and skips a bill naming itself", () => {
    const b = bill("S2619", "t", [
      "S2608, reprinted   as amended",
      "Text of S2619 amended, see S2619"
    ])
    expect(lineageLinks(b)).toEqual([
      {
        kind: "lineage",
        from: "S2619",
        to: "S2608",
        action: "S2608, reprinted as amended"
      }
    ])
  })

  it("lists the bills lineage names that are not yet known", () => {
    const known = new Map(
      [
        bill("H1", "a", ["Accompanied a new draft, see H9"]),
        bill("H2", "b", ["Accompanied H1"]),
        bill("H3", "c", ["Accompanied a study order, see H8"])
      ].map(b => [b.id, b])
    )
    expect(unknownRefs(known)).toEqual(["H9"])
  })
})

describe("studyOrders", () => {
  it("finds the orders bills are sent to and the bills titled as one", () => {
    const orders = studyOrders([
      bill("H1", "An Act about ponds", ["Accompanied a study order, see H9"]),
      bill("S1", "An Act about roads", [
        "Accompanied a study order (under JR10), see S8"
      ]),
      bill("H7", "Study Order", []),
      bill(
        "H6",
        "Order relative to authorizing the joint committee on Ponds to make an investigation and study of certain current House documents",
        []
      )
    ])
    expect([...orders].sort()).toEqual(["H6", "H7", "H9", "S8"])
  })

  it("leaves a resolve for a study, and an order naming itself, alone", () => {
    const orders = studyOrders([
      bill(
        "H3",
        "Resolve providing for an investigation and study by a special commission relative to ponds",
        ["Accompanied a new draft, see H4"]
      ),
      bill("H9", "An Act about roads", ["Study order H9 reported"])
    ])
    expect(orders.size).toBe(0)
  })

  it("keeps a study order out of the bills to fetch next", () => {
    const known = new Map(
      [
        bill("H1", "An Act about ponds", [
          "Accompanied a study order, see H9",
          "Accompanied by H9",
          "Accompanied a new draft, see H4"
        ]),
        bill("H7", "Study Order", ["Accompanied by H2"])
      ].map(b => [b.id, b])
    )
    expect(unknownRefs(known)).toEqual(["H4"])
  })
})

describe("laterNumbers", () => {
  const bills = new Map(
    [
      bill("H1", "An Act about ponds", ["Accompanied a new draft, see H4"]),
      bill("S1", "An Act about ponds", ["Accompanied a new draft, see H4"]),
      bill("H2", "An Act about roads", ["Accompanied a study order, see H9"]),
      bill("H4", "An Act about ponds", [
        "New draft of H1 and S1",
        "New draft substituted, see H5"
      ]),
      bill("H5", "An Act about ponds", ["New draft of H4", "See S7"]),
      bill("H8", "An Act about bridges", ["New draft of H3"])
    ].map(b => [b.id, b])
  )

  it("counts the numbers the heard bills lead to, each once", () => {
    expect(laterNumbers(["H1", "S1", "H2"], bills)).toEqual(["H4", "H5", "S7"])
  })

  it("leaves out a number already heard and the study orders", () => {
    expect(laterNumbers(["H1", "H4", "H2"], bills)).toEqual(["S1", "H5", "S7"])
    expect(laterNumbers(["H2"], bills)).toEqual([])
  })

  it("gives each bill its own lineage, itself first", () => {
    const reach = lineageReach(bills)
    expect(reach("H1")).toEqual(["H1", "H4", "S1", "H5", "S7"])
    expect(reach("H2")).toEqual(["H2"])
    expect(reach("H8")).toEqual(["H8", "H3"])
    expect(reach("H99")).toEqual(["H99"])
  })
})

describe("deriveThreads", () => {
  it("leaves a bill nothing joins in a thread of its own", () => {
    const threads = deriveThreads([
      bill("H1", "An Act about one thing", ["Reporting date extended"]),
      bill("H2", "An Act about another", [])
    ])
    expect(threads.map(t => t.heard)).toEqual([["H1"], ["H2"]])
    expect(threads[0]).toMatchObject({ later: [], carriedBy: "H1", links: [] })
  })

  it("joins companions by title and says so", () => {
    const [thread] = deriveThreads([
      bill("H1", "An Act to protect ponds", []),
      bill("S1", "An Act protecting ponds", [])
    ])
    expect(thread.heard).toEqual(["H1", "S1"])
    expect(thread.links).toEqual([{ kind: "title", from: "S1", to: "H1" }])
  })

  it("does not join the bills a study order gathers", () => {
    const threads = deriveThreads([
      bill("H1", "An Act about ponds", ["Accompanied a study order, see H9"]),
      bill("H2", "An Act about roads", ["Accompanied a study order, see H9"])
    ])
    expect(threads.map(t => t.heard)).toEqual([["H1"], ["H2"]])
  })

  it("does not follow a study order a heard bill names as lineage does", () => {
    // The order's own record lists every bill it gathered, in lineage's words.
    const threads = deriveThreads(
      [
        bill("H1", "An Act about ponds", [
          "Accompanied a study order, see H9",
          "Accompanied by H9"
        ]),
        bill("H2", "An Act about roads", [])
      ],
      [bill("H9", "Study Order", ["Accompanied by H1", "Accompanied by H2"])]
    )
    expect(threads.map(t => [t.heard, t.later])).toEqual([
      [["H1"], []],
      [["H2"], []]
    ])
  })

  it("keeps a bill named by lineage but never fetched, by its number", () => {
    const [thread] = deriveThreads([
      bill("H1", "An Act about ponds", ["Accompanied a new draft, see H9"])
    ])
    expect(thread).toMatchObject({ heard: ["H1"], later: ["H9"] })
  })

  it("leaves out a fetched bill that no heard bill reaches", () => {
    const threads = deriveThreads(
      [bill("H1", "An Act about ponds", [])],
      [bill("H9", "An Act about roads", ["New draft of H7"])]
    )
    expect(threads).toEqual([
      { heard: ["H1"], later: [], carriedBy: "H1", links: [] }
    ])
  })

  /**
   * The Joint Committee on Advanced Information Technology, the Internet and
   * Cybersecurity's hearing of April 9, 2025: its nineteen bills and the
   * numbers they moved to, with the lineage actions the legislature recorded
   * for each (read in December 2026).
   */
  describe("on the April 9, 2025 data privacy hearing", () => {
    const privacy = "An Act establishing the Massachusetts Data Privacy Act"
    const comprehensive =
      "An Act establishing the Comprehensive Massachusetts Consumer Data Privacy Act"
    const biometric =
      "An Act to provide accountability in the use of biometric recognition technology and comprehensive enforcement"
    const pricing = "An Act relative to surveillance pricing in grocery stores"
    const toH4746 = ["Accompanied a new draft, see H4746"]
    const toS2516 = ["Accompanied a new draft, see S2516"]
    const heard = [
      bill(
        "H78",
        "An Act establishing the Massachusetts consumer data privacy act",
        toH4746,
        "2025-11-17"
      ),
      bill("H80", comprehensive, toH4746, "2025-11-17"),
      bill("H86", "An Act to protect location privacy", toH4746, "2025-11-17"),
      bill("H96", biometric, toH4746, "2025-11-17"),
      bill(
        "H103",
        "An Act to establish the Massachusetts neural data privacy protection act",
        toH4746,
        "2025-11-17"
      ),
      bill("H104", privacy, toH4746, "2025-11-17"),
      bill(
        "S29",
        "An Act to establish the Massachusetts Data Privacy Act",
        toS2516,
        "2025-05-12"
      ),
      bill("S33", comprehensive, toS2516, "2025-05-12"),
      bill("S45", privacy, toS2516, "2025-05-12"),
      bill(
        "S197",
        "An Act to protect safety and privacy by stopping the sale of location data",
        [
          "Bill reported favorably by committee as changed and referred to the committee on Senate Ways and Means"
        ],
        "2025-05-12"
      ),
      bill(
        "H99",
        pricing,
        ["Read second and ordered to a third reading"],
        "2025-08-18"
      ),
      bill(
        "S47",
        pricing,
        ["Accompanied a new draft, see S2515"],
        "2025-05-12"
      ),
      bill("S36", biometric, ["Accompanied S43"], "2025-05-12"),
      bill(
        "S43",
        "An Act to protect personal biometric data",
        ["Accompanied by S36"],
        "2025-05-12"
      ),
      bill(
        "H93",
        "An Act relative to protecting sensitive information from security breaches",
        [
          "Bill reported favorably by committee and referred to the committee on House Ways and Means"
        ],
        "2025-07-21"
      ),
      bill(
        "S39",
        "An Act protecting sensitive personal information from breaches and other cybersecurity incidents",
        ["Accompanied S49"],
        "2025-05-12"
      ),
      bill(
        "S49",
        "An Act relative to cybersecurity and artificial intelligence",
        ["Accompanied by S39"],
        "2025-05-12"
      ),
      bill(
        "H98",
        "An Act relative to internet privacy rights for children",
        ["Reporting date extended to Wednesday, November 12, 2025"],
        "2025-07-30"
      ),
      bill(
        "H73",
        "An Act relative to filing slander against anonymous parties on the internet",
        ["Accompanied a study order, see H4678"],
        "2025-11-03"
      )
    ]
    const others = [
      bill(
        "H4746",
        "An Act establishing the Massachusetts consumer data privacy act",
        ["New draft of H78, H80, H86, H96, H103 and H104"],
        "2025-11-17"
      ),
      bill(
        "S2516",
        "An Act establishing the Massachusetts data privacy act",
        ["New draft of S29, S33 and S45", "New draft substituted, see S2608"],
        "2025-09-25"
      ),
      bill(
        "S2608",
        "An Act establishing the Massachusetts data privacy act",
        [
          "Recommended new draft for S2516",
          "Substituted as a new draft for S2516",
          "Reprinted, as amended, see S2619"
        ],
        "2025-09-25"
      ),
      bill(
        "S2619",
        "An Act establishing the Massachusetts data privacy act",
        [
          "S2608, reprinted as amended",
          "Passed to be engrossed -see Roll Call #71 (Yeas 40 to Nays 0)",
          "Committee recommended ought to pass with an amendment, striking out all after the enacting clause and inserting the text of H5472,",
          "Text of H5472 amended, published as H5479",
          "Passed to be engrossed - 146 YEAS to 0 NAYS (See YEA and NAY No. 208)"
        ],
        "2026-06-17"
      ),
      bill(
        "H5472",
        "An Act establishing the Massachusetts consumer data privacy act",
        ["Text of an amendment, see S2619", "Published as amended, see H5479"],
        "2026-06-04"
      ),
      bill(
        "H5479",
        "An Act establishing the Massachusetts consumer data privacy act",
        ["H5472, published as amended", "See S2619"],
        "2026-06-04"
      ),
      bill("S2515", pricing, ["New draft of S47"], "2025-05-12")
    ]
    const threads = deriveThreads(heard, others)
    const of = (id: string) => threads.find(t => t.heard.includes(id))!

    it("finds seven threads", () => {
      expect(threads).toHaveLength(7)
    })

    it("follows the data privacy bills to the bill in conference", () => {
      const thread = of("H78")
      expect(thread.heard).toEqual([
        "H78",
        "H80",
        "H86",
        "H96",
        "H103",
        "H104",
        "S29",
        "S33",
        "S45",
        "S36",
        "S43"
      ])
      expect([...thread.later].sort()).toEqual(
        ["H4746", "H5472", "H5479", "S2516", "S2608", "S2619"].sort()
      )
      expect(thread.carriedBy).toBe("S2619")
    })

    it("joins the biometric bills to it through a shared title", () => {
      // H96 went into the House data privacy draft; its Senate companion,
      // S36, went into a separate biometrics bill, S43. The record joins
      // the two policies, where a reader might keep them apart.
      expect(of("S43")).toBe(of("H78"))
      expect(of("H78").links).toContainEqual({
        kind: "title",
        from: "S36",
        to: "H96"
      })
    })

    it("keeps apart bills on one subject that nothing on record joins", () => {
      expect(of("H93").heard).toEqual(["H93"])
      expect(of("S39").heard).toEqual(["S39", "S49"])
      expect(of("S39").carriedBy).toBe("S49")
    })

    it("pairs companions and follows one of them to its new draft", () => {
      expect(of("H99")).toMatchObject({
        heard: ["H99", "S47"],
        later: ["S2515"],
        // Reported; H99 still waits in committee.
        carriedBy: "S2515"
      })
    })

    it("leaves the rest alone, the bill sent to study included", () => {
      expect(of("S197").heard).toEqual(["S197"])
      expect(of("H98").heard).toEqual(["H98"])
      expect(of("H73")).toMatchObject({ heard: ["H73"], later: [] })
    })
  })
})
