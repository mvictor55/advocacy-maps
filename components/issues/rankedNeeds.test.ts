import { needOf, placesNaming, rankNeeds } from "./rankedNeeds"
import type { NeedsConfig } from "./types"

const assessment = (id: string, place: string) => ({
  id,
  place,
  title: `${place} Survey`,
  by: `${place} Association`,
  url: `https://example.org/${id}`
})

const needs: NeedsConfig = {
  intro: "",
  method: "",
  assessments: [
    assessment("north", "North Pond"),
    assessment("south", "South Pond"),
    assessment("east", "East Pond")
  ],
  needs: [
    { id: "parking", name: "Parking", namedBy: ["north"] },
    { id: "weeds", name: "Fewer weeds", namedBy: ["east", "north"] },
    {
      id: "safety",
      name: "Safer swimming",
      namedBy: ["south", "east", "north"],
      subIssueId: "pond-safety"
    },
    { id: "docks", name: "Docks", namedBy: ["south"] }
  ]
}

describe("rankNeeds", () => {
  it("puts the needs most often named first and keeps ties as written", () => {
    expect(rankNeeds(needs).map(n => n.id)).toEqual([
      "safety",
      "weeds",
      "parking",
      "docks"
    ])
    // The needs as written are left in their order.
    expect(needs.needs[0].id).toBe("parking")
  })
})

describe("placesNaming", () => {
  it("lists where a need is named, in the assessments' order", () => {
    expect(placesNaming(needs, needs.needs[1])).toEqual([
      "North Pond",
      "East Pond"
    ])
  })
})

describe("needOf", () => {
  it("finds the need whose bills are a sub-issue's", () => {
    expect(needOf(needs, "pond-safety")?.id).toBe("safety")
    expect(needOf(needs, "pond-weeds")).toBeUndefined()
    expect(needOf(null, "pond-safety")).toBeUndefined()
  })
})
