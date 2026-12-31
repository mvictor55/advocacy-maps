import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import type { MatchPlace } from "../../functions/src/shared/biggerBills"
import words from "../../public/locales/en/issues.json"
import { BiggerBillPage } from "./BiggerBillPage"
import type {
  BiggerBillNow,
  BiggerList,
  ListedMatch,
  MatchNow
} from "./biggerMatches"
import { endingWords, InBiggerBill, InBiggerBills } from "./BiggerBills"

/** The site's own words, so that a test reads what a reader does. */
const mockWords = words
const say = (key: string, opts: Record<string, unknown> = {}) => {
  const at = (key: string): unknown =>
    key.split(".").reduce<any>((level, step) => level?.[step], mockWords)
  const count = opts.count as number | undefined
  const found = at(key) ?? at(`${key}_${count === 1 ? "one" : "other"}`) ?? key
  return String(found).replace(/\{\{(\w+)[^}]*\}\}/g, (_, name) =>
    String(opts[name])
  )
}
const mockSay = say
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => mockSay(key, opts),
    i18n: { language: "en" }
  })
}))
jest.mock("../firebase", () => ({ firestore: {} }))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: () => "00:00",
  formatTotalSeconds: () => "0"
}))

const bill: BiggerBillNow = {
  court: 194,
  key: "economic-development",
  name: "economic development bill",
  versions: [
    { branch: "House", bill: "H5576" },
    { branch: "Senate", bill: "S3228" }
  ],
  final: null,
  ending: { how: "undecided" },
  conference: null
}
const place: MatchPlace = {
  kind: "shares",
  bill: "H2347",
  section: "1",
  version: "H5576",
  bigSection: "42",
  law: null,
  passage: "on land owned by a religious organization",
  final: null,
  checked: null
}
const t = say as unknown as Parameters<typeof endingWords>[0]

