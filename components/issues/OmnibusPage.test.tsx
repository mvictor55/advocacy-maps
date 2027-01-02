import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import issues from "../../public/locales/en/issues.json"
import { InsidePage } from "./InsidePage"
import type { CarrierView, InsidePageProps, OmnibusRow } from "./omnibus"
import { OmnibusPage } from "./OmnibusPage"

/** The page's own words, filled in, so that the sentences can be read. */
const say = (key: string, options: Record<string, unknown> = {}) => {
  const find = (path: string) =>
    path
      .replace(/^issues:/, "")
      .split(".")
      .reduce<any>((at, step) => at?.[step], issues)
  const text =
    find(key) ?? find(`${key}_${options.count === 1 ? "one" : "other"}`)
  return typeof text === "string"
    ? text.replace(/{{(\w+)}}/g, (_, name) => String(options[name]))
    : key
}
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: say, i18n: { language: "en" } })
}))
jest.mock("./FollowThread", () => ({
  FollowThread: ({ words }: { words: string }) => (
    <button>{say(`${words}.none`)}</button>
  )
}))
jest.mock("./session", () => ({
  ...jest.requireActual("./session"),
  sessionOver: () => false
}))

const carrier: CarrierView = {
  court: 194,
  key: "economic-development",
  name: "the economic development bill",
  title: "The economic development bill",
  versions: [
    { bill: "H5576", branch: "House" },
    { bill: "S3228", branch: "Senate" }
  ],
  final: null,
  now: {
    ending: { how: "undecided" },
    texts: [
      { bill: "H5576", branch: "House", posted: null, passed: "2026-07-08" },
      { bill: "S3228", branch: "Senate", posted: null, passed: "2026-07-24" }
    ],
    conference: "2026-07-30"
  },
  conference: null,
  href: "/issues/194/omnibus/economic-development"
}
const link = (bill: string) => ({
  bill,
  title: `An Act about ${bill}`,
  href: `/issues/194/proposals/${bill}`
})
const row = (more: Partial<OmnibusRow>): OmnibusRow => ({
  key: "duplexes",
  name: "Duplexes",
  href: "/issues/194/proposals/duplexes",
  own: [],
  before: [],
  governor: null,
  texts: { H5576: null, S3228: { sections: ["66"] } },
  origins: {},
  ...more
})

describe("an omnibus proposal's page", () => {
  const show = (...rows: OmnibusRow[]) =>
    render(
      <OmnibusPage
        carrier={carrier}
        readFor="housing"
        rows={rows}
        checked={false}
        byAi={false}
      />
    ).container

  it("says for each proposal if it was introduced before, and who has it", () => {
    const page = show(
      row({}),
      row({
        key: "saving",
        name: "Saving for a first home",
        href: "/issues/194/proposals/S2002",
        own: [link("S2002")],
        before: [link("S2835")]
      }),
      row({ key: "stores", name: "Homes above stores", governor: "H5386" })
    )
    const [duplexes, saving, stores] = within(
      screen.getByRole("region", { name: "Housing: 3 proposals" })
    ).getAllByRole("listitem")
    expect(duplexes).toHaveTextContent("No earlier bill found")
    expect(duplexes).toHaveTextContent("House version, H.5576Not in it")
    expect(duplexes).toHaveTextContent("Senate version, S.3228In itSection 66")
    expect(
      within(saving).getByRole("link", { name: "Saving for a first home" })
    ).toHaveAttribute("href", "/issues/194/proposals/S2002")
    expect(saving).toHaveTextContent("Yes, in a bill of its own: S.2002")
    expect(saving).toHaveTextContent("Yes, with other proposals, in S.2835")
    expect(stores).toHaveTextContent("New in the Governor's version, H.5386")
    expect(page).toHaveTextContent("Not checked by a person yet")
    expect(page).not.toHaveTextContent("Added")
    expect(page).toHaveTextContent(
      "with a conference committee since Jul 30, 2026"
    )
  })
})

