import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { Entries } from "./HearingThreads"
import { IssueVoices } from "./IssueVoices"
import type { Proposal } from "./proposals"
import {
  foldLetters,
  rollUp,
  sendersOf,
  TestimonyRecord,
  TestimonyView
} from "./testimony"

const mockQuery: Record<string, string> = {}
jest.mock("next/router", () => ({ useRouter: () => ({ query: mockQuery }) }))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))
// The search server is not reached here.
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

const FORM =
  "Dear committee, please report this bill favorably. Our ponds need lifeguards, and every family that swims in them deserves to come home safe."

const filed = (
  id: string,
  author: string,
  over: Partial<TestimonyRecord> = {}
): TestimonyRecord => ({
  id,
  billId: "H10",
  position: "endorse",
  content: FORM,
  authorUid: `uid-${author}`,
  authorDisplayName: author,
  authorRole: "user",
  publishedAt: Date.UTC(2025, 5, Number(id.slice(1)), 16),
  ...over
})

// Three people and a club sent one letter, one of them on two bills with
// other punctuation; a fifth wrote their own.
const records = [
  filed("t1", "River Stone"),
  filed("t2", "River Stone", {
    billId: "S20",
    content: FORM.replace(".", "!")
  }),
  filed("t3", "Wren Field"),
  filed("t4", "Sandy Marsh", { content: "Ponds are fine." }),
  filed("t5", "Pond Club", { authorRole: "organization" }),
  filed("t6", "Heath Brook")
]

const turnOn = () => (mockQuery.formLetterGroups = "enabled")
afterEach(() => delete mockQuery.formLetterGroups)

describe("a form letter in a roll-up", () => {
  it("is folded into its latest sending, with everyone who sent it", () => {
    const folded = foldLetters(rollUp(records))
    expect(folded.map(({ entry }) => entry.id)).toEqual(["t6", "t4"])
    expect(folded[0].sent).toMatchObject({
      sentBy: { people: 3, organizations: 1 },
      atLeast: false
    })
    expect(folded[0].sent!.entries.map(e => e.id)).toEqual([
      "t6",
      "t5",
      "t3",
      "t2",
      "t1"
    ])
    expect(folded[1].sent).toBeNull()
  })

  it("puts nobody's account id in the page", () => {
    expect(JSON.stringify(rollUp(records))).not.toContain("uid-")
  })

  it("says 'at least' where the search held back some testimony", () => {
    const sent = sendersOf(rollUp(records.map(r => ({ ...r, short: true }))))
    expect(sent?.atLeast).toBe(true)
  })
})

describe("Entries", () => {
  const list = (entries: TestimonyView[]) =>
    render(<Entries entries={entries} />)

  it("lists every filing while the flag is off", () => {
    list(rollUp(records))
    expect(screen.getAllByRole("listitem")).toHaveLength(6)
    expect(screen.queryByText(/formLetter/)).toBeNull()
  })

  it("lists the letter once with the flag on, and who sent it", () => {
    turnOn()
    list(rollUp(records))
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
    expect(screen.queryByText("Wren Field")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "formLetter.seeWho" }))
    const who = within(screen.getByRole("list", { name: "formLetter.who" }))
    expect(who.getByText("Wren Field")).toBeInTheDocument()
    expect(
      who
        .getAllByRole("link", { name: "hearing.testimony.read" })
        .map(link => link.getAttribute("href"))
    ).toEqual(["t6", "t5", "t3", "t2", "t1"].map(id => `/testimony/${id}`))
  })
})

describe("IssueVoices", () => {
  const entries = rollUp(records)
  const [first] = foldLetters(entries)
  const show = () =>
    render(
      <IssueVoices
        court={194}
        issueKey="environment"
        voices={{
          count: entries.length,
          latest: [
            {
              proposal: { billId: "H10", title: "Pond safety" } as Proposal,
              count: entries.length,
              ...first
            }
          ],
          letters: { count: 1, ...sendersOf(entries)! }
        }}
      />
    )

  it("counts every filing, and says what is one letter with the flag on", () => {
    show()
    expect(screen.getByText(/voices\.count {"count":6}/)).toBeInTheDocument()
    expect(screen.getByText('voices.more_here {"count":5}')).toBeInTheDocument()
    expect(screen.queryByText(/voices\.letters/)).toBeNull()
  })

  it("does not count the letter's other senders again as more", () => {
    turnOn()
    show()
    expect(screen.getByText(/voices\.count {"count":6}/)).toBeInTheDocument()
    expect(screen.getByText('voices.more_here {"count":1}')).toBeInTheDocument()
    expect(screen.getByText(/voices\.letters {"count":1/)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "formLetter.seeWho" })
    ).toBeInTheDocument()
  })
})
