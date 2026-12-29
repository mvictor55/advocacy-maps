import type { BallotRecord } from "functions/src/shared"
import { absenceSentences } from "./absence"
import { extensionDates, parseLongDate, reportDeadline } from "./reportDeadline"
import { courtCalendar } from "./courtCalendar"
import { whereAnOrderStands, whereItStands } from "./whereItStands"

// Histories copied from the dev database (194th unless noted).
const h = (Action: string, Branch = "House", Date: string | null = null) => ({
  Action,
  Branch,
  Date
})

const LAW_H2268 = [
  h(
    "Referred to the committee on Municipalities and Regional Government",
    "House",
    "2025-02-27T00:00:00"
  ),
  h("Senate concurred", "Senate", "2025-02-27T00:00:00"),
  h(
    "Hearing scheduled for 05/13/2025 from 01:00 PM-05:00 PM in B-1",
    "Joint",
    "2025-05-05T00:00:00"
  ),
  h(
    "Bill reported favorably by committee and referred to the committee on House Steering, Policy and Scheduling",
    "House",
    "2025-07-10T00:00:00"
  ),
  h(
    "Committee reported that the matter be placed in the Orders of the Day for the next sitting",
    "House",
    "2025-07-23T00:00:00"
  ),
  h("Rules suspended", "House", "2025-07-23T00:00:00"),
  h(
    "Read second and ordered to a third reading",
    "House",
    "2025-07-23T00:00:00"
  ),
  h(
    "Read third (title changed), amended and passed to be engrossed",
    "House",
    "2025-09-29T00:00:00"
  ),
  h(
    "Read, rules suspended, read second and ordered to a third reading",
    "Senate",
    "2025-10-02T00:00:00"
  ),
  h("Taken out of the Orders of the Day", "Senate", "2026-02-05T00:00:00"),
  h(
    "Read third (title changed) and passed to be engrossed",
    "Senate",
    "2026-02-05T00:00:00"
  ),
  h("Enacted", "House", "2026-02-09T00:00:00"),
  h("Enacted and laid before the Governor", "Senate", "2026-02-09T00:00:00"),
  h(
    "Signed by the Governor, Chapter 20 of the Acts of 2026",
    "Executive",
    "2026-02-12T00:00:00"
  )
]

const STUDY_H1001 = [
  h(
    "Referred to the committee on Environment and Natural Resources",
    "House",
    "2025-02-27T00:00:00"
  ),
  h("Senate concurred", "Senate"),
  h("Hearing scheduled for 07/01/2025 from 01:00 PM-05:00 PM in A-1", "Joint"),
  h("Accompanied a study order, see H5149", "House", "2026-02-26T00:00:00")
]

const NEW_DRAFT_H78 = [
  h(
    "Referred to the committee on Advanced Information Technology, the Internet and Cybersecurity",
    "House"
  ),
  h("Hearing scheduled for 05/21/2025 from 10:00 AM-02:00 PM in A-2", "Joint"),
  h("Accompanied a new draft, see H4746", "House", "2025-11-17T00:00:00")
]

const NFA_193_H1 = [
  h(
    "Referred to the committee on House Ways and Means",
    "House",
    "2023-03-02T00:00:00"
  ),
  h("Reported, in part, by H3900", "House"),
  h("No further action taken", "House", "2024-12-31T00:00:00")
]

const ADVERSE_H1722 = [
  h("Referred to the committee on The Judiciary", "House"),
  h("Senate concurred", "Senate"),
  h("Hearing scheduled for 04/22/2025 from 01:00 PM-05:00 PM in A-2", "Joint"),
  h(
    "Committee recommended ought NOT to pass and referred to the committee on House Steering, Policy and Scheduling",
    "House",
    "2025-07-30T00:00:00"
  ),
  h(
    "Placed in the Orders of the Day for the next sitting (under the last sentence of Rule 7A), the question being on acceptance",
    "House"
  )
]

