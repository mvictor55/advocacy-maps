import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { FeedbackPanel } from "./FeedbackPanel"
import { useFeedbackForm } from "./useFeedbackForm"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: object) =>
      values ? `${key} ${JSON.stringify(values)}` : key
  }),
  Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>
}))
jest.mock("../featureFlags", () => ({
  flags: () => ({ siteFeedback: true, feedbackChat: true })
}))
jest.mock("../shared/CopyEmail", () => ({ FEEDBACK_EMAIL: "info@maple.test" }))
jest.mock("../links", () => ({
  Internal: (props: object) => <a {...props} />
}))

const context = {
  path: "/bills/194/H9001",
  title: "",
  screen: "390 × 844",
  window: "390 × 700",
  signedIn: false
}
function Harness() {
  return <FeedbackPanel feedback={useFeedbackForm()} context={context} />
}

const sent: { url: string; body: any }[] = []
let chatOn: boolean
let answers: { status?: number; body: unknown }[]
beforeEach(() => {
  sent.length = 0
  chatOn = true
  answers = []
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    if (!init) return { ok: true, json: async () => ({ on: chatOn }) }
    sent.push({ url, body: JSON.parse(String(init.body)) })
    const { status = 200, body } = answers.shift()!
    return { ok: status < 400, status, json: async () => body }
  }) as any
})

const draft = {
  kind: "bug",
  title: "Follow button does nothing",
  happened: "Nothing changed",
  expected: "",
  steps: []
}
const button = (name: string) => screen.findByRole("button", { name })
async function write(kind = "kind.bug") {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByLabelText(kind))
  await user.type(screen.getAllByRole("textbox")[0], "Follow does nothing")
  return user
}

it("asks, writes it up, and sends what the person said was right", async () => {
  answers = [
    { body: { type: "ask", text: "Were you signed in?" } },
    {
      body: {
        type: "draft",
        draft,
        similar: [{ number: 12, title: "Follow broken" }]
      }
    },
    { body: { filed: true, number: 42 } }
  ]
  const user = await write()
  await user.click(await button("next"))
  expect(await screen.findByText("Were you signed in?")).toBeInTheDocument()
  await user.type(screen.getByLabelText("chat.answer_label"), "Yes{Enter}")
  expect(await screen.findByText(draft.title)).toBeInTheDocument()
  expect(screen.queryByText("review.expected")).not.toBeInTheDocument()
  await user.click(screen.getByLabelText("review.same: Follow broken"))
  await user.click(await button("review.yes"))
  expect(await screen.findByText(/sent.body.*42/)).toBeInTheDocument()
  expect(sent[2].body).toMatchObject({
    message: "Follow does nothing",
    draft,
    sameAs: 12,
    context
  })
  expect(sent[2].body.transcript).toHaveLength(3)
})

it("has the write-up redone when it isn't quite right", async () => {
  answers = [
    { body: { type: "draft", draft, similar: [] } },
    {
      body: {
        type: "draft",
        draft: { ...draft, title: "Follow button on phones" },
        similar: []
      }
    }
  ]
  const user = await write()
  await user.click(await button("next"))
  await user.click(await button("review.no"))
  await user.type(
    screen.getByLabelText("review.change_label"),
    "Only on my phone"
  )
  await user.click(await button("review.update"))
  expect(await screen.findByText("Follow button on phones")).toBeInTheDocument()
  expect(sent[1].body).toMatchObject({ revise: draft })
})

it("can always be sent as it is", async () => {
  answers = [{ status: 502, body: {} }, { body: { filed: true, number: 7 } }]
  const user = await write("kind.idea")
  await user.click(await button("next"))
  expect(await screen.findByText("chat.failed")).toBeInTheDocument()
  await user.click(await button("send_as_is"))
  expect(await screen.findByText(/sent.body.*7/)).toBeInTheDocument()
  expect(sent[1].body.draft).toBeUndefined()
})

it("is a plain form where the chat is off, or it's neither bug nor idea", async () => {
  chatOn = false
  answers = [{ body: { filed: true, number: 8 } }]
  const user = await write()
  await user.click(await button("send"))
  expect(await screen.findByText(/sent.body.*8/)).toBeInTheDocument()
  expect(sent[0].url).toBe("/api/feedback")
})

it("keeps the person's words when they can't be filed", async () => {
  answers = [{ status: 502, body: {} }]
  const user = await write("kind.other")
  await user.click(await button("send"))
  expect(await screen.findByRole("alert")).toHaveTextContent("failed")
  expect(screen.getAllByRole("textbox")[0]).toHaveValue("Follow does nothing")
})

it("asks for a link to a sketch only with an address to send it to", async () => {
  const user = await write("kind.idea")
  expect(screen.queryByLabelText("wants_preview")).not.toBeInTheDocument()
  await user.type(screen.getByLabelText("email_label"), "pat@example.com")
  await waitFor(() =>
    expect(screen.getByLabelText("wants_preview")).toBeInTheDocument()
  )
})
