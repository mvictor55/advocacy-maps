import "@testing-library/jest-dom"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { forgetAsked, readAsked, rememberAsked } from "../auth/signInResume"
import Login from "./Login"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

const replace = jest.fn()
let mockQuery: Record<string, string | string[]> = {}
jest.mock("next/router", () => ({
  useRouter: () => ({ query: mockQuery, isReady: true, replace })
}))
// Where the signInResume flag is read from the address.
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))

type MockUser = { uid: string; email: string; emailVerified: boolean }
let mockAuth: { user: MockUser | null; authFlowStep: string | null }
jest.mock("components/auth/redux", () => ({
  useAuth: () => mockAuth,
  authStepChanged: (step: string) => ({ type: "auth/step", payload: step })
}))
const mockDispatch = jest.fn()
jest.mock("components/hooks", () => ({ useAppDispatch: () => mockDispatch }))

// Signing in reaches Firebase; here it is finished by hand.
let mockSignIn: { execute: jest.Mock; loading: boolean; error?: Error }
const mockRecheck = {
  execute: jest.fn(),
  loading: false,
  status: "not-requested"
}
const mockSendAgain = {
  execute: jest.fn(),
  loading: false,
  status: "not-requested"
}
jest.mock("components/auth/hooks", () => ({
  useSignInWithEmailAndPassword: () => mockSignIn,
  useRecheckEmailVerified: () => mockRecheck,
  useSendEmailVerification: () => mockSendAgain
}))
jest.mock("components/auth/verificationEmailCooldown", () => ({
  useRecentVerificationEmail: () => false
}))

let mockGoogleDone: () => void = () => {}
jest.mock("components/auth/SocialSignOnButtons", () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: () => void }) => {
    mockGoogleDone = onComplete
    return <button type="button">{"google"}</button>
  }
}))
jest.mock("components/auth/ForgotPasswordModal", () => ({
  __esModule: true,
  default: ({ show }: { show?: boolean }) =>
    show ? <div role="dialog">{"forgot password form"}</div> : null
}))

const rosa: MockUser = {
  uid: "rosa",
  email: "rosa@example.org",
  emailVerified: true
}
const hearingPath = "/issues/194/housing/5474"
const on = (query: Record<string, string> = {}) =>
  (mockQuery = { signInResume: "enabled", ...query })
const heading = () => screen.getByRole("heading", { level: 2 })
const logIn = async () => {
  fireEvent.change(screen.getByLabelText("email"), {
    target: { value: "rosa@example.org" }
  })
  fireEvent.change(screen.getByLabelText("password"), {
    target: { value: "a-long-password" }
  })
  fireEvent.click(screen.getByRole("button", { name: "signIn" }))
  await waitFor(() => expect(mockSignIn.execute).toHaveBeenCalledTimes(1))
}

beforeEach(() => {
  mockQuery = {}
  mockAuth = { user: null, authFlowStep: null }
  mockSignIn = { execute: jest.fn(() => Promise.resolve()), loading: false }
  mockRecheck.execute.mockReset().mockResolvedValue(false)
  mockSendAgain.execute.mockReset().mockResolvedValue(undefined)
  mockDispatch.mockClear()
  replace.mockClear()
  forgetAsked()
})

describe("the log-in page with signInResume off", () => {
  it("is as it was: no account or password help, and no word of what it is for", () => {
    mockQuery = { redirect: hearingPath, action: "follow" }
    rememberAsked({
      action: "follow",
      target: "hearing-194-5474",
      name: "Landlord, Tenant & Home Rule Petitions",
      path: hearingPath
    })
    render(<Login />)
    expect(heading()).toHaveTextContent("signInToAccess")
    expect(screen.queryByText("forgotPassword2")).toBeNull()
    expect(screen.queryByText("signInResume.createAccount")).toBeNull()
  })

  it("leaves someone who is already signed in where they are", () => {
    mockQuery = { redirect: hearingPath }
    mockAuth.user = rosa
    render(<Login />)
    expect(replace).not.toHaveBeenCalled()
    expect(heading()).toHaveTextContent("signInToAccess")
  })

  it("goes back to the page as soon as its own log-in succeeds", async () => {
    mockQuery = { redirect: hearingPath }
    render(<Login />)
    await logIn()
    await waitFor(() => expect(replace).toHaveBeenCalledWith(hearingPath))
  })

  it("goes back to the page after Google's window", () => {
    mockQuery = { redirect: hearingPath }
    render(<Login />)
    act(() => mockGoogleDone())
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })

  it("goes home after Google's window where the address names another site", () => {
    mockQuery = { redirect: "https://example.com/login" }
    render(<Login />)
    act(() => mockGoogleDone())
    expect(replace).toHaveBeenCalledWith("/")
  })
})

