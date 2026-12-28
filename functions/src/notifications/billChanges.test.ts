import { ThreadBill } from "../shared"
import {
  addedLines,
  changeKey,
  numbersNamed,
  plainAction,
  readChange
} from "./billChanges"

const now = new Date("2026-03-10T15:00:00Z")
const line = (
  Action: string,
  Date = "2026-03-09T00:00:00",
  Branch = "House"
) => ({
  Date,
  Branch,
  Action
})
const referred = line(
  "Referred to the committee on Financial Services",
  "2025-02-27T00:00:00"
)

/** What the lines added to a bill's history say happened to it. */
const read = (
  actions: string[],
  others: ThreadBill[] = [],
  title = "An Act to insure old roofs"
) => {
  const added = actions.map(action => line(action))
  const bill: ThreadBill = {
    id: "H1",
    title,
    actions: [referred.Action, ...actions]
  }
  return readChange(bill, added, now, others)
}

describe("readChange", () => {
  it.each([
    ["Accompanied a new draft, see H4746", "H4746"],
    ["Accompanied S857", "S857"],
    ["New draft substituted, see S3116", "S3116"],
    ["New draft substituted (Rodrigues), see S3116", "S3116"],
    [
      "Committee recommended ought to pass with an amendment, substituting a new draft, see S3116",
      "S3116"
    ],
    ["Reprinted, as amended, see S2619", "S2619"],
    ["Published as amended, see H4800", "H4800"],
    [
      "Amended by substitution of a bill with the same title, see H4700",
      "H4700"
    ],
    ["See H4012", "H4012"],
    ["Accompanied a new draft, see <br> H4746", "H4746"]
  ])("reads a new number in %p", (action, newBillId) => {
    expect(read([action])).toMatchObject({ kind: "newNumber", newBillId })
  })

  it.each([
    "Accompanied a study order, see H4678",
    "Accompanied a study order (under House Rule 24), see H4678",
    "Accompanied a study order",
    "Accompanied a study order, see  H4678"
  ])("reads a study in %p", action => {
    expect(read([action])).toMatchObject({ kind: "study", newBillId: null })
  })

  it.each([
    "Committee recommended ought NOT to pass",
    "Bill reported adversely by committee",
    "Committee recommended ought NOT to pass and referred to the committee on House Steering, Policy and Scheduling",
    "Ought NOT to pass (under Joint Rule 10) and placed in the Orders of the Day for the next session"
  ])("reads an adverse report in %p", action => {
    expect(read([action])).toMatchObject({ kind: "adverse", newBillId: null })
  })

  it.each([
    "Bill reported favorably by committee and referred to the committee on House Ways and Means",
    "Bill reported favorably by committee as changed and referred to the committee on Health Care Financing",
    "Committee recommended ought to pass and referred to the committee on Senate Ways and Means",
    "Committee recommended ought to pass with an amendment, striking out all after the enacting clause and inserting the text of S2400"
  ])("reads a favorable report in %p", action => {
    expect(read([action])).toMatchObject({ kind: "favorable", newBillId: null })
  })

  it.each([
    "Hearing scheduled for 03/12/2026 from 01:00 PM-05:00 PM in A-1",
    "Reporting date extended to Wednesday, March 18, 2026",
    "Referred to the committee on Financial Services",
    "Senate concurred",
    "Read second and ordered to a third reading",
    "Committee reported that the matter be placed in the Orders of the Day for the next session",
    "Reported from the committee on Senate Ways and Means",
    "Placed on file",
    "No further action taken",
    "Discharged to the committee on House Rules",
    "Passed to be engrossed - 154 YEAS to 2 NAYS (See YEA and NAY No. 12 in Supplement, see H40)",
    // Where it came from, and what was folded into it, are not where it went.
    "New draft of H7 and S9",
    "Accompanied by S36",
    // Part of a bill is not the bill.
    "Sections 1 to 3, inclusive, accompanied a study order, see H4678",
    "Reported on a part of H40",
    "For message, see H4500"
  ])("reads nothing in %p", action => {
    expect(read([action])).toBeNull()
  })

  it("takes the most telling of one day's lines", () => {
    expect(
      read([
        "Bill reported favorably by committee and referred to the committee on House Ways and Means",
        "Committee recommended ought to pass with an amendment, substituting a new draft, see H4746",
        "Read second and ordered to a third reading"
      ])
    ).toMatchObject({ kind: "newNumber", newBillId: "H4746" })
    expect(
      read([
        "Committee recommended ought to pass and referred to the committee on Senate Ways and Means",
        "Committee recommended ought NOT to pass"
      ])
    ).toMatchObject({ kind: "adverse" })
  })

  it("does not read a study once something has happened since", () => {
    expect(
      read([
        "Accompanied a study order, see H4678",
        "Discharged to the committee on House Rules"
      ])
    ).toBeNull()
  })

  it("knows a study order by its title, whatever the line calls it", () => {
    const order: ThreadBill = {
      id: "H4678",
      title: "Study Order",
      actions: ["Accompanied by H1"]
    }
    expect(read(["Accompanied H4678"])).toMatchObject({ kind: "newNumber" })
    expect(read(["Accompanied H4678"], [order])).toMatchObject({
      kind: "study",
      newBillId: null
    })
  })

  it("gives the line as plain text, with who acted and when", () => {
    expect(
      readChange(
        { id: "H1", title: "", actions: [] },
        [
          line(
            " Accompanied a new draft,<br/>see&nbsp;H4746 ",
            "2026-03-09T00:00:00",
            "Joint"
          )
        ],
        now
      )
    ).toEqual({
      kind: "newNumber",
      action: "Accompanied a new draft, see H4746",
      branch: "Joint",
      date: "2026-03-09",
      newBillId: "H4746"
    })
  })

  it("does not take an old line for news, or one with no date", () => {
    const bill = { id: "H1", title: "", actions: [] }
    const action = "Accompanied a new draft, see H4746"
    expect(readChange(bill, [line(action, "2026-02-08T00:00:00")], now)).toBe(
      null
    )
    expect(
      readChange(bill, [line(action, "2026-02-09T00:00:00")], now)
    ).not.toBeNull()
    expect(
      readChange(bill, [{ Date: null, Branch: "House", Action: action }], now)
    ).toBeNull()
  })
})