const CONFERENCE_H4001 = [
  h("Read; and referred to the committee on House Ways and Means", "House"),
  h("Reported from the committee on House Ways and Means", "House"),
  h("Read third and passed to be engrossed", "House", "2025-04-30T00:00:00"),
  h(
    "Read third and passed to be engrossed -see Roll Call #48 (Yeas 38 to Nays 2)",
    "Senate",
    "2025-05-22T00:00:00"
  ),
  h("House NON-concurred in the Senate amendment", "House"),
  h(
    "Committee of conference appointed - (Michlewitz-Ferrante-Smola)",
    "House",
    "2025-05-29T00:00:00"
  ),
  h("Senate insisted on its amendment", "Senate"),
  h(
    "Committee of conference appointed (Rodrigues-Comerford-O'Connor), in concurrence",
    "Senate",
    "2025-05-29T00:00:00"
  )
]

const SIGNED_IN_PART_H4240 = [
  h("Reported from the committee of conference", "House"),
  h(
    "Committee of conference report accepted - 139 YEAS to 6 NAYS (See YEA and NAY No. 61)",
    "House"
  ),
  h(
    "Committee of conference report accepted, in concurrence -see Roll Call #58 (Yeas 38 to Nays 2)",
    "Senate"
  ),
  h(
    "Enacted - 139 YEAS to 6 NAYS (See YEA and NAY No. 62)",
    "House",
    "2025-06-30T00:00:00"
  ),
  h("Enacted and laid before the Governor", "Senate", "2025-06-30T00:00:00"),
  h(
    "Signed (in part) by the Governor, Chapter 9 of the Acts of 2025",
    "Executive",
    "2025-07-04T00:00:00"
  ),
  h(
    "Governor returned to the House with vetoes and amendments to certain sections",
    "House",
    "2025-07-04T00:00:00"
  ),
  h(
    "Item 0330-0300 passed over veto - 132 YEAS to 23 NAYS (See YEA and NAY No. 74)",
    "House"
  )
]

// An initiative petition as the 194th's record leaves it (H5000 to H5010), and
// the line that three of them have after the 2026 election.
const PETITION_H5000 = [
  h(
    "Referred to the Special Joint Committee on Initiative Petitions",
    "House",
    "2026-02-05T00:00:00"
  ),
  h("Senate concurred", "Senate", "2026-02-05T00:00:00"),
  h(
    "Hearing scheduled for 03/16/2026 from 10:00 AM-01:00 PM in A-2",
    "Joint",
    "2026-03-06T00:00:00"
  ),
  h("Committee recommends no action taken", "House", "2026-04-30T00:00:00"),
  h("For majority report, see H5410", "House", "2026-04-30T00:00:00"),
  h("Placed on file", "House", "2026-05-07T00:00:00")
]
const APPROVED = h(
  "Approved by people at state election, Chapter 282 of the Acts of 2026",
  "Joint",
  "2026-11-03T00:00:00"
)

