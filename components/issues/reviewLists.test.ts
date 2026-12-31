import { matchRows, subIssueRows } from "../../scripts/review-lists/lists"

describe("the spreadsheets for a person", () => {
  it("have a proposal's sub-issue once, whichever of its bills has it", () => {
    const both = ["H9", "S5"]
    const pick = {
      title: "An Act on homes",
      issue: "housing",
      part: 5367,
      reason: "Lets towns allow more homes",
      missingLaws: ["chapter 665 of the acts of 1956"],
      proposal: both
    }
    const rows = subIssueRows(
      195,
      [
        { ...pick, id: "S5" },
        { ...pick, id: "H9" }
      ],
      "https://maple.example"
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      Bills: "H.9, S.5",
      Issue: "Housing",
      "Sub-issue": "Zoning and building more homes",
      "Why AI picked it": "Lets towns allow more homes",
      "Laws AI could not find": "chapter 665 of the acts of 1956",
      "On MAPLE": "https://maple.example/issues/195/proposals/H9",
      "The bill": "https://malegislature.gov/Bills/195/H9"
    })
    // The last column is the person's.
    expect(Object.entries(rows[0]).pop()).toEqual([
      "Your answer: yes, no, or the right sub-issue",
      ""
    ])
  })

  it("have two bills side by side with the words that differ", () => {
    const [row] = matchRows(195, [
      {
        bills: ["H9", "S5"],
        title: "An Act on shelter",
        differs: [{ first: "six months", second: "three months" }],
        why: "It may only be a correction."
      }
    ])
    expect(row).toMatchObject({
      "First bill": "H.9",
      "Second bill": "S.5",
      "What differs": "“six months” / “three months”",
      "Your answer: same or different": ""
    })
  })
})
