import { subIssueOf } from "../subIssues"
import { insideOf, OMNIBUS, omnibusOf, textsOf } from "./index"

const { inside, carriers, carried } = omnibusOf(194)

/** The keys that have a page. Each is an address people have: add to them, and
 * never change or take one out. */
const PAGES = [
  "homes-where-stores-are-allowed",
  "homes-on-religious-land",
  "duplexes",
  "accessory-apartments",
  "tenants-chance-to-buy",
  "zoning-board-training",
  "zoning-board-deadlines",
  "mayors-zoning-changes",
  "housing-appeals-committee",
  "zoning-grant-preference",
  "tax-breaks-for-new-homes",
  "older-homeowners-tax-break",
  "renter-savings",
  "local-wetlands-rules",
  "former-railroad-land",
  "commercial-buildings-into-homes",
  "veterans-supportive-housing",
  "former-state-buildings",
  "seasonal-communities-homes",
  "homes-kept-affordable",
  "named-housing-projects"
]

it("keeps the address of every proposal that has a page", () => {
  expect(inside.filter(({ page }) => page).map(({ key }) => key)).toEqual(PAGES)
})

it("has a page for each that no bill is just about, and a bill for the rest", () => {
  for (const { key, page, own } of inside)
    expect([key, page || own.length > 0]).toEqual([key, true])
})

it("has addresses that can't be taken for a bill's number, or for each other's", () => {
  for (const { key } of inside) expect(key).toMatch(/^[a-z]+(-[a-z]+)*$/)
  expect(new Set(inside.map(({ key }) => key)).size).toBe(inside.length)
  const keys = OMNIBUS.flatMap(({ carriers }) => carriers.map(c => c.key))
  expect(new Set(keys).size).toBe(keys.length)
})

it("names carriers, texts and sub-issues there are", () => {
  for (const one of inside) {
    const carrier = carriers.find(({ key }) => key === one.carrier)!
    expect(textsOf(carrier, one).length).toBe(Object.keys(one.texts).length)
    expect(one.subIssues.length).toBeGreaterThan(0)
    for (const id of one.subIssues)
      expect([id, !!subIssueOf(id)]).toEqual([id, true])
    for (const { sections, says } of Object.values(one.texts))
      expect(sections.length * says.length).toBeGreaterThan(0)
  }
})

it("says a bill is just about one proposal only where its text was matched", () => {
  for (const carrier of carriers) {
    const versions = carrier.versions.map(({ bill }) => bill)
    for (const { key, own, before } of insideOf({ inside }, carrier))
      for (const bill of [...own, ...before])
        expect([
          key,
          bill,
          carried.some(c => c.bill === bill && versions.includes(c.version))
        ]).toEqual([key, bill, true])
  }
})