describe("an initiative petition", () => {
  const ballot = (over: Partial<BallotRecord> = {}): BallotRecord => ({
    id: "25-00",
    electionYear: 2026,
    ballotStatus: "expectedOnBallot",
    ballotQuestionNumber: null,
    ...over
  })
  const today = "2026-12-28"
  const steps = (s: ReturnType<typeof whereItStands>) =>
    s.milestones.map(m => `${m.key}${m.reached ? "" : " (not reached)"}`)

  it("becomes law by the voters' approval, on a path of its own", () => {
    const s = whereItStands([...PETITION_H5000, APPROVED], "H5001", {
      today,
      ballot: ballot({ ballotStatus: "accepted", ballotQuestionNumber: 4 })
    })
    expect(steps(s)).toEqual(["filed", "heard", "toVoters", "voted"])
    expect(s.furthest).toBe("voted")
    expect(s.milestones.find(m => m.key === "heard")).toMatchObject({
      committee: "Special Joint Committee on Initiative Petitions",
      reached: true
    })
    expect(s.status).toEqual({
      key: "law",
      byVoters: true,
      action: APPROVED.Action,
      date: APPROVED.Date,
      chapter: "Chapter 282 of the Acts of 2026"
    })
    expect(s.petition).toEqual({
      standing: "approved",
      question: 4,
      year: 2026
    })
  })

  it("gives the chapter as the Legislature wrote it (H5009)", () => {
    const s = whereItStands(
      [
        ...PETITION_H5000,
        h(
          "Approved by people at state election, Chapter 283 of the Acts of 2025",
          "Joint",
          "2026-11-03T00:00:00"
        )
      ],
      "H5009",
      { today }
    )
    expect(s.status?.chapter).toBe("Chapter 283 of the Acts of 2025")
  })

  it("is what its ballot question's record says, where its own says no more", () => {
    const read = (over: Partial<BallotRecord>) =>
      whereItStands(PETITION_H5000, "H5000", { today, ballot: ballot(over) })
    const approved = read({ ballotStatus: "accepted", ballotQuestionNumber: 3 })
    expect(approved.status).toMatchObject({ key: "law", byVoters: true })
    // No line of the bill's record says so, so none is quoted.
    expect(approved.status?.action).toBeUndefined()
    const rejected = read({ ballotStatus: "rejected", ballotQuestionNumber: 7 })
    expect(steps(rejected)).toEqual(["filed", "heard", "toVoters", "voted"])
    expect(rejected.status?.key).toBe("rejectedByVoters")
    const off = read({ ballotStatus: "failedToAppear" })
    expect(steps(off)).toEqual(["filed", "heard"])
    expect(off.status?.key).toBe("notOnBallot")
  })

  it("has no result where neither record gives one, and is not dead", () => {
    for (const record of [ballot(), null]) {
      const s = whereItStands(PETITION_H5000, "H5000", {
        today,
        ballot: record
      })
      expect(steps(s)).toEqual([
        "filed",
        "heard",
        "toVoters (not reached)",
        "voted (not reached)"
      ])
      expect(s.status).toEqual({ key: "noResult" })
    }
  })

  it("goes to the voters while the election is still to come", () => {
    const s = whereItStands(PETITION_H5000, "H5000", {
      today: "2026-08-01",
      ballot: ballot()
    })
    expect(s.status?.key).toBe("sentToVoters")
    expect(steps(s)).toEqual([
      "filed",
      "heard",
      "toVoters",
      "voted (not reached)"
    ])
  })

  it("has no ending while the Legislature has it", () => {
    const s = whereItStands(PETITION_H5000.slice(0, 2), "H5000", {
      today: "2026-03-01"
    })
    expect(s.status).toBeUndefined()
    expect(s.furthest).toBe("filed")
    expect(steps(s)).toEqual([
      "filed",
      "heard (not reached)",
      "toVoters (not reached)",
      "voted (not reached)"
    ])
  })

  it("has a chamber's vote as a step where its record shows one", () => {
    const passed = h("Passed to be engrossed", "House", "2026-04-01T00:00:00")
    const s = whereItStands([...PETITION_H5000, passed], "H5000", { today })
    expect(steps(s).slice(0, 3)).toEqual(["filed", "heard", "passedFirst"])
  })

  it("is read as any other law where the Legislature enacted it", () => {
    const s = whereItStands(
      [
        ...PETITION_H5000.slice(0, 2),
        h("Signed by the Governor, Chapter 1 of the Acts of 2026", "Executive")
      ],
      "H5000",
      { today }
    )
    expect(s.petition).toBeUndefined()
    expect(s.status).toMatchObject({ key: "law" })
    expect(s.status?.byVoters).toBeUndefined()
  })
})

