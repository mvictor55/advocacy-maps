import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { answerLegislatorClaimLink, readLegislatorClaimLink } from "./api"
import { LegislatorClaimPage } from "./LegislatorClaimPage"

jest.mock(
  "next-i18next",
  () => jest.requireActual("./testTranslations").mockTranslations
)
jest.mock("./api", () => ({
  readLegislatorClaimLink: jest.fn(),
  answerLegislatorClaimLink: jest.fn(),
  errorCode: (err: any) => err?.code
}))

const read = readLegislatorClaimLink as unknown as jest.Mock
const answer = answerLegislatorClaimLink as unknown as jest.Mock

const link = (state = "open") => ({
  data: {
    legislator: "Pat Example",
    memberId: "E_X1",
    court: 194,
    requesterName: "Robin Aide",
    requesterEmail: "aide@mahouse.gov",
    state
  }
})

const open = (hash = "#abc.secret") => {
  window.history.replaceState(null, "", `/legislator-claim${hash}`)
  return render(<LegislatorClaimPage />)
}

beforeEach(() => {
  read.mockReset().mockResolvedValue(link())
  answer.mockReset()
})

it("says who is asking, and answers nothing by itself", async () => {
  open()
  expect(
    await screen.findByText(
      "Should Robin Aide manage Pat Example’s page on MAPLE?"
    )
  ).toBeInTheDocument()
  expect(screen.getByText(/aide@mahouse.gov/)).toBeInTheDocument()
  expect(read).toHaveBeenCalledWith({ token: "abc.secret" })
  expect(answer).not.toHaveBeenCalled()
})

it("takes the secret out of the address bar", async () => {
  open()
  await screen.findByRole("button", { name: "Yes, approve" })
  expect(window.location.hash).toBe("")
})

it.each([
  ["Yes, approve", true, "approved", /Robin Aide now manages Pat Example/],
  ["No, turn it down", false, "declined", /can’t manage Pat Example/],
  ["Yes, approve", true, "taken", /Another account already manages/]
])("%s: %s, %s", async (button, approve, state, message) => {
  answer.mockResolvedValue({ data: { state } })
  open()
  await userEvent.click(await screen.findByRole("button", { name: button }))
  expect(answer).toHaveBeenCalledWith({ token: "abc.secret", approve })
  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
})

it("lets the office try again when the answer didn't go through", async () => {
  answer.mockRejectedValueOnce({ code: "functions/internal" })
  open()
  const yes = await screen.findByRole("button", { name: "Yes, approve" })
  await userEvent.click(yes)
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Something went wrong"
  )
  expect(yes).toBeEnabled()
})

it.each(["expired", "approved", "declined"])(
  "offers no buttons once the link is %s",
  async state => {
    read.mockResolvedValue(link(state))
    open()
    expect(await screen.findByText(/Robin Aide/)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  }
)

it("says so when the link is wrong or missing", async () => {
  read.mockRejectedValue({ code: "functions/not-found" })
  const { unmount } = open()
  expect(await screen.findByText(/This link doesn’t work/)).toBeInTheDocument()
  unmount()

  read.mockClear()
  open("")
  expect(await screen.findByText(/This link doesn’t work/)).toBeInTheDocument()
  expect(read).not.toHaveBeenCalled()
})