describe("addedLines", () => {
  const draft = line("Accompanied a new draft, see H4746")

  it("is what the history has that it had not", () => {
    expect(addedLines([referred], [referred, draft])).toEqual([draft])
    expect(addedLines([referred, draft], [referred, draft])).toEqual([])
  })

  it("is not a line whose spacing or markup changed", () => {
    expect(
      addedLines(
        [referred, draft],
        [referred, line("Accompanied a new draft,  see <b>H4746</b>")]
      )
    ).toEqual([])
  })
})

describe("numbersNamed", () => {
  it("is every number the lines send the bill on to", () => {
    expect(
      numbersNamed({ id: "H1", title: "", actions: [] }, [
        line("Accompanied by S36"),
        line("Accompanied a new draft, see H4746"),
        line("Accompanied S43"),
        line("Accompanied a study order, see H4678")
      ])
    ).toEqual(["H4746", "S43"])
  })
})

describe("changeKey", () => {
  const change = {
    action: "",
    branch: "House",
    date: "2026-03-09",
    newBillId: null
  }
  it("tells one change to a bill from another", () => {
    expect(
      changeKey({ ...change, kind: "newNumber", newBillId: "H4746" })
    ).toBe("to-H4746")
    expect(changeKey({ ...change, kind: "favorable" })).toBe(
      "favorable-2026-03-09"
    )
    expect(changeKey({ ...change, kind: "study" })).toBe("study-2026-03-09")
  })
})

describe("plainAction", () => {
  it("takes out markup and extra space", () => {
    expect(
      plainAction("Hearing <span>rescheduled</span>\n to&nbsp;A-1 &amp; B-2")
    ).toBe("Hearing rescheduled to A-1 & B-2")
  })
})