describe("Also in a bigger bill", () => {
  const show = (
    confirmed: boolean,
    carrier = "H2347",
    more: Partial<MatchNow> = {}
  ) =>
    render(
      <InBiggerBill
        issueId="housing"
        carrier={carrier}
        found={{
          bill,
          href: "/issues/194/housing/bigger-bills/economic-development",
          whole: true,
          match: {
            number: 1,
            proposal: "H2347",
            summarizes: "H2347",
            asBill: "Would allow apartments.",
            inBigger: { House: "Much the same." },
            places: [place],
            confirmed,
            result: null,
            ...more
          }
        }}
      />
    )

  it("says a match is only possible until a person has checked it", () => {
    show(false)
    expect(
      screen.getByText("Possible match. Not checked by a person.")
    ).toBeVisible()
    expect(
      screen.getByText(/Shares wording with section 1 of H\.2347/)
    ).toBeVisible()
    expect(screen.getByText(/isn't decided yet/)).toBeVisible()
    expect(screen.getByText("No match found in the Senate version.")).toBeVisible() // prettier-ignore
    expect(screen.getByText(place.passage, { exact: false })).toBeInTheDocument() // prettier-ignore
    expect(
      screen.getByRole("link", { name: "Read the House version, H.5576" })
    ).toHaveAttribute("href", "/bills/194/H5576")
    expect(
      screen.getByRole("link", {
        name: "What the economic development bill would do to housing"
      })
    ).toBeVisible()
  })

  it("drops that once one has", () => {
    show(true)
    expect(screen.getByText("Checked by a person")).toBeVisible()
    expect(screen.queryByText(/Possible match/)).toBeNull()
  })

  it("names the bill it tells of", () => {
    show(false)
    expect(screen.getByRole("heading", { name: "As H.2347" })).toBeVisible()
    expect(screen.queryByText(/carries this proposal now/)).toBeNull()
  })

  it("says where another carries the proposal, and how its terms differ", () => {
    const now = { bill: "S3161", differs: "It allows no exemption." }
    show(false, "S3161", { now })
    expect(screen.getByText("S.3161 carries this proposal now.")).toBeVisible()
    expect(screen.getByText(/It allows no exemption/)).toBeVisible()
  })

  it("claims nothing of the terms of one that was not compared", () => {
    const now = { bill: "S3161", differs: "It allows no exemption." }
    show(false, "H5700", { now })
    expect(screen.getByText("H.5700 carries this proposal now.")).toBeVisible()
    expect(screen.queryByText(/It allows no exemption/)).toBeNull()
    expect(screen.getByText(/hasn't compared its terms with those of H\.2347/)).toBeVisible() // prettier-ignore
  })

  it("says of one a person asked for what is alike, and that it is similar", () => {
    const added: MatchPlace = {
      ...place,
      kind: "similar",
      section: "",
      added: true,
      note: "Both have the state train members."
    }
    show(true, "H2347", { places: [added] })
    expect(
      screen.getByText(/section 42\. Similar to H\.2347\./)
    ).toHaveTextContent("Both have the state train members.")
    expect(screen.getByText(/a person asked for this to be listed/)).toBeInTheDocument() // prettier-ignore
    expect(screen.queryByText(/comparing the words/)).toBeNull()
  })
})

const listed = (number: number): ListedMatch => ({
  number,
  title: `An Act on homes ${number}`,
  numbers: [`H${number}`],
  href: `/issues/194/proposals/H${number}`,
  kind: number === 1 ? "shares" : "similar",
  sections: [{ branch: "House", sections: ["42", "62"] }],
  confirmed: false,
  result: null
})

describe("the short list on an issue", () => {
  const list = (count: number): BiggerList => ({
    key: bill.key,
    name: bill.name,
    ending: bill.ending,
    href: null,
    whole: true,
    matches: Array.from({ length: count }, (_, i) => listed(i + 1))
  })

  it("shows a few and then all", () => {
    render(<InBiggerBills court={194} issueKey="housing" lists={[list(6)]} />)
    expect(screen.getByText(/6 proposals here may be like parts/)).toBeVisible()
    expect(screen.getAllByRole("listitem")).toHaveLength(4)
    expect(screen.getAllByText("H.1 · Shares wording with House sections 42, 62")).toHaveLength(1) // prettier-ignore
    expect(screen.getByText("H.2 · Similar to House sections 42, 62")).toBeVisible() // prettier-ignore
    fireEvent.click(screen.getByRole("button", { name: "Show all 6" }))
    expect(screen.getAllByRole("listitem")).toHaveLength(6)
  })

  it("is not there where there is none", () => {
    const { container } = render(
      <InBiggerBills court={194} issueKey="housing" lists={[]} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe("the page of a bigger bill and an issue", () => {
  it("sets the House beside the Senate, with changes like no proposal", () => {
    render(
      <BiggerBillPage
        bill={bill}
        issue="housing"
        whole
        unchecked
        changes={[
          {
            title: "Duplexes",
            Senate: { sections: ["66"], says: "Allows duplexes." },
            matches: []
          },
          {
            title: "Religious groups' land",
            House: { sections: ["42", "62"], says: "Allows apartments." },
            matches: [listed(1)]
          }
        ]}
      />
    )
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "What the economic development bill would do to housing"
      })
    ).toBeVisible()
    const [first, second] = screen
      .getAllByRole("heading", { level: 3 })
      .map(heading => heading.closest("li")!)
    expect(first).toHaveTextContent("Nothing on this in the House version.")
    expect(first).toHaveTextContent("Section 66")
    expect(first).toHaveTextContent("No match to a proposal.")
    expect(second).toHaveTextContent("Sections 42, 62")
    expect(
      within(second).getByRole("link", { name: "On homes 1" })
    ).toBeVisible()
    expect(screen.getByText(/written by AI/)).toBeVisible()
  })
})

describe("how it ended, in words", () => {
  const law = { bill: "H9", act: "Chapter 1 of the Acts of 2027", date: null }
  const said = (
    more: Partial<BiggerBillNow>,
    result: "same" | "changed" | "leftOut" | null = null
  ) => endingWords(t, { ...bill, ...more }, "proposal", result)

  it("says what became of the proposal once the texts are compared", () => {
    const now = { final: "H9", ending: { how: "law", ...law } as const }
    expect(said(now, "same")).toBe(
      "That bill became law: Chapter 1 of the Acts of 2027. This proposal is in the final version."
    )
    expect(said(now, "leftOut")).toMatch(/was left out of the final version/)
  })

  it("doesn't guess before then, or about a veto", () => {
    expect(said({ ending: { how: "law", ...law } })).toMatch(
      /hasn't compared the final text yet/
    )
    expect(
      said({ final: "H9", ending: { how: "inPart", ...law } }, "same")
    ).toMatch(/hasn't checked which parts were vetoed/)
    expect(said({ ending: null })).toMatch(/couldn't read/)
  })

  it("says when it died with its session", () => {
    expect(said({ ending: { how: "died" } })).toMatch(/The session ended/)
  })
})
