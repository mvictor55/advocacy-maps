import { agendaBills, groupByTitle, hearingTopic } from "./grouping"

const doc = (BillNumber: string | null, Title: string) => ({
  BillNumber,
  GeneralCourtNumber: 194,
  Title
})

describe("agendaBills", () => {
  it("lists every bill once, in the hearing's order, across its agendas", () => {
    const bills = agendaBills([
      {
        DocumentsInAgenda: [doc("H10", "An Act about ponds"), doc("S20", "x")]
      },
      { DocumentsInAgenda: [doc("S20", "x"), doc("H30", " An Act  y ")] }
    ])
    expect(bills.map(b => b.id)).toEqual(["H10", "S20", "H30"])
    expect(bills[0]).toEqual({
      id: "H10",
      court: 194,
      title: "An Act about ponds"
    })
  })

  it("leaves out a document with no bill number", () => {
    expect(
      agendaBills([{ DocumentsInAgenda: [doc(null, "A report"), doc("", "")] }])
    ).toEqual([])
  })

  it("is empty for a hearing with no agendas", () => {
    expect(agendaBills(null)).toEqual([])
    expect(agendaBills([{ DocumentsInAgenda: null }])).toEqual([])
  })
})

describe("hearingTopic", () => {
  it("is the topic the hearing's agendas share", () => {
    expect(
      hearingTopic(
        [{ Topic: " Pond Safety " }, { Topic: "Pond Safety" }],
        "Joint Committee on Ponds Hearing on Pond Safety"
      )
    ).toBe("Pond Safety")
  })

  it("is the hearing's description where its agendas differ or have no topic", () => {
    expect(
      hearingTopic([{ Topic: "Ponds" }, { Topic: "Docks" }], "Ponds and Docks")
    ).toBe("Ponds and Docks")
    expect(hearingTopic([{ Topic: "" }], " Ponds ")).toBe("Ponds")
  })

  it("is null where the hearing has neither", () => {
    expect(hearingTopic(null, null)).toBeNull()
    expect(hearingTopic([], "  ")).toBeNull()
  })
})

describe("groupByTitle", () => {
  it("does not join bills MAPLE has no title for", () => {
    expect(
      groupByTitle([
        { id: "H1", title: "" },
        { id: "H2", title: "" }
      ])
    ).toHaveLength(2)
  })

  const bill = (id: string, title: string) => ({ id, title })

  it("puts a House bill with its Senate companion, Senate first", () => {
    const groups = groupByTitle([
      bill("H10", "An Act about ponds"),
      bill("H12", "An Act about rivers"),
      bill("S20", "An Act about ponds")
    ])
    expect(groups.map(g => g.bills.map(b => b.id))).toEqual([
      ["S20", "H10"],
      ["H12"]
    ])
  })

  it("matches titles that differ only in case and spacing", () => {
    const groups = groupByTitle([
      bill("H10", "An Act about ponds"),
      bill("S20", "an act  about Ponds ")
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0].title).toBe("An Act about ponds")
  })

  it("matches titles that differ only in the form of their verbs", () => {
    const groups = groupByTitle([
      bill("H10", "An Act to preserve and protect ponds by restoring dams"),
      bill("S20", "An Act preserving and protecting ponds by restoring dams"),
      bill("H11", "An Act to promote pond safety"),
      bill("S21", "An Act promoting pond safety")
    ])
    expect(groups.map(g => g.bills.map(b => b.id))).toEqual([
      ["S20", "H10"],
      ["S21", "H11"]
    ])
  })

  it("keeps titles apart that differ in any other word", () => {
    const groups = groupByTitle([
      bill("H10", "An Act to protect ponds in the state park program"),
      bill("S20", "An Act to protect ponds in the town park program"),
      bill("H11", "An Act relative to pond safety"),
      bill("S21", "An Act to provide pond safety")
    ])
    expect(groups).toHaveLength(4)
  })

  it("orders bills in a group by number within a chamber", () => {
    const [group] = groupByTitle([
      bill("H200", "t"),
      bill("H30", "t"),
      bill("S9", "t")
    ])
    expect(group.bills.map(b => b.id)).toEqual(["S9", "H30", "H200"])
  })
})
