import {
  isBlank,
  namesOfHearing,
  namesSubject,
  plainName,
  shortName,
  wholeWords
} from "./hearingNames"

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

// Hearings of the 2025-2026 session, by the Legislature's numbers, and the
// names the standing list has for them (functions/src/shared/subIssues.ts).
describe("plainName", () => {
  it("is the name of the sub-issue drawn from the hearing", () => {
    expect(plainName(5474)).toBe("Rent, landlords and tenants")
    expect(plainName(5419)).toBe("Emergency shelter and seasonal communities")
    // The second of two hearings one sub-issue was drawn from.
    expect(plainName(5297)).toBe("Land use, zoning and permitting")
  })

  it("is null for a hearing the list was not drawn from", () => {
    expect(plainName(5485)).toBeNull()
    expect(plainName(1)).toBeNull()
  })
})

describe("namesOfHearing", () => {
  it("puts the plain name first and the committee's title second", () => {
    expect(
      namesOfHearing({ id: 5419, label: "Seasonal Communities, EOHLC, Misc" })
    ).toEqual({
      name: "Emergency shelter and seasonal communities",
      title: "Seasonal Communities, EOHLC, Misc"
    })
    expect(namesOfHearing({ id: 5304, label: "EOHLC, Misc" })).toEqual({
      name: "State housing programs",
      title: "EOHLC, Misc"
    })
  })

  it("gives no second title where the committee gave none, or it says the same", () => {
    expect(namesOfHearing({ id: 5240, label: "Bill No" })).toEqual({
      name: "Affordable housing",
      title: null
    })
    expect(namesOfHearing({ id: 5240 }).title).toBeNull()
    expect(namesOfHearing({ id: 5367, label: "Zoning & Chapter 40B" })).toEqual(
      { name: "Zoning and Chapter 40B", title: null }
    )
    expect(
      namesOfHearing({ id: 5282, label: "Matters relating to real estate" })
    ).toEqual({ name: "Real estate", title: null })
  })

  it("names a hearing the list has nothing for by the committee's title, shortened", () => {
    expect(
      namesOfHearing({ id: 5485, label: "Home Rule Petitions, Late Files" })
    ).toEqual({ name: "Home Rule Petitions, Late Files", title: null })
    expect(
      namesOfHearing({ id: 1, label: "Matters concerning public construction" })
    ).toEqual({ name: "Public construction", title: null })
  })

  it("has no name where there is neither, for the page to word", () => {
    expect(namesOfHearing({ id: 1, label: "Bill No" })).toEqual({
      name: null,
      title: null
    })
    expect(namesOfHearing({ id: 1, label: null }).name).toBeNull()
  })

  it("does not show a title the record cut off mid-word", () => {
    const cut =
      "Patient Safety and Quality, Healthcare Facilities, Workforce Development, Health Equity, and Childre"
    expect(cut).toHaveLength(100)
    expect(namesOfHearing({ id: 5236, label: cut })).toEqual({
      name: "Nursing, home care staffing and patient safety",
      title:
        "Patient Safety and Quality, Healthcare Facilities, Workforce Development, Health Equity…"
    })
    expect(namesOfHearing({ id: 1, label: cut }).name).toBe(
      "Patient Safety and Quality, Healthcare Facilities, Workforce Development, Health Equity…"
    )
  })
})

describe("wholeWords", () => {
  it("leaves a title the record holds whole", () => {
    expect(wholeWords("Zoning & Chapter 40B")).toBe("Zoning & Chapter 40B")
  })

  it("ends a title cut at the record's length at its last whole word", () => {
    expect(
      wholeWords(
        "Children's Health, Tobacco, Health Information Technology, and Professional Licensure/Scope of Pract"
      )
    ).toBe(
      "Children's Health, Tobacco, Health Information Technology, and Professional Licensure/Scope of…"
    )
  })
})