describe("whereItStands", () => {
  it("follows a bill all the way to law (H2268)", () => {
    const s = whereItStands(LAW_H2268, "H2268")
    expect(s.origin).toBe("House")
    expect(s.milestones.filter(m => m.reached).map(m => m.key)).toEqual([
      "filed",
      "inCommittee",
      "heard",
      "reportedOut",
      "passedFirst",
      "passedSecond",
      "toGovernor",
      "law"
    ])
    expect(s.milestones.find(m => m.key === "inCommittee")?.committee).toBe(
      "Municipalities and Regional Government"
    )
    expect(s.milestones.find(m => m.key === "passedFirst")).toMatchObject({
      passedBranch: "House",
      date: "2025-09-29T00:00:00"
    })
    expect(s.milestones.find(m => m.key === "passedSecond")?.passedBranch).toBe(
      "Senate"
    )
    expect(s.furthest).toBe("law")
    expect(s.status).toMatchObject({
      key: "law",
      chapter: "Chapter 20 of the Acts of 2026",
      inPart: false
    })
  })

  it("reads a study order only when it is the last action (H1001)", () => {
    const s = whereItStands(STUDY_H1001, "H1001")
    // Its hearing was held before the committee sent it to study.
    expect(s.furthest).toBe("heard")
    expect(s.status).toMatchObject({ key: "sentToStudy", billId: "H5149" })
    // The bill came back: a later action means it is not in study.
    const revived = whereItStands(
      [
        ...STUDY_H1001,
        h(
          "Discharged from committee and recommitted to the committee on Environment and Natural Resources",
          "House"
        )
      ],
      "H1001"
    )
    expect(revived.status).toBeUndefined()
  })

  it("follows the new-draft pointer on the frozen bill (H78)", () => {
    const s = whereItStands(NEW_DRAFT_H78, "H78")
    expect(s.status).toMatchObject({ key: "supersededBy", billId: "H4746" })
    expect(s.furthest).toBe("heard")
  })

  it("reads the dissolution stamp and an adverse report", () => {
    expect(whereItStands(NFA_193_H1, "H1").status).toMatchObject({
      key: "deadAtDissolution",
      date: "2024-12-31T00:00:00"
    })
    const adverse = whereItStands(ADVERSE_H1722, "H1722")
    expect(adverse.status?.key).toBe("adverseReport")
    // "ought NOT to pass" is not a favorable report.
    expect(adverse.furthest).toBe("heard")
    expect(
      whereItStands(
        [h("Placed on file", "House", "2025-03-12T00:00:00")],
        "H11"
      ).status?.key
    ).toBe("placedOnFile")
  })

  it("counts a hearing as held from its day on", () => {
    const heard = (today: string, hearingDate?: string) =>
      whereItStands(NEW_DRAFT_H78.slice(0, 2), "H78", { today, hearingDate })
    // The notice in the history is for May 21, 2025.
    const before = heard("2025-05-20")
    expect(before.furthest).toBe("inCommittee")
    expect(before.milestones.find(m => m.key === "heard")?.reached).toBe(false)
    const after = heard("2025-05-21")
    expect(after.furthest).toBe("heard")
    expect(after.milestones.find(m => m.key === "heard")).toMatchObject({
      reached: true,
      date: "2025-05-21",
      action: "Hearing scheduled for 05/21/2025 from 10:00 AM-02:00 PM in A-2",
      historyIndex: 1
    })
    // A hearing MAPLE has on record counts where the history has no notice.
    const referred = NEW_DRAFT_H78.slice(0, 1)
    expect(
      whereItStands(referred, "H78", { today: "2025-06-01" }).furthest
    ).toBe("inCommittee")
    expect(
      whereItStands(referred, "H78", {
        today: "2025-06-01",
        hearingDate: "2025-05-21"
      }).furthest
    ).toBe("heard")
  })

  it("names the committee of one branch a bill was sent on to", () => {
    // Out of its joint committee, into House Steering, Policy and Scheduling.
    expect(whereItStands(LAW_H2268, "H2268").secondCommittee).toMatchObject({
      committee: "House Steering, Policy and Scheduling",
      date: "2025-07-10T00:00:00",
      historyIndex: 3
    })
    // Still in its joint committee: no second committee.
    expect(whereItStands(STUDY_H1001, "H1001").secondCommittee).toBeUndefined()
    // The budget starts in House Ways and Means: that is its first.
    expect(
      whereItStands(CONFERENCE_H4001, "H4001").secondCommittee
    ).toBeUndefined()
    // The first one it was sent to is named, not each one after it.
    const onward = whereItStands(
      [
        ...LAW_H2268.slice(0, 4),
        h("Referred to the committee on House Ways and Means", "House")
      ],
      "H2268"
    )
    expect(onward.secondCommittee?.committee).toBe(
      "House Steering, Policy and Scheduling"
    )
  })

  it("reads a conference committee, cleared when its report is accepted (H4001)", () => {
    const s = whereItStands(CONFERENCE_H4001, "H4001")
    // The budget starts in House Ways and Means and is never referred to a
    // joint committee: its first action is the House's.
    expect(s.origin).toBe("House")
    expect(s.milestones.find(m => m.key === "passedFirst")?.passedBranch).toBe(
      "House"
    )
    expect(s.status).toMatchObject({
      key: "inConference",
      date: "2025-05-29T00:00:00"
    })
    expect(s.furthest).toBe("passedSecond")
    const done = whereItStands(
      [
        ...CONFERENCE_H4001,
        h("Committee of conference report accepted", "House")
      ],
      "H4001"
    )
    expect(done.status).toBeUndefined()
  })

  it("leads from a bill in conference to its committee's report", () => {
    const s = whereItStands(
      [...CONFERENCE_H4001, h("Reported by H5350", "House")],
      "H4001"
    )
    expect(s.status).toMatchObject({ key: "supersededBy", billId: "H5350" })
  })

  it("attaches the roll call cited on a milestone's line", () => {
    const s = whereItStands(
      [
        h("Referred to the committee on Education", "House"),
        h("Bill reported favorably by committee", "House"),
        h(
          "Read third and passed to be engrossed - 151 YEAS to 0 NAYS (See YEA and NAY No. 270)",
          "House",
          "2025-12-18T00:00:00"
        )
      ],
      "H100"
    )
    expect(
      s.milestones.find(m => m.key === "passedFirst")?.rollCall
    ).toMatchObject({
      id: "house-270",
      yeas: 151,
      nays: 0
    })
    expect(
      s.milestones.find(m => m.key === "reportedOut")?.rollCall
    ).toBeUndefined()
  })

  it("keeps a bill signed in part as law, not vetoed (H4240)", () => {
    const s = whereItStands(SIGNED_IN_PART_H4240, "H4240")
    expect(s.status).toMatchObject({
      key: "law",
      chapter: "Chapter 9 of the Acts of 2025",
      inPart: true
    })
  })

  it("does not treat a Governor's amendment as a veto (H3912)", () => {
    const s = whereItStands(
      [
        ...LAW_H2268.slice(0, 13),
        h(
          "Governor returned to the House with amendment",
          "House",
          "2026-02-20T00:00:00"
        )
      ],
      "H3912"
    )
    expect(s.status?.key).toBe("returnedWithAmendment")
    expect(s.furthest).toBe("toGovernor")
    const vetoed = whereItStands(
      [
        ...LAW_H2268.slice(0, 13),
        h(
          "Governor returned to the House with veto",
          "House",
          "2026-02-20T00:00:00"
        )
      ],
      "H3912"
    )
    expect(vetoed.status?.key).toBe("vetoed")
  })

  it("names the Senate as the first branch for a Senate bill", () => {
    const s = whereItStands(
      [
        h("Referred to the committee on Education", "Senate"),
        h(
          "Bill reported favorably by committee and referred to the committee on Senate Ways and Means",
          "Senate"
        ),
        h(
          "Read third and passed to be engrossed",
          "Senate",
          "2025-06-01T00:00:00"
        )
      ],
      "S100"
    )
    expect(s.origin).toBe("Senate")
    expect(s.milestones.find(m => m.key === "passedFirst")?.passedBranch).toBe(
      "Senate"
    )
  })
})

