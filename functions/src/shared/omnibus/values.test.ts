import { tokensOf, valueOf } from "./values"

const values = (text: string) =>
  tokensOf(text).flatMap(token => ("value" in token ? [token.value] : []))

it("finds dates, amounts, percentages and lengths of time", () => {
  expect(
    values(
      "Within 180 days, or by July 31, 2030, 3 members shall pay $5,000 or ten per cent of it"
    )
  ).toEqual(["180 days", "July 31, 2030", "3", "$5,000", "ten per cent"])
})

it("leaves the numbers that name a part of the law", () => {
  expect(
    values(
      "section 5 of chapter 40A, clause (3), lines 12 and 13, sections 5 to 8, 42 U.S.C. 254b, one of whom"
    )
  ).toEqual([])
  expect(values("the board may 5 times a year")).toEqual(["5"])
})

it("reads one value from two ways of writing it", () => {
  for (const [a, b] of [
    ["one hundred and eighty days", "180 days"],
    ["$5,000,000", "5 million dollars"],
    ["50 per cent", "50%"],
    ["twenty-five", "25"],
    ["2 1/2 years", "2½ years"]
  ])
    expect([a, valueOf(a)]).toEqual([a, valueOf(b)])
  expect(valueOf("30 days")).not.toBe(valueOf("30 months"))
})
