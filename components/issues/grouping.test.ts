import { agendaBills, groupByProposal, hearingTopic } from "./grouping"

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

describe("groupByProposal", () => {
  const bill = (id: string, title = "An Act about ponds", court = 194) => ({
    id,
    court,
    title
  })
  const ids = async (...bills: ReturnType<typeof bill>[]) =>
    (await groupByProposal(bills)).map(g => g.bills.map(b => b.id))

  it("puts bills with the same text together, the Senate's first", async () => {
    // H.80 and S.33 have the same text (the saved result for this session).
    expect(await ids(bill("H80"), bill("H12"), bill("S33"))).toEqual([
      ["S33", "H80"],
      ["H12"]
    ])
  })

  it("does not go by the title", async () => {
    // One title, and two texts.
    expect(await ids(bill("H1138"), bill("S782"))).toEqual([
      ["H1138"],
      ["S782"]
    ])
  })

  it("keeps together two that differ in how long, and parts two subjects", async () => {
    expect(
      await ids(bill("H1505"), bill("H4096"), bill("H1536"), bill("H4097"))
    ).toEqual([["H1505", "H1536"], ["H4096"], ["H4097"]])
  })

  it("names a group by its first bill, and keeps two sessions apart", async () => {
    const groups = await groupByProposal([
      bill("H80", "One title"),
      bill("S33", "Another"),
      bill("H80", "One title", 193)
    ])
    expect(groups.map(g => [g.title, g.bills.length])).toEqual([
      ["One title", 2],
      ["One title", 1]
    ])
  })
})