describe("whereAnOrderStands", () => {
  it("reads adoption from the Legislature's wording", () => {
    expect(
      whereAnOrderStands([
        h(
          "Order adopted - 128 YEAS to 23 NAYS (See YEA and NAY No. 24)",
          "House",
          "2025-02-25T00:00:00"
        )
      ]).adopted
    ).toMatchObject({ date: "2025-02-25T00:00:00" })
    expect(
      whereAnOrderStands([h("Referred to the committee on Rules", "Senate")])
        .adopted
    ).toBeUndefined()
  })
})

describe("courtCalendar", () => {
  it("has the spec's dates for known sessions and computes others", () => {
    expect(courtCalendar(194)).toMatchObject({
      jr10Default: "2025-12-03",
      formalEndYear2: "2026-07-31",
      dissolution: "2027-01-05"
    })
    expect(courtCalendar(193).jr10Default).toBe("2024-02-07")
    // The 191st: convened January 2, 2019; dissolved the day before the
    // 192nd convened on January 6, 2021.
    expect(courtCalendar(191)).toMatchObject({
      convene: "2019-01-02",
      formalEndYear2: "2020-07-31",
      dissolution: "2021-01-05",
      jr10Rule: "adverse"
    })
  })
})

describe("absenceSentences", () => {
  const inCommittee = whereItStands(STUDY_H1001.slice(0, 2), "H1001")
  const reported = whereItStands(LAW_H2268.slice(0, 4), "H2268")
  const base = { court: 194, kind: "referredBill" as const, history: [] }

  it('says "yet" only while the step can still happen in the 194th', () => {
    const before = new Date("2025-11-09T12:00:00Z")
    expect(
      absenceSentences({
        ...base,
        stands: inCommittee,
        hasHearing: false,
        now: before
      })
    ).toEqual({ hearing: "noHearingYet", committee: "noReportYet" })
    expect(
      absenceSentences({
        ...base,
        stands: reported,
        hasHearing: true,
        now: before
      })
    ).toEqual({ floor: "noFloorActionYet" })

    // After the Joint Rule 10 deadline (2025-12-03).
    const afterDeadline = new Date("2026-01-15T12:00:00Z")
    expect(
      absenceSentences({
        ...base,
        stands: inCommittee,
        hasHearing: false,
        now: afterDeadline
      })
    ).toEqual({ hearing: "noHearingRecorded", committee: "noReportRecorded" })
    // Floor action can still happen until formal sessions end (2026-07-31).
    expect(
      absenceSentences({
        ...base,
        stands: reported,
        hasHearing: true,
        now: afterDeadline
      })
    ).toEqual({ floor: "noFloorActionYet" })
    const afterFormal = new Date("2026-08-15T12:00:00Z")
    expect(
      absenceSentences({
        ...base,
        stands: reported,
        hasHearing: true,
        now: afterFormal
      })
    ).toEqual({ floor: "noFloorActionRecorded" })
  })

  it("uses recorded wording for an earlier session and nothing for other documents or dead bills", () => {
    const now = new Date("2026-03-01T12:00:00Z")
    expect(
      absenceSentences({
        court: 193,
        kind: "referredBill",
        history: [],
        stands: inCommittee,
        hasHearing: false,
        now
      })
    ).toEqual({ hearing: "noHearingRecorded", committee: "noReportRecorded" })
    expect(
      absenceSentences({
        ...base,
        kind: "order",
        stands: inCommittee,
        hasHearing: false,
        now
      })
    ).toEqual({})
    expect(
      absenceSentences({
        ...base,
        kind: "committeeDocument",
        stands: inCommittee,
        hasHearing: false,
        now
      })
    ).toEqual({})
    expect(
      absenceSentences({
        ...base,
        stands: whereItStands(STUDY_H1001, "H1001"),
        hasHearing: true,
        now
      })
    ).toEqual({})
  })
})

