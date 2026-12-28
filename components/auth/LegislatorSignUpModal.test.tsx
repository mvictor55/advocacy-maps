import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import auth from "../../public/locales/en/auth.json"
import LegislatorSignUpModal from "./LegislatorSignUpModal"

const execute = jest.fn()

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => (auth as any)[key] ?? key
  })
}))
jest.mock("./hooks", () => ({
  useCreateLegislatorWithEmailAndPassword: () => ({
    execute,
    reset: jest.fn(),
    loading: false
  })
}))
jest.mock("../db/members", () => ({
  useMemberSearch: () => ({
    index: {
      representatives: [
        { MemberCode: "E_X1", Name: "Pat Example", District: "1st Sample" }
      ],
      senators: [
        { MemberCode: "SAM0", Name: "Sam Sample", District: "Second Sample" }
      ]
    }
  })
}))
jest.mock("./TermsOfServiceModal", () => ({
  __esModule: true,
  default: ({ show, onAgree }: any) =>
    show ? <button onClick={onAgree}>agree</button> : null
}))

const fill = async (email: string) => {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText("State House email"), email)
  await user.type(screen.getByLabelText("Your full name"), "Robin Aide")
  await user.type(screen.getByLabelText("Password"), "long enough")
  await user.type(screen.getByLabelText("Confirm Password"), "long enough")
  return user
}

const choose = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("combobox"))
  await user.click(await screen.findByText("Pat Example | 1st Sample"))
}

const next = () => screen.getByRole("button", { name: "Continue" })

beforeEach(() => {
  execute.mockReset().mockResolvedValue(undefined)
})

it("signs up a State House address for the legislator chosen", async () => {
  const done = jest.fn()
  render(
    <LegislatorSignUpModal show onHide={() => {}} onSuccessfulSubmit={done} />
  )
  const user = await fill("aide@mahouse.gov")
  await choose(user)
  await user.click(next())
  await user.click(await screen.findByRole("button", { name: "agree" }))
  await screen.findByRole("button", { name: "Sign Up" })
  expect(execute).toHaveBeenCalledWith(
    expect.objectContaining({
      email: "aide@mahouse.gov",
      fullName: "Robin Aide",
      memberId: "E_X1"
    })
  )
  expect(done).toHaveBeenCalled()
})

it("stops at any other address", async () => {
  render(
    <LegislatorSignUpModal
      show
      onHide={() => {}}
      onSuccessfulSubmit={() => {}}
    />
  )
  const user = await fill("aide@example.com")
  await choose(user)
  await user.click(next())
  expect(
    await screen.findByText(auth.stateHouseEmailRequired)
  ).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "agree" })).toBeNull()
})

it("stops until a legislator is chosen", async () => {
  render(
    <LegislatorSignUpModal
      show
      onHide={() => {}}
      onSuccessfulSubmit={() => {}}
    />
  )
  const user = await fill("aide@mahouse.gov")
  await user.click(next())
  expect(await screen.findByText(auth.legislatorRequired)).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "agree" })).toBeNull()
})

it("starts on the legislator whose page it was opened from", async () => {
  render(
    <LegislatorSignUpModal
      show
      onHide={() => {}}
      onSuccessfulSubmit={() => {}}
      startMemberId="SAM0"
    />
  )
  expect(
    await screen.findByText("Sam Sample | Second Sample")
  ).toBeInTheDocument()
  const user = await fill("aide@masenate.gov")
  await user.click(next())
  await user.click(await screen.findByRole("button", { name: "agree" }))
  await screen.findByRole("button", { name: "Sign Up" })
  expect(execute).toHaveBeenCalledWith(
    expect.objectContaining({ memberId: "SAM0" })
  )
})
