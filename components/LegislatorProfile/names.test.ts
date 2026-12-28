import { lastName, shortTitle } from "./names"

describe("lastName", () => {
  it("is the last word of the name", () => {
    expect(lastName("Rowan T. Ellery")).toBe("Ellery")
    expect(lastName("Imani Okafor-Reyes")).toBe("Okafor-Reyes")
    expect(lastName("  Ellery ")).toBe("Ellery")
  })

  it("is not the Jr. or III after it", () => {
    expect(lastName("Rowan T. Ellery, Jr.")).toBe("Ellery")
    expect(lastName("Rowan Ellery, III")).toBe("Ellery")
    expect(lastName("Rowan Ellery Sr")).toBe("Ellery")
  })
})

describe("shortTitle", () => {
  it("names a legislator as the page does in a sentence", () => {
    expect(shortTitle({ Branch: "House", Name: "Rowan T. Ellery, Jr." })).toBe(
      "Rep. Ellery"
    )
    expect(shortTitle({ Branch: "Senate", Name: "Imani Okafor-Reyes" })).toBe(
      "Sen. Okafor-Reyes"
    )
  })
})
