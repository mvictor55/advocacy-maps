import { ISSUES } from "../getStarted/issues"
import { placeOfHearing } from "./hearingPlace"

// The housing issue as the catalog has it: its own committee, and a hearing
// another committee held that the issue lists.
const housing = ISSUES.find(issue => issue.key === "housing")!
const committee = housing.committees[0]
const listed = ("also" in housing ? housing.also : [])[0]

describe("where a hearing sits among the issue pages", () => {
  it("is under the issue its committee works on", () => {
    expect(
      placeOfHearing({ court: 194, id: 5197, committeeCode: committee })
    ).toEqual({
      issueKey: "housing",
      issueHref: "/issues/194/housing",
      hearingHref: "/issues/194/housing/5197"
    })
  })

  it("is under an issue that lists it, whoever held it", () => {
    expect(listed).toBeDefined()
    expect(
      placeOfHearing({ court: 194, id: listed, committeeCode: null })
    ).toEqual({
      issueKey: "housing",
      issueHref: "/issues/194/housing",
      hearingHref: `/issues/194/housing/${listed}`
    })
  })

  it("is nowhere for a hearing no issue holds", () => {
    expect(
      placeOfHearing({ court: 194, id: 1, committeeCode: "NO_SUCH" })
    ).toBeNull()
    expect(
      placeOfHearing({ court: 194, id: 1, committeeCode: null })
    ).toBeNull()
  })

  it("is nowhere in a session the issue pages do not cover", () => {
    expect(
      placeOfHearing({ court: 193, id: 4700, committeeCode: committee })
    ).toBeNull()
    expect(
      placeOfHearing({ court: null, id: 5197, committeeCode: committee })
    ).toBeNull()
  })
})