describe("what the log-in page says it is for", () => {
  it("names the hearing a reader pressed Follow on", () => {
    on({ redirect: hearingPath, action: "follow" })
    rememberAsked({
      action: "follow",
      target: "hearing-194-5474",
      name: "Landlord, Tenant & Home Rule Petitions",
      path: hearingPath
    })
    render(<Login />)
    expect(heading()).toHaveTextContent(
      'signInResume.title.follow {"name":"Landlord, Tenant & Home Rule Petitions"}'
    )
    expect(screen.getByText("signInResume.next.follow")).toBeInTheDocument()
  })

  it("says it is to follow something even where this browser has no name for it", () => {
    on({ redirect: hearingPath, action: "follow" })
    render(<Login />)
    expect(heading()).toHaveTextContent("signInResume.title.followUnnamed")
  })

  it("names whose testimony a reader pressed Cosign on", () => {
    on({ redirect: "/bills/194/H1234?tab=testimony", action: "cosign" })
    rememberAsked({
      action: "cosign",
      target: "t-rosa",
      name: "Rosa Quill",
      path: "/bills/194/H1234?tab=testimony"
    })
    render(<Login />)
    expect(heading()).toHaveTextContent(
      'signInResume.title.cosign {"name":"Rosa Quill"}'
    )
    expect(screen.getByText("signInResume.next.cosign")).toBeInTheDocument()
  })

  it("names the bill for a link to the testimony form", () => {
    on({ redirect: "/submit-testimony?billId=S968&court=194" })
    render(<Login />)
    expect(heading()).toHaveTextContent(
      'signInResume.title.testify {"name":"S.968"}'
    )
    expect(screen.getByText("signInResume.next.testify")).toBeInTheDocument()
  })

  it("is a plain log-in with nothing asked for", () => {
    on()
    render(<Login />)
    expect(heading()).toHaveTextContent("signInResume.title.plain")
    expect(screen.queryByText(/signInResume\.next/)).toBeNull()
  })
})

describe("ways in besides logging in", () => {
  it("opens the forgotten-password form over the page", () => {
    on({ redirect: hearingPath, action: "follow" })
    render(<Login />)
    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "forgotPassword2" }))
    expect(screen.getByRole("dialog")).toHaveTextContent("forgot password form")
  })

  it("opens the header's sign-up for a new account", () => {
    on({ redirect: hearingPath, action: "follow" })
    render(<Login />)
    fireEvent.click(
      screen.getByRole("button", { name: "signInResume.createAccount" })
    )
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "auth/step",
      payload: "chooseProfileType"
    })
  })
})

