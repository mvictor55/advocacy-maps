import { isBlank, namesSubject, shortName } from "./hearingNames"

describe("namesSubject", () => {
  // Names the committees gave hearings in the 2025-2026 session.
  it("keeps the names that say what a hearing was about", () => {
    for (const name of [
      "Zoning & Chapter 40B",
      "Landlord, Tenant & Home Rule Petitions",
      "Home Insurance",
      "Constitutional Amendment",
      "Crimes II",
      "An Act to protect tenants by limiting rent increases",
      "Late-filed Local Alcohol Petitions"
    ])
      expect([name, namesSubject(name)]).toEqual([name, true])
  })

  it("sets apart the names that say only when or how the bills were filed", () => {
    for (const name of [
      "Late Files",
      "Late-File Legislation",
      "Late filed legislation",
      "Late Files II",
      "Miscellaneous",
      "Misc 2",
      "Hearing 4",
      "Hearing #5",
      "Home rule petitions",
      "Additional local bills",
      "Legislation Before Committee",
      "Written Testimony Only Hearing",
      "Bills",
      "H5681",
      ""
    ])
      expect([name, namesSubject(name)]).toEqual([name, false])
  })

  it("does not take the committee's own name for a subject", () => {
    const committee = "Joint Committee on Public Safety and Homeland Security"
    expect(namesSubject("Public Safety and Homeland Security", committee)).toBe(
      false
    )
    expect(namesSubject("Public Safety and Homeland", committee)).toBe(false)
    expect(namesSubject("Public Safety and Firearms", committee)).toBe(true)
  })
})

describe("shortName", () => {
  it("drops the stock words a hearing's name opens with", () => {
    expect(shortName("Matters concerning public construction")).toBe(
      "Public construction"
    )
    expect(shortName("Bills concerning artificial intelligence")).toBe(
      "Artificial intelligence"
    )
    expect(shortName("Zoning & Chapter 40B")).toBe("Zoning & Chapter 40B")
  })
})

describe("isBlank", () => {
  it("finds the headings left where a topic should be", () => {
    expect(isBlank("Bill No")).toBe(true)
    expect(isBlank("Bills")).toBe(true)
    expect(isBlank(" ")).toBe(true)
    expect(isBlank("Late Files")).toBe(false)
  })
})
