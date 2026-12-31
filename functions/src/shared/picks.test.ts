import { readPicks } from "./picks"
import { OTHER_PART } from "./sortedBills"
import { homesOf, kindOfBill, placesOfBill } from "./subIssues"

const pick = (id: number | string, issue?: string) => ({
  id,
  issue,
  reason: "Lets towns allow more homes",
  unsure: true
})

describe("readPicks", () => {
  it("has each sub-issue with its issue, and not that AI was unsure", () => {
    expect(readPicks({ kind: null, picks: [pick(5367), pick(5406)] })).toEqual({
      kind: null,
      places: [
        { issue: "housing", part: 5367 },
        { issue: "taxes", part: 5406 }
      ]
    })
    expect(readPicks({ picks: [pick("other", "housing")] })?.places).toEqual([
      { issue: "housing", part: OTHER_PART }
    ])
  })

  it("has the kinds of bill with no sub-issue", () => {
    for (const kind of ["many", "one-person"])
      expect(readPicks({ kind, picks: [] })).toEqual({ kind, places: [] })
  })

  it("is nothing for a bill AI has not read, or a sub-issue gone since", () => {
    for (const stored of [
      undefined,
      null,
      {},
      { picks: [pick(1), pick("other", "homes")] }
    ])
      expect(readPicks(stored)).toBeNull()
  })
})

describe("a new bill's sub-issues", () => {
  const picked = readPicks({ picks: [pick(5367)] })

  it("are AI's, and not those of last session's bill of its title", async () => {
    const title = "An Act accelerating housing production"
    const bill = {
      id: "H99999",
      title,
      picked: readPicks({ picks: [pick(5406)] })
    }
    expect(await homesOf(195, bill)).toEqual(["taxes"])
    expect(await homesOf(195, { ...bill, picked: null })).not.toEqual(["taxes"])
  })

  it("are none for a bill about one person", async () => {
    const person = readPicks({ kind: "one-person" })
    const bill = { id: "H99999", title: "", picked: person }
    expect(await kindOfBill(195, bill)).toBe("one-person")
    expect(await placesOfBill(195, bill)).toEqual([])
  })

  it("are the list's where a person has put the bill on one", async () => {
    // In the 2025-2026 session's lists under renters' rights.
    const [place] = await placesOfBill(194, { id: "H335", title: "", picked })
    expect(place.part).not.toBe(5367)
    expect(
      await kindOfBill(194, {
        id: "H335",
        picked: readPicks({ kind: "one-person" })
      })
    ).toBeNull()
  })
})