describe("once the reader is signed in", () => {
  it("takes them back to the page they pressed Follow on", () => {
    on({ redirect: hearingPath, action: "follow" })
    const { rerender } = render(<Login />)
    expect(replace).not.toHaveBeenCalled()

    mockAuth = { user: rosa, authFlowStep: null }
    rerender(<Login />)
    expect(replace).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith(hearingPath)
    expect(screen.getByRole("status")).toHaveTextContent(
      "signInResume.signedIn"
    )
    // And only once, however often the page draws before it has gone.
    rerender(<Login />)
    expect(replace).toHaveBeenCalledTimes(1)
  })

  it("takes someone who arrives signed in straight on", () => {
    on({ redirect: "/submit-testimony?billId=S968&court=194" })
    mockAuth.user = rosa
    render(<Login />)
    expect(replace).toHaveBeenCalledWith(
      "/submit-testimony?billId=S968&court=194"
    )
  })

  it("never leaves for another site", () => {
    on({ redirect: "//example.com/issues", action: "follow" })
    mockAuth.user = rosa
    render(<Login />)
    expect(replace).toHaveBeenCalledWith("/")
  })

  it("goes home from a plain log-in", () => {
    on()
    mockAuth.user = rosa
    render(<Login />)
    expect(replace).toHaveBeenCalledWith("/")
  })

  it("waits for the sign-up windows to finish making the account", () => {
    on({ redirect: hearingPath, action: "follow" })
    const fresh = { ...rosa, emailVerified: false }
    mockAuth = { user: fresh, authFlowStep: "userSignUp" }
    const { rerender } = render(<Login />)
    expect(replace).not.toHaveBeenCalled()

    // The window that says an email was sent is still over the page.
    mockAuth = { user: fresh, authFlowStep: "verifyEmail" }
    rerender(<Login />)
    expect(replace).not.toHaveBeenCalled()

    // Following needs no verified email: on they go once it is closed.
    mockAuth = { user: fresh, authFlowStep: null }
    rerender(<Login />)
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })

  it("moves on when the account shows as signed in, not when the form returns", async () => {
    on({ redirect: hearingPath, action: "follow" })
    const { rerender } = render(<Login />)
    await logIn()
    await act(async () => {})
    expect(replace).not.toHaveBeenCalled()

    mockAuth = { user: rosa, authFlowStep: null }
    rerender(<Login />)
    expect(replace).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })

  it("waits for its own log-in to finish", () => {
    on({ redirect: hearingPath, action: "follow" })
    mockSignIn.loading = true
    mockAuth.user = rosa
    const { rerender } = render(<Login />)
    expect(replace).not.toHaveBeenCalled()
    mockSignIn = { ...mockSignIn, loading: false }
    rerender(<Login />)
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })

  it("waits for Google's window to finish, which may be making the account", () => {
    on({ redirect: hearingPath, action: "follow" })
    const { rerender } = render(<Login />)
    fireEvent.click(screen.getByRole("button", { name: "google" }))
    mockAuth = { user: rosa, authFlowStep: null }
    rerender(<Login />)
    expect(replace).not.toHaveBeenCalled()

    act(() => mockGoogleDone())
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })

  it("stays put when Google's window is closed without signing in", () => {
    on({ redirect: hearingPath, action: "follow" })
    render(<Login />)
    fireEvent.click(screen.getByRole("button", { name: "google" }))
    act(() => mockGoogleDone())
    expect(replace).not.toHaveBeenCalled()
    expect(heading()).toHaveTextContent("signInResume.title.followUnnamed")
  })
})

describe("a new account whose email is not verified yet", () => {
  const fresh = { ...rosa, emailVerified: false }
  const form = "/submit-testimony?billId=S968&court=194"

  it("is told so, and kept here, when it came to write testimony", () => {
    on({ redirect: form })
    mockAuth.user = fresh
    render(<Login />)
    expect(replace).not.toHaveBeenCalled()
    expect(heading()).toHaveTextContent("signInResume.verify.title")
    expect(
      screen.getByText(
        /signInResume\.verify\.sent {"email":"rosa@example.org"}/
      )
    ).toHaveTextContent("signInResume.verify.testify")
    expect(
      screen.getByRole("link", { name: "signInResume.verify.later" })
    ).toHaveAttribute("href", "/bills/194/S968")
  })

  it("goes on to the form once the email is verified", () => {
    on({ redirect: form })
    mockAuth.user = fresh
    const { rerender } = render(<Login />)
    fireEvent.click(screen.getByRole("button", { name: "verifiedCheck" }))
    expect(mockRecheck.execute).toHaveBeenCalledTimes(1)

    mockAuth = { user: rosa, authFlowStep: null }
    rerender(<Login />)
    expect(replace).toHaveBeenCalledWith(form)
  })

  it("can ask for the email again", () => {
    on({ redirect: form })
    mockAuth.user = fresh
    render(<Login />)
    fireEvent.click(
      screen.getByRole("button", { name: "signInResume.verify.again" })
    )
    expect(mockSendAgain.execute).toHaveBeenCalledWith(fresh)
  })

  it("is kept here for a cosign too, and can drop it to go back to the page", () => {
    const path = "/bills/194/H1234?tab=testimony"
    on({ redirect: path, action: "cosign" })
    rememberAsked({
      action: "cosign",
      target: "t-rosa",
      name: "Rosa Quill",
      path
    })
    mockAuth.user = fresh
    render(<Login />)
    expect(replace).not.toHaveBeenCalled()
    expect(screen.getByText(/signInResume\.verify\.sent/)).toHaveTextContent(
      "signInResume.verify.cosign"
    )

    const later = screen.getByRole("link", {
      name: "signInResume.verify.later"
    })
    expect(later).toHaveAttribute("href", path)
    // Going back by choice must not open the cosign form there.
    later.addEventListener("click", e => e.preventDefault())
    fireEvent.click(later)
    expect(readAsked()).toBeUndefined()
  })

  it("is taken back to follow, which needs no verified email", () => {
    on({ redirect: hearingPath, action: "follow" })
    mockAuth.user = fresh
    render(<Login />)
    expect(replace).toHaveBeenCalledWith(hearingPath)
  })
})