describe("reportDeadline", () => {
  // H1351 (194th): three extension orders while in Health Care Financing.
  const EXTENDED = [
    h(
      "Referred to the committee on Health Care Financing",
      "House",
      "2025-02-27T00:00:00"
    ),
    h(
      "Hearing scheduled for 07/01/2025 from 10:00 AM-12:30 PM in Gardner Auditorium",
      "Joint"
    ),
    h(
      "Reporting date extended to Wednesday, March 18, 2026",
      "House",
      "2025-09-15T00:00:00"
    ),
    h("Reporting date extended until Wednesday, March 18, 2026", "House"),
    h(
      "Reporting date extended to Monday, June 15, 2026",
      "House",
      "2026-03-19T00:00:00"
    ),
    h(
      "Reporting date extended to Friday, July 31, 2026",
      "House",
      "2026-06-17T00:00:00"
    )
  ]

  it("reads the Legislature's long dates", () => {
    expect(parseLongDate("Wednesday, March 18, 2026")).toBe("2026-03-18")
    expect(parseLongDate("Wednesday July 31, 2024")).toBe("2024-07-31")
    expect(parseLongDate("Sunday June 30, 2024")).toBe("2024-06-30")
    expect(parseLongDate("next week")).toBeUndefined()
  })

  it("reads extension orders, including the 193rd's forms", () => {
    expect(extensionDates(EXTENDED)).toEqual([
      "2026-03-18",
      "2026-03-18",
      "2026-06-15",
      "2026-07-31"
    ])
    expect(
      extensionDates([
        h(
          "Reporting date extended to Wednesday July 31, 2024, pending concurrence",
          "House"
        ),
        h(
          "Amendment (changing reporting date to Wednesday July 31, 2024) adopted, pending concurrence",
          "Senate"
        )
      ])
    ).toEqual(["2024-07-31", "2024-07-31"])
  })

  it("is the latest of the session deadline, the extensions and the House Rule 27 window", () => {
    expect(
      reportDeadline({ court: 194, history: [], filedByHouseMember: false })
    ).toBe("2025-12-03")
    expect(
      reportDeadline({
        court: 194,
        history: EXTENDED,
        filedByHouseMember: true,
        hearingDate: "2025-07-01"
      })
    ).toBe("2026-07-31")
    // A House member's bill heard late in the year: 90 days after the hearing.
    expect(
      reportDeadline({
        court: 194,
        history: [],
        filedByHouseMember: true,
        hearingDate: "2025-11-04"
      })
    ).toBe("2026-02-02")
    // Senate-filed: the hearing window doesn't apply.
    expect(
      reportDeadline({
        court: 194,
        history: [],
        filedByHouseMember: false,
        hearingDate: "2025-11-04"
      })
    ).toBe("2025-12-03")
    // Earlier sessions: House Rule 27 didn't exist.
    expect(
      reportDeadline({
        court: 193,
        history: [],
        filedByHouseMember: true,
        hearingDate: "2023-12-01"
      })
    ).toBe("2024-02-07")
  })

  it('keeps "yet" until a bill\'s own extended deadline', () => {
    const stands = whereItStands(EXTENDED, "H1351")
    const common = {
      court: 194,
      kind: "referredBill" as const,
      stands,
      history: EXTENDED,
      hasHearing: true,
      hearingDate: "2025-07-01",
      filedByHouseMember: true
    }
    // After the session deadline (2025-12-03) but before the extension.
    expect(
      absenceSentences({ ...common, now: new Date("2026-05-01T12:00:00Z") })
    ).toEqual({ committee: "noReportYet" })
    expect(
      absenceSentences({ ...common, now: new Date("2026-08-15T12:00:00Z") })
    ).toEqual({ committee: "noReportRecorded" })
    // The same bill without the extension orders, past its hearing + 90 days.
    const plain = whereItStands(EXTENDED.slice(0, 2), "H1351")
    expect(
      absenceSentences({
        ...common,
        stands: plain,
        history: EXTENDED.slice(0, 2),
        now: new Date("2026-05-01T12:00:00Z")
      })
    ).toEqual({ committee: "noReportRecorded" })
  })
})
