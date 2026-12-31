import { groupBills, isProposal } from "./group"
import { nameOthers, peopleIn, readsAsOnePerson } from "./people"

const bills = (...ids: string[]) => ids.map(id => ({ id }))

describe("groupBills", () => {
  it("joins a bill to a proposal it matches any bill of", () => {
    expect(
      groupBills(bills("S3", "H20", "H4", "S9"), [
        ["S3", "H20", 0.97],
        ["H20", "S9", 0.95]
      ])
    ).toEqual([["H4"], ["H20", "S3", "S9"]])
  })

  it("leaves apart what scores under 95%", () => {
    expect(groupBills(bills("H1", "H2"), [["H1", "H2", 0.9499]])).toEqual([
      ["H1"],
      ["H2"]
    ])
  })

  it("never joins two towns, and gives a bill with none the closest", () => {
    const towns = [
      { id: "H1", town: "Lee" },
      { id: "H2", town: "Otis" },
      { id: "H3", town: null }
    ]
    expect(
      groupBills(towns, [
        ["H1", "H2", 1],
        ["H1", "H3", 0.96],
        ["H2", "H3", 0.99]
      ])
    ).toEqual([["H1"], ["H2", "H3"]])
  })

  it("never joins bills about two people", () => {
    const of = (id: string, title: string) => ({ id, people: peopleIn(title) })
    const bank = (name: string) =>
      `An Act establishing a sick leave bank for ${name}, an employee of the Trial Court`
    expect(
      groupBills(
        [
          of("H1", bank("Pat J. Rivera")),
          of("S1", bank("Pat Rivera")),
          of("H2", bank("Robin Rivera"))
        ],
        [
          ["H1", "S1", 0.99],
          ["H1", "H2", 0.99],
          ["S1", "H2", 0.98]
        ]
      )
    ).toEqual([["H1", "S1"], ["H2"]])
  })

  it("leaves a bill about somebody it can't name by itself", () => {
    expect(
      groupBills([{ id: "H1", unnamed: true }, { id: "H2" }], [["H1", "H2", 1]])
    ).toEqual([["H1"], ["H2"]])
  })

  it("keeps two bills somebody told apart in two proposals", () => {
    expect(
      groupBills(
        bills("H1", "H2", "S1"),
        [
          ["H1", "H2", 0.99],
          ["H1", "S1", 1],
          ["H2", "S1", 0.98]
        ],
        [["H2", "H1"]]
      )
    ).toEqual([["H1", "S1"], ["H2"]])
  })
})

describe("the people in a title", () => {
  it.each([
    [
      "An Act establishing a sick leave bank for Dana M. O'Rourke, an employee of the Trial Court",
      ["dana o'rourke"]
    ],
    [
      "An Act authorizing the city of Salem to continue the employment of Fire Chief Lee de la Cruz Jr.",
      ["lee cruz"]
    ],
    ["An Act relative to the Mystic River and the town of Lee", []],
    ["An Act relative to teacher retirement", []]
  ])("%s", (title, people) => {
    expect(peopleIn(title)).toEqual(people)
  })

  it("compares first and last names, and says nothing where one has none", () => {
    expect(nameOthers(["edward walsh"], ["edward walsh"])).toBe(false)
    expect(nameOthers(["john murphy"], ["monica murphy"])).toBe(true)
    expect(nameOthers([], ["monica murphy"])).toBe(false)
  })

  it("tells a bill about one person from one about everybody in a job", () => {
    expect(
      readsAsOnePerson(
        "An Act establishing a sick leave bank for a certain employee"
      )
    ).toBe(true)
    expect(
      readsAsOnePerson(
        "An Act relative to death benefits to surviving spouses of firefighters"
      )
    ).toBe(false)
  })
})

it("tells a bill from the Legislature's other papers", () => {
  expect(isProposal("Bill", "An Act relative to rent")).toBe(true)
  expect(isProposal("Resolve", "Resolve providing for a study")).toBe(true)
  expect(isProposal("Amendment", "An Act improving access to care")).toBe(true)
  expect(isProposal("Amendment", "Technical amendment")).toBe(false)
  expect(isProposal("Order", "Study Order")).toBe(false)
  expect(isProposal("Governor's Message", "A message")).toBe(false)
})