it("names a consolidated amendment, and the member's that is listed in it", () => {
  const named = (number: string, by: string | null) => ({
    number,
    title: "",
    by,
    isConsolidated: !by
  })
  const page = render(
    <OmnibusPage
      carrier={carrier}
      readFor="housing"
      rows={[
        row({
          texts: { H5576: { sections: ["6A"] }, S3228: { sections: ["66"] } },
          origins: {
            H5576: [
              {
                how: "new",
                sections: ["6A"],
                by: [named("A", null)],
                members: [named("544", "Poe")]
              }
            ],
            S3228: [{ how: "new", sections: ["66"], by: [], members: [] }]
          }
        })
      ]}
      checked={false}
      byAi={false}
    />
  ).container
  expect(page).toHaveTextContent(
    "Added by Consolidated Amendment A. It closely matches a member's amendment listed there, Amendment 544, by Rep. Poe"
  )
  expect(page).toHaveTextContent(
    "Added in debate. No single amendment closely matches."
  )
})

describe("the page of a proposal with no bill of its own", () => {
  const share = {
    version: "S3228",
    bill: null,
    found: 1,
    of: 1,
    differs: "",
    values: []
  }
  const props: InsidePageProps = {
    court: 194,
    insideKey: "housing-appeals-committee",
    name: "Who sits on the state Housing Appeals Committee",
    would: "It would change who sits on the committee.",
    carrier,
    happened: {
      how: "passedSenate",
      share,
      shares: [share],
      date: null,
      act: null
    },
    texts: [
      {
        bill: "S3228",
        of: "Senate",
        says: "The committee has 5 members.",
        sections: ["17"],
        passed: "2026-07-24",
        posted: null
      }
    ],
    parts: [{ issue: "housing", id: 5367, name: "Zoning", checked: false }],
    before: [link("S993"), link("S2835")],
    laws: null,
    neighbors: [],
    origins: {}
  }

  it("names the amendment that added it, and what was in the draft", () => {
    const origins = {
      S3228: [
        {
          how: "draft" as const,
          sections: ["17"],
          by: [],
          members: []
        },
        {
          how: "new" as const,
          sections: ["18", "19"],
          by: [
            {
              number: "495",
              title: "Juvenile Jurisdiction",
              by: "Crighton",
              isConsolidated: false
            }
          ],
          members: []
        }
      ]
    }
    const page = render(<InsidePage {...props} origins={origins} />).container
    expect(page).toHaveTextContent("Section 17: In the committee's draft")
    expect(page).toHaveTextContent(
      "Sections 18, 19: Added by Amendment 495, by Sen. Crighton"
    )
    expect(screen.getByRole("link", { name: "Amendment 495" })).toHaveAttribute(
      "href",
      "/bills/194/S3228?tab=amendments&amendment=495"
    )
    expect(page).toHaveTextContent(
      "comes from the Legislature's record, by a fixed rule"
    )
  })

  it("says which bills carry it, and sends testimony to the one that does", () => {
    const page = render(<InsidePage {...props} />).container
    expect(page).toHaveTextContent(
      "Passed the Senate, as part of the economic development bill, S.3228"
    )
    expect(page).toHaveTextContent(
      "Each of these bills holds other proposals too"
    )
    expect(page).toHaveTextContent("Before that: S.993, S.2835")
    expect(
      screen.getByRole("link", { name: "Write testimony on S.3228" })
    ).toHaveAttribute("href", "/submit-testimony?billId=S3228&court=194")
    expect(
      screen.getByText(/keeps it, changes it or leaves it out/)
    ).toBeInTheDocument()
  })

  it("compares the House and Senate versions, and says where one has nothing", () => {
    render(<InsidePage {...props} />)
    const table = within(
      screen.getByRole("region", { name: say("thread.nav.differences") })
    )
    const [, senate, house] = table.getAllByRole("row")
    expect(senate).toHaveTextContent("The committee has 5 members.")
    expect(house).toHaveTextContent("H.5576")
    expect(house).toHaveTextContent("Nothing on this.")
  })
})
