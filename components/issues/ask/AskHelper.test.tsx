import "@testing-library/jest-dom"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { AskHelper } from "./AskHelper"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))
jest.mock("./context", () => ({}))

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body })

/** The helper's GET, then each POST in turn. */
const server = (state: unknown, ...answers: ReturnType<typeof reply>[]) => {
  const fetch = jest.fn(async (_url: string, init?: RequestInit) =>
    init?.method === "POST" ? answers.shift()! : reply(state)
  )
  global.fetch = fetch as any
  return fetch
}

const open = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "ask.open" }))

describe("AskHelper", () => {
  it("shows nothing where the helper is off", async () => {
    const fetch = server({ on: false })
    const { container } = render(<AskHelper court={194} id="ponds" />)
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it("shows nothing where the server can't be reached", async () => {
    global.fetch = jest.fn(async () => {
      throw new Error("offline")
    }) as any
    const { container } = render(<AskHelper court={194} id="ponds" />)
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it("opens a panel that says the answers are written by AI, with questions to start with", async () => {
    server({ on: true, remaining: 5 })
    render(<AskHelper court={194} id="ponds" />)
    await open()
    expect(
      screen.getByRole("dialog", { name: "ask.title" })
    ).toBeInTheDocument()
    expect(screen.getByText("ask.note")).toBeInTheDocument()
    expect(screen.getByText("ask.how")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "ask.starter.moved" })
    ).toBeInTheDocument()
    expect(screen.getByText('ask.left {"count":5}')).toBeInTheDocument()
  })

  it("asks about this issue and links each bill an answer cites", async () => {
    const fetch = server(
      { on: true, remaining: 5 },
      reply({ text: "It advanced [S.20].", remaining: 4 })
    )
    render(<AskHelper court={194} id="ponds" />)
    await open()
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Which bills moved?" }
    })
    fireEvent.click(screen.getByRole("button", { name: "ask.send" }))

    expect(await screen.findByRole("link", { name: "S.20" })).toHaveAttribute(
      "href",
      "/bills/194/S20"
    )
    expect(screen.getByText("Which bills moved?")).toBeInTheDocument()
    expect(screen.getByText('ask.left {"count":4}')).toBeInTheDocument()
    const body = JSON.parse(fetch.mock.calls[1][1]!.body as string)
    expect(body).toEqual({
      court: 194,
      id: "ponds",
      question: "Which bills moved?",
      history: []
    })
  })

  it("sends earlier turns with a follow-up, and a starter asks its question", async () => {
    const fetch = server(
      { on: true, remaining: 5 },
      reply({ text: "First.", remaining: 4 }),
      reply({ text: "Second.", remaining: 3 })
    )
    render(<AskHelper court={194} id="ponds" />)
    await open()
    fireEvent.click(screen.getByRole("button", { name: "ask.starter.moved" }))
    await screen.findByText("First.")
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "And then?" }
    })
    fireEvent.submit(screen.getByRole("textbox").closest("form")!)
    await screen.findByText("Second.")
    expect(JSON.parse(fetch.mock.calls[2][1]!.body as string).history).toEqual([
      { q: "ask.starter.moved", a: "First." }
    ])
  })

  it("says why a question wasn't answered and keeps it to try again", async () => {
    server({ on: true, remaining: 5 }, reply({ error: "busy" }, false))
    render(<AskHelper court={194} id="ponds" />)
    await open()
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Which bills moved?" }
    })
    fireEvent.click(screen.getByRole("button", { name: "ask.send" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("ask.error.busy")
    expect(screen.getByRole("textbox")).toHaveValue("Which bills moved?")
  })

  it("stops taking questions at the day's limit", async () => {
    server({ on: true, remaining: 1 }, reply({ error: "limit" }, false))
    render(<AskHelper court={194} id="ponds" />)
    await open()
    fireEvent.click(screen.getByRole("button", { name: "ask.starter.moved" }))
    expect(await screen.findByText("ask.error.limit")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "ask.send" })).toBeDisabled()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("closes on Escape and gives focus back to its button", async () => {
    server({ on: true, remaining: 5 })
    render(<AskHelper court={194} id="ponds" />)
    await open()
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })
    const button = await screen.findByRole("button", { name: "ask.open" })
    await waitFor(() => expect(button).toHaveFocus())
  })
})
