import { aliveAs } from "./aliveAs"
import { areCompanions } from "./companions"
import { ThreadBill } from "./lineage"
import { lastDone, proposalStands, setAsideBy } from "./stands"

/** Bills of the 2025-2026 session as the Legislature's record has them. */
const RECORD: Record<string, { title: string; lines: string[][] }> = {
  H3121: {
    title: "An Act ending large investor control of homes in Massachusetts",
    lines: [
      ["2025-02-27", "House", "Referred to the committee on Revenue"],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-09-04",
        "Joint",
        "Hearing scheduled for 09/15/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      ["2026-03-09", "House", "Accompanied a study order, see H5182"]
    ]
  },
  S1999: {
    title: "An Act ending large investor control of homes in Massachusetts",
    lines: [
      ["2025-02-27", "Senate", "Referred to the committee on Revenue"],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-09-04",
        "Joint",
        "Hearing scheduled for 09/15/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2025-12-18",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  },
  H2020: {
    title:
      "An Act relative to rental protections for elderly, disabled and low-to-middle income tenants",
    lines: [
      ["2025-02-27", "House", "Referred to the committee on The Judiciary"],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-10-10",
        "Joint",
        "Hearing scheduled for 10/21/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "",
        "House",
        "Reported by committee to Clerk’s Office for processing, will accompany a study order"
      ],
      [
        "2026-03-26",
        "House",
        "Accompanied a study order, see H5281 (under House Rule 27)"
      ]
    ]
  },
  S1152: {
    title:
      "An Act relative to rental protections for elderly, disabled and low-to-middle income tenants",
    lines: [
      ["2025-02-27", "Senate", "Referred to the committee on The Judiciary"],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-10-10",
        "Joint",
        "Hearing scheduled for 10/21/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2026-02-05",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  },
  H2216: {
    title:
      "An Act relative to the administration of anti-psychotic or other psychotropic substances to nursing home residents",
    lines: [
      [
        "2025-02-27",
        "House",
        "Referred to the committee on Mental Health, Substance Use and Recovery"
      ],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-10-03",
        "Joint",
        "Hearing scheduled for 10/14/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2026-01-12",
        "House",
        "Reporting date extended to Wednesday, March 18, 2026"
      ],
      [
        "",
        "House",
        "Reported by committee to Clerk’s Office for processing, will accompany a study order"
      ],
      [
        "2026-04-23",
        "House",
        "Accompanied a study order, see H5338 (under House Rule 27)"
      ]
    ]
  },
  S1420: {
    title:
      "An Act relative to the administration of anti-psychotic or other psychotropic substances to nursing home residents",
    lines: [
      [
        "2025-02-27",
        "Senate",
        "Referred to the committee on Mental Health, Substance Use and Recovery"
      ],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-10-03",
        "Joint",
        "Hearing scheduled for 10/14/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2026-01-12",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Health Care Financing"
      ],
      ["2026-02-26", "Senate", "Accompanied a study order, see S2972"]
    ]
  },
  H2440: {
    title:
      "An Act protecting children from harmful diet pills and muscle-building supplements",
    lines: [
      ["2025-02-27", "House", "Referred to the committee on Public Health"],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-06-06",
        "Joint",
        "Hearing scheduled for 06/11/2025 from 09:00 AM-01:00 PM in A-1"
      ],
      [
        "2025-09-11",
        "House",
        "Reporting date extended to Thursday, October 9, 2025"
      ],
      ["2025-10-16", "House", "Accompanied by H2530"],
      [
        "2025-10-16",
        "House",
        "Reported favorably by committee and referred to the committee on Health Care Financing"
      ],
      [
        "2025-12-08",
        "House",
        "Reporting date extended to Wednesday, March 18, 2026"
      ],
      [
        "2026-03-19",
        "House",
        "Reporting date extended to Monday, June 15, 2026"
      ],
      [
        "2026-06-17",
        "House",
        "Reporting date extended to Friday, July 31, 2026"
      ]
    ]
  },
  H2530: {
    title:
      "An Act protecting children from harmful diet pills and muscle-building supplements",
    lines: [
      ["2025-02-27", "House", "Referred to the committee on Public Health"],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-06-06",
        "Joint",
        "Hearing scheduled for 06/11/2025 from 09:00 AM-01:00 PM in A-1"
      ],
      [
        "2025-09-11",
        "House",
        "Reporting date extended to Thursday, October 9, 2025"
      ],
      ["2025-10-16", "House", "Accompanied H2440"]
    ]
  },
  S1620: {
    title:
      "An Act protecting children from harmful diet pills and muscle-building supplements",
    lines: [
      ["2025-02-27", "Senate", "Referred to the committee on Public Health"],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-06-06",
        "Joint",
        "Hearing scheduled for 06/11/2025 from 09:00 AM-01:00 PM in A-1"
      ],
      [
        "2026-03-19",
        "Senate",
        "Reporting date extended to Friday July 31, 2026"
      ],
      [
        "2026-08-20",
        "Senate",
        "Accompanied a study order (under JR10), see S3258"
      ]
    ]
  },
  S1437: {
    title: "An Act providing exemptions under the MBTA communities law",
    lines: [
      [
        "2025-02-27",
        "Senate",
        "Referred to the committee on Municipalities and Regional Government"
      ],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-07-17",
        "Joint",
        "Hearing scheduled for 07/29/2025 from 01:00 PM-05:00 PM in Gardner Auditorium"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:00 PM in Gardner Auditorium and Virtual"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:15 PM in Gardner Auditorium and Virtual"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:05 PM in Gardner Auditorium and Virtual"
      ],
      ["2025-10-27", "Senate", "Accompanied a study order, see S2669"],
      [
        "2025-10-30",
        "Joint",
        "Hearing scheduled for 07/29/2025 from 01:00 PM-06:05 PM in Gardner Auditorium"
      ]
    ]
  },
  H56: {
    title: "An Act empowering municipalities and local governments",
    lines: [
      [
        "2025-07-17",
        "House",
        "Read; and referred, as relates to sections 1 to 17, inclusive, 20 to 44, inclusive, 73 to 82, inclusive, and 87 to the committee on Municipalities and Regional Government"
      ],
      ["2025-07-31", "Senate", "Senate concurred"],
      [
        "2025-07-17",
        "House",
        "Read; and referred, as relates to sections 18, 19, 83, 84, and 88 to the committee on Public Service"
      ],
      ["2025-07-31", "Senate", "Senate concurred"],
      [
        "2025-07-17",
        "House",
        "Read; and referred, as relates to sections 45 to 72, inclusive, 85 and 86, to the committee on Revenue"
      ],
      ["2025-07-31", "Senate", "Senate concurred"],
      [
        "2025-08-01",
        "Joint",
        "Hearing scheduled (Municipalities and Regional Government) to 09/09/2025 from 01:00 PM-05:00 PM in A-1 and Virtual"
      ],
      [
        "2025-08-21",
        "Joint",
        "Hearing rescheduled (Joint Committee on Municipalities and Regional Government) to 10/28/2025 from 01:00 PM-05:00 PM in B-1 and Virtual"
      ],
      [
        "2025-09-11",
        "Joint",
        "Hearing scheduled (Joint Committee on Public Service) for 09/22/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2025-09-22",
        "Joint",
        "Hearing rescheduled (Joint Committee on Public Service) 09/22/2025 from 01:00 PM-03:10 PM in A-2 and Virtual"
      ],
      [
        "2025-10-28",
        "Joint",
        "Hearing scheduled for 11/07/2025 from 10:00 AM-02:00 PM in Gardner Auditorium"
      ],
      [
        "2025-11-26",
        "House",
        "Reporting date extended to Friday, February 13, 2026 (sections 1 to 17, inclusive, 20 to 44, inclusive, 73 to 82, inclusive, and 87)"
      ],
      [
        "2025-12-18",
        "House",
        "Sections 45 to 72, inclusive, 85 and 86, accompanied a study order, see H4850"
      ],
      ["2025-12-18", "House", "Reported from the committee on House Rules"],
      ["2025-12-18", "House", "Reported on the residue of H4850"],
      [
        "2025-12-18",
        "House",
        "Sections 45 to 72, inclusive, 85 and 86, recommitted to the committee on Revenue"
      ],
      [
        "2026-02-17",
        "House",
        "Reporting date extended to Friday, March 13, 2026 (sections 45 to 72, inclusive, 85 and 86)"
      ],
      [
        "2026-02-19",
        "House",
        "Reported from the committee on Municipalities and Regional Government (as relates to sections 1 to 17, inclusive, 20 to 44, inclusive, 73 to 82, inclusive, and 87)"
      ],
      ["2026-02-19", "House", "Accompanied a new draft, see H5131"],
      [
        "2026-03-09",
        "House",
        "Reported date extended to Wednesday, March 18, 2026 (sections 45 to 72, inclusive, 85 and 86)"
      ],
      [
        "2026-04-02",
        "House",
        "Reported from the committee on Public Service (as relates to sections 18, 19, 83, 84 and 88), published as H5321"
      ],
      [
        "2026-05-14",
        "House",
        "Sections 45 to 72, inclusive, 85 and 86, accompanied a study order, see H5394"
      ]
    ]
  },
  H1372: {
    title: "An Act to improve health care cost accountability",
    lines: [
      [
        "2025-02-27",
        "House",
        "Referred to the committee on Health Care Financing"
      ],
      ["2025-02-27", "Senate", "Senate concurred"],
      [
        "2025-05-22",
        "Joint",
        "Hearing scheduled for 06/02/2025 from 11:00 AM-03:00 PM in Gardner Auditorium"
      ]
    ]
  },
  S905: {
    title: "An Act to improve health care cost accountability",
    lines: [
      [
        "2025-02-27",
        "Senate",
        "Referred to the committee on Health Care Financing"
      ],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-05-22",
        "Joint",
        "Hearing scheduled for 06/02/2025 from 11:00 AM-03:00 PM in Gardner Auditorium"
      ],
      ["2026-01-29", "Senate", "Accompanied a study order, see S2931"]
    ]
  },
  H2328: {
    title:
      "An Act enabling cities and towns to stabilize rents and protect tenants",
    lines: [
      [
        "2025-02-27",
        "House",
        "Referred to the committee on Municipalities and Regional Government"
      ],
      [
        "",
        "House",
        "Reported by committee to Clerk’s Office for processing, will accompany a study order"
      ],
      ["2025-02-27", "Senate", "Senate concurred"],
      ["2025-07-07", "House", "Discharged to the committee on Housing"],
      ["2025-07-10", "Senate", "Senate concurred"],
      [
        "2025-11-07",
        "Joint",
        "Hearing scheduled for 11/19/2025 from 11:00 AM-05:00 PM in Gardner Auditorium"
      ],
      [
        "2026-08-13",
        "House",
        "Accompanied a study order, see H5647 (under House Rule 27)"
      ]
    ]
  },
  S1447: {
    title:
      "An Act enabling cities and towns to stabilize rents and protect tenants",
    lines: [
      [
        "2025-02-27",
        "Senate",
        "Referred to the committee on Municipalities and Regional Government"
      ],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-07-17",
        "Joint",
        "Hearing scheduled for 07/29/2025 from 01:00 PM-05:00 PM in Gardner Auditorium"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:00 PM in Gardner Auditorium and Virtual"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:15 PM in Gardner Auditorium and Virtual"
      ],
      [
        "2025-07-29",
        "Joint",
        "Hearing rescheduled to 07/29/2025 from 01:00 PM-06:05 PM in Gardner Auditorium and Virtual"
      ],
      [
        "2025-10-30",
        "Joint",
        "Hearing scheduled for 07/29/2025 from 01:00 PM-06:05 PM in Gardner Auditorium"
      ],
      [
        "2026-02-26",
        "Senate",
        "Reporting date extended to Tuesday June 30, 2026"
      ],
      [
        "2026-07-13",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  },
  H2645: {
    title: "An Act relative to the sex offender registry",
    lines: [
      [
        "2025-02-27",
        "House",
        "Referred to the committee on Public Safety and Homeland Security"
      ],
      ["2025-02-27", "Senate", "Senate concurred"],
      ["2025-04-03", "House", "Discharged to the committee on the Judiciary"],
      ["2025-04-07", "Senate", "Senate concurred"],
      [
        "2025-06-11",
        "Joint",
        "Hearing scheduled for 06/17/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2025-10-20",
        "Joint",
        "Hearing scheduled for 06/17/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "",
        "House",
        "Reported by committee to Clerk’s Office for processing, will accompany a study order"
      ],
      [
        "2026-03-26",
        "House",
        "Accompanied a study order, see H5281 (under House Rule 27)"
      ]
    ]
  },
  S1663: {
    title: "An Act relative to the sex offender registry",
    lines: [
      [
        "2025-02-27",
        "Senate",
        "Referred to the committee on Public Safety and Homeland Security"
      ],
      ["2025-02-27", "House", "House concurred"],
      [
        "2025-08-26",
        "Joint",
        "Hearing scheduled for 09/10/2025 from 1:00 PM-5:00 PM in A-2"
      ],
      [
        "2026-01-15",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  }
}
const bill = (id: string): ThreadBill => {
  const { title, lines } = RECORD[id]
  return {
    id,
    title,
    actions: lines.map(l => l[2]),
    branches: lines.map(l => l[1]),
    lastDate: lines[lines.length - 1][0]
  }
}
const of = (...ids: string[]) => new Map(ids.map(id => [id, bill(id)]))
const stands = (...ids: string[]) => proposalStands(ids, of(...ids))
const made = (id: string, title: string, ...actions: string[]): ThreadBill => ({
  id,
  title,
  actions,
  branches: actions.map(() => "House"),
  lastDate: "2026-03-01"
})
const map = (...bills: ThreadBill[]) => new Map(bills.map(b => [b.id, b]))

describe("where a proposal stands", () => {
  it("is alive while one of its bills is, though the other went to study later", () => {
    expect(stands("H3121", "S1999")).toEqual({
      carriedBy: "S1999",
      end: null,
      live: ["S1999"],
      aside: [{ id: "H3121", end: "study" }],
      stage: "reported"
    })
    expect(stands("H2020", "S1152")).toMatchObject({
      carriedBy: "S1152",
      end: null,
      stage: "reported"
    })
  })

  it("is alive while one still waits in committee", () => {
    expect(stands("H1372", "S905")).toMatchObject({
      carriedBy: "H1372",
      end: null,
      stage: "hearing"
    })
  })

  it("is set aside once every bill is", () => {
    expect(stands("H2216", "S1420")).toMatchObject({
      end: "study",
      live: [],
      stage: "reported"
    })
  })

  it("does not count how far a bill got that was then set aside", () => {
    const { stage, end } = proposalStands(
      ["H1", "S1"],
      map(
        made(
          "H1",
          "An Act on ponds",
          "Bill reported favorably by committee and referred to the committee on House Ways and Means",
          "Accompanied a study order, see H9"
        ),
        made("S1", "An Act on ponds", "Referred to the committee on Ponds")
      ),
      () => true
    )
    expect([stage, end]).toEqual(["hearing", null])
  })

  it("follows a bill to what replaced it", () => {
    const old = made("H1", "Ponds", "Accompanied a new draft, see H2")
    const study = "Accompanied a study order, see H9"
    expect(
      proposalStands(["H1", "H2"], map(old, made("H2", "Ponds", study)))
    ).toMatchObject({
      end: "study",
      aside: [
        { id: "H1", end: "study", replaced: true },
        { id: "H2", end: "study" }
      ]
    })
    // Replaced by one that is alive.
    expect(
      proposalStands(
        ["H1", "H2", "S1"],
        map(old, made("H2", "Ponds"), made("S1", "Ponds", study))
      )
    ).toMatchObject({ end: null, carriedBy: "H2", live: ["H1", "H2"] })
  })

  it("takes two texts that name each other for one bill", () => {
    const { carriedBy } = proposalStands(
      ["H5", "S5", "S7"],
      map(
        made(
          "H5",
          "Energy",
          "Text of an amendment, see S5",
          "Passed to be engrossed"
        ),
        made("S5", "Energy", "See H5"),
        made("S7", "Energy", "Referred to the committee on Energy")
      )
    )
    expect(carriedBy).toBe("H5")
  })

  it("takes a number MAPLE has no copy of for live", () => {
    expect(proposalStands(["H3121", "S9999"], of("H3121")).end).toBeNull()
  })
})

describe("setAsideBy", () => {
  it("reads study, a report against and placing on file", () => {
    expect(setAsideBy("Accompanied a study order, see H4714")).toBe("study")
    expect(setAsideBy("Bill reported adversely by committee")).toBe("adverse")
    expect(setAsideBy("Placed on file, in concurrence")).toBe("onFile")
    expect(setAsideBy("Bill reported favorably by committee")).toBeNull()
    expect(setAsideBy(null)).toBeNull()
  })

  it("leaves a bill alone when only some of its sections went to study", () => {
    expect(setAsideBy(lastDone(bill("H56").actions))).toBeNull()
  })

  it("passes over the notice of an old hearing posted after the decision", () => {
    const { actions } = bill("S1437")
    expect(actions[actions.length - 1]).toMatch(/^Hearing scheduled/)
    expect(setAsideBy(lastDone(actions))).toBe("study")
    // A hearing on another day is news.
    expect(
      setAsideBy(
        lastDone([
          "Hearing scheduled for 05/01/2025 from 1:00 PM",
          "Accompanied a study order, see H9",
          "Hearing scheduled for 06/01/2025 from 1:00 PM"
        ])
      )
    ).toBeNull()
  })
})

describe("aliveAs", () => {
  it("names the number a set-aside bill's proposal goes on under", () => {
    const bills = of("H3121", "S1999", "H2216", "S1420", "S1620", "H2440")
    expect([...aliveAs(bills.keys(), bills)]).toEqual([
      ["H3121", "S1999"],
      ["S1620", "H2440"]
    ])
  })

  it("joins a House and a Senate bill heard on different days", () => {
    const bills = of("H2328", "S1447")
    expect(aliveAs(["H2328"], bills).get("H2328")).toBe("S1447")
  })

  it("keeps apart two that share a title and nothing else", () => {
    const bills = of("H2645", "S1663")
    expect(aliveAs(["H2645"], bills).size).toBe(0)
  })
})

describe("areCompanions", () => {
  const title = "An Act relative to roadway safety"
  it("takes a House side and a Senate side, and no other", () => {
    expect(areCompanions([[made("H1", title)], [made("S1", title)]])).toBe(true)
    expect(areCompanions([[made("H1", title)], [made("H2", title)]])).toBe(
      false
    )
    expect(
      areCompanions([
        [made("H1", title), made("S2", title)],
        [made("S1", title)]
      ])
    ).toBe(false)
  })

  it("does not join a bill to a law already made under its title", () => {
    expect(
      areCompanions([
        [
          made(
            "H1",
            title,
            "Signed by the Governor, Chapter 9 of the Acts of 2025"
          )
        ],
        [made("S1", title)]
      ])
    ).toBe(false)
  })
})
