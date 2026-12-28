import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import en from "../../public/locales/en/common.json"
import { LetterSummary, SENDERS_SHOWN, SentBy } from "./SentBy"

// The words themselves, so the sentences they make can be read here.
const mockWords = en.formLetter as Record<string, string>
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts: Record<string, unknown> = {}) => {
      const name = key.replace("formLetter.", "")
      const words =
        mockWords[name] ??
        mockWords[`${name}_${opts.count === 1 ? "one" : "other"}`]
      return words.replace(/{{(\w+)}}/g, (_, k) => String(opts[k]))
    }
  })
}))

const senders = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: `Person ${i}` }))

const show = (n: number, props = {}) =>
  render(
    <SentBy
      senders={senders(n)}
      sentBy={{ people: n, organizations: 0 }}
      {...props}
    >
      {({ name }) => name}
    </SentBy>
  )

describe("SentBy", () => {
  it("says how many sent it, and lists them when asked", () => {
    show(3)
    expect(screen.getByText(/Sent by 3 people\./)).toBeInTheDocument()
    expect(screen.queryByText("Person 0")).toBeNull()
    const see = screen.getByRole("button", { name: "See who" })
    expect(see).toHaveAttribute("aria-expanded", "false")
    fireEvent.click(see)
    expect(
      screen.getAllByRole("listitem").map(item => item.textContent)
    ).toEqual(["Person 0", "Person 1", "Person 2"])
    fireEvent.click(screen.getByRole("button", { name: "Hide who" }))
    expect(screen.queryByText("Person 0")).toBeNull()
  })

  it("lists many a few at a time", () => {
    show(SENDERS_SHOWN + 2)
    fireEvent.click(screen.getByRole("button", { name: "See who" }))
    expect(screen.queryByText(`Person ${SENDERS_SHOWN}`)).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Show 2 more" }))
    expect(screen.getByText(`Person ${SENDERS_SHOWN + 1}`)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull()
  })

  it("names organizations apart, and says where there may be more", () => {
    show(2, { sentBy: { people: 1, organizations: 1 }, atLeast: true })
    expect(
      screen.getByText(/Sent by at least 1 person and 1 organization\./)
    ).toBeInTheDocument()
  })
})

describe("LetterSummary", () => {
  it("says how many letters there are and how many sent them", () => {
    const { container, rerender } = render(
      <LetterSummary letters={0} sentBy={{ people: 0, organizations: 0 }} />
    )
    expect(container).toBeEmptyDOMElement()
    rerender(
      <LetterSummary letters={1} sentBy={{ people: 47, organizations: 0 }} />
    )
    expect(container).toHaveTextContent(
      "One letter was sent by 47 people, and is shown once."
    )
    rerender(
      <LetterSummary letters={3} sentBy={{ people: 92, organizations: 1 }} />
    )
    expect(container).toHaveTextContent(
      "3 letters were each sent by more than one person, 92 people and 1 organization in all. Each letter is shown once."
    )
  })
})
