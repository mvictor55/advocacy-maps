import qs from "qs"
import { pathToSearchState, withIssuesNow } from "./routingHelpers"

const read = (query: string) =>
  withIssuesNow(
    pathToSearchState({
      location: { href: `https://example.com/bills?${query}` } as Location,
      qsModule: qs
    })
  )

describe("a saved search's address", () => {
  const index = "bills/sort/_text_match:desc,testimonyCount:desc"

  it("names issues and parts as they are now, once each", () => {
    const state = read(
      qs.stringify({
        [index]: {
          query: "help",
          refinementList: {
            court: ["194"],
            issues: [
              "work/small-business",
              "work/economy",
              "work/insurance/5402",
              "housing/housing",
              "none"
            ]
          }
        }
      })
    )
    expect(state[index]).toMatchObject({
      query: "help",
      refinementList: {
        court: ["194"],
        issues: [
          "work/economy",
          "health/health-costs/5402",
          "housing/housing",
          "none"
        ]
      }
    })
  })

  it("is left alone where it names none", () => {
    expect(read("")).toEqual({})
    expect(read("guidedSignUp=enabled")).toEqual({ guidedSignUp: "enabled" })
  })
})
