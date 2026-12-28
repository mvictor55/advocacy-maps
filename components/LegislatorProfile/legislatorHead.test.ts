import type { TFunction } from "next-i18next"
import common from "../../public/locales/en/common.json"
import legislators from "../../public/locales/en/legislators.json"
import { legislatorHead } from "./legislatorHead"

// The real wording, as the page's head reads it: a key of common.json, or
// one of legislators.json written "legislators:…".
const t = ((key: string, vars: Record<string, unknown> = {}) => {
  const [file, path] = key.startsWith("legislators:")
    ? [legislators, key.slice("legislators:".length)]
    : [common, key]
  const found = path.split(".").reduce((o: any, part) => o?.[part], file)
  return typeof found === "string"
    ? found.replace(/{{(\w+)}}/g, (_, v) => String(vars[v]))
    : key
}) as unknown as TFunction

const named = {
  name: "Rowan Q. Alder",
  branch: "House",
  district: "9th Hampden",
  party: "Democrat"
}

describe("what a shared link to a legislator's page shows", () => {
  it("names the legislator, office, party and district, and what the page holds", () => {
    expect(
      legislatorHead({ court: 194, memberCode: "RQA1", named }, t)
    ).toEqual({
      title: "Rowan Q. Alder",
      description:
        "State Representative Rowan Q. Alder, Democratic Party, 9th Hampden district. Bills, votes and committees in the 2025–2026 session of the Massachusetts Legislature.",
      image: "https://malegislature.gov/Legislators/Profile/170/RQA1.jpg"
    })
  })

  it("calls a member of the Senate a State Senator, in their own session", () => {
    const senator = {
      ...named,
      branch: "Senate",
      district: "Second Essex",
      party: "Republican"
    }
    expect(
      legislatorHead({ court: 193, memberCode: "RQA0", named: senator }, t)
        .description
    ).toBe(
      "State Senator Rowan Q. Alder, Republican Party, Second Essex district. Bills, votes and committees in the 2023–2024 session of the Massachusetts Legislature."
    )
  })

  it("words another party as the page's own label does", () => {
    expect(
      legislatorHead(
        {
          court: 194,
          memberCode: "RQA1",
          named: { ...named, party: "Unenrolled" }
        },
        t
      ).description
    ).toContain("Rowan Q. Alder, Unenrolled Party, 9th Hampden district.")
  })

  it("leaves the party out where the record has none", () => {
    expect(
      legislatorHead(
        { court: 194, memberCode: "RQA1", named: { ...named, party: "" } },
        t
      ).description
    ).toBe(
      "State Representative Rowan Q. Alder, 9th Hampden district. Bills, votes and committees in the 2025–2026 session of the Massachusetts Legislature."
    )
  })

  it("says nothing of its own where the member could not be read", () => {
    expect(
      legislatorHead({ court: 194, memberCode: "RQA1", named: null }, t)
    ).toEqual({})
  })
})
