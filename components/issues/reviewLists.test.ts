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

  it("have two bills side by side with how they differ", () => {
    const [row] = matchRows(
      195,
      [
        {
          bills: ["H9", "S5"],
          title: "An Act on shelter",
          differences: [
            {
              what: "Time lived here",
              says: { H7: "Six months", H9: "Six months", S5: "Three months" }
            },
            // Another bill of the proposal is the odd one out.
            { what: "Starts", says: { H7: "2026", H9: "2027", S5: "2027" } }
          ],
          why: "The texts don't say what shelter H.9 is about.",
          proposal: ["H7", "H9", "S5"]
        }
      ],
      "https://maple.example"
    )
    expect(row).toMatchObject({
      "First bill": "H.9",
      "Second bill": "S.5",
      "What differs": "Time lived here: H.9 “Six months”; S.5 “Three months”",
      "On MAPLE": "https://maple.example/issues/195/proposals/H7",
      "Their texts side by side":
        "https://maple.example/issues/195/proposals/H7/compare?from=H9&to=S5",
      "Your answer: same or different": ""
    })
  })
})
