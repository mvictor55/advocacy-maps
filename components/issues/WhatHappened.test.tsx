import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import issues from "../../public/locales/en/issues.json"
import type { CarrierView, InCarrier } from "./omnibus"
import { WhatHappened } from "./WhatHappened"

/** The page's own words, filled in, so that the sentences can be read. */
const say = (key: string, options: Record<string, unknown> = {}) => {
  const find = (path: string) =>
    path
      .split(".")
      .reduce<any>((at, step) => at?.[step], issues as Record<string, unknown>)
  const text =
    find(key) ?? find(`${key}_${options.count === 1 ? "one" : "other"}`) ?? key
  return String(text).replace(/{{(\w+)}}/g, (_, name) => String(options[name]))
}
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: say, i18n: { language: "en" } })
}))

const carrier = (more: Partial<CarrierView> = {}): CarrierView => ({
  court: 194,
  key: "budget",
  name: "the supplemental budget",
  title: "The supplemental budget",
  versions: [
    { bill: "H4615", branch: "House" },
    { bill: "S2670", branch: "Senate" }
  ],
  final: null,
  now: {
    ending: { how: "undecided" },
    texts: [
      { bill: "H4615", branch: "House", posted: null, passed: "2025-10-15" },
      { bill: "S2670", branch: "Senate", posted: null, passed: "2025-10-23" }
    ],
    conference: "2025-10-30"
  },
  conference: null,
  href: "/issues/194/omnibus/budget",
  ...more
})
const share = (version: string, found: number, of = 17) => ({
  version,
  bill: "H341",
  found,
  of,
  differs: "",
  values: []
})
const show = (
  happened: Partial<InCarrier["happened"]>,
  of: CarrierView = carrier(),
  checked = false,
  origins: InCarrier["origins"] = {}
) => {
  const first = happened.share ?? share("H4615", 17)
  return render(
    <WhatHappened
      court={194}
      id="H341"
      found={[
        {
          carrier: of,
          happened: {
            how: "posted",
            share: first,
            shares: [first],
            date: null,
            act: null,
            ...happened
          },
          differs: [],
          checked,
          origins
        }
      ]}
    />
  ).container
}
const LAW = {
  how: "law" as const,
  date: "2025-11-25",
  act: "Chapter 73 of the Acts of 2025"
}

it("says when it became law, and in which bill", () => {
  const box = show(
    { ...LAW, share: share("H4761", 17) },
    carrier({ final: "H4761" })
  )
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Became law on Nov 25, 2025, as part of the supplemental budget, H.4761"
  )
  expect(box).toHaveTextContent("It is Chapter 73 of the Acts of 2025.")
  expect(box).toHaveTextContent("In H.4761: all 17 sections of H.341.")
  expect(box).toHaveTextContent("Not checked by a person yet")
  expect(
    screen.getByRole("link", { name: "Compare the texts" })
  ).toHaveAttribute(
    "href",
    "/issues/194/proposals/H341/compare?from=H341&to=H4761"
  )
})

it("says how much became law, where only part of it did", () => {
  const box = show(
    { ...LAW, share: share("H4761", 3) },
    carrier({ final: "H4761" })
  )
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Part of this became law: 3 of 17 sections"
  )
  expect(box).toHaveTextContent("They're in the supplemental budget, H.4761")
})

it("says so where the final version leaves it out", () => {
  const box = show({ ...LAW, how: "leftOut" }, carrier({ final: "H4761" }))
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Left out of the final version of the supplemental budget, H.4761"
  )
  expect(box).toHaveTextContent("It was in the House's version, H.4615.")
  expect(box).toHaveTextContent("no match for it in the final one")
})

it("says which chamber passed it, and that the other's version hasn't got it", () => {
  const box = show({ how: "passedHouse" })
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Passed the House, as part of the supplemental budget, H.4615"
  )
  expect(box).toHaveTextContent(
    "MAPLE found no match for it in the Senate's version, S.2670."
  )
  expect(box).toHaveTextContent(
    "with a conference committee since Oct 30, 2025"
  )
})

it("counts each version, where both have it", () => {
  const shares = [share("H4615", 17), share("S2670", 4)]
  const box = show({ how: "passedBoth", share: shares[0], shares })
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Passed both chambers, in different versions of the supplemental budget"
  )
  expect(box).toHaveTextContent("In the Senate's version, S.2670: 4 of 17")
})

it("says AI read sections only where it was asked about them", () => {
  const ruled = share("H4615", 17)
  expect(show({ share: ruled, shares: [ruled] })).not.toHaveTextContent("AI")
  const read = { ...ruled, byAi: true as const }
  expect(show({ share: read, shares: [read] })).toHaveTextContent(
    "AI then read the sections that write a new chapter of the law or name no law."
  )
})

it("never claims a person's check that wasn't made, or AI's as a person's", () => {
  expect(show({}, carrier(), true)).toHaveTextContent("checked by a person.")
  // One read from the carrier itself has nothing to count or compare.
  const own = { ...share("H4615", 1, 1), bill: null }
  const box = show({ share: own, shares: [own] })
  expect(box).toHaveTextContent("AI read the supplemental budget")
  expect(box).not.toHaveTextContent("Compare the texts")
})
