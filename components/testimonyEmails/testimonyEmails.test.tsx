import "@testing-library/jest-dom"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react"
import { EmailReview } from "./EmailReview"
import { EmailStatuses, MyEmailStatuses } from "./EmailStatuses"
import type { EmailRecord } from "./records"
import { Emailed, useTestimonyEmails } from "./useTestimonyEmails"

/** The wording a reader sees. */
jest.mock("next-i18next", () => {
  const words = jest.requireActual("../../public/locales/en/testimony.json")
  const t = (key: string, opts: Record<string, unknown> = {}) => {
    const found = key.split(".").reduce((at: any, part) => at?.[part], words)
    if (typeof found !== "string") throw Error(`No words for ${key}`)
    return found.replace(/{{(\w+)}}/g, (_, name) => String(opts[name]))
  }
  return { useTranslation: () => ({ t }) }
})

let mockAddress: Record<string, string>
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockAddress })
}))
let mockSwitch: boolean
jest.mock("components/featureFlags", () => ({
  flags: () => ({ testimonyEmails: mockSwitch })
}))
let mockVerified: boolean
jest.mock("components/auth", () => {
  const user = { uid: "ada", email: "ada@example.com" }
  const [yes, no] = [true, false].map(emailVerified => ({
    ...user,
    emailVerified
  }))
  return { useAuth: () => ({ user: mockVerified ? yes : no }) }
})

const MEMBERS: Record<string, object> = {
  R1: { Name: "Rae Rep", District: "1st", EmailAddress: "rae@example.gov" },
  S1: { Name: "Sy Sen", District: "2nd", EmailAddress: "sy@example.gov" }
}
let mockProfile: object
let mockHearings: string[]
const mockGetBill = jest.fn()
jest.mock("components/db", () => ({
  useProfile: () => ({ loading: false, profile: mockProfile }),
  getMember: async (_: number, id?: string) => (id ? MEMBERS[id] : undefined),
  getBill: async (court: number, id: string) => {
    mockGetBill()
    return {
      court,
      id,
      content: { Title: "An Act on tests" },
      hearingIds: mockHearings
    }
  }
}))
let mockNotice: string
let mockStarts: number
jest.mock("components/db/common", () => ({
  loadDoc: async () => ({
    startsAt: { toMillis: () => mockStarts },
    content: {
      Name: "Joint Committee on Tests",
      Status: "Confirmed",
      Description: mockNotice
    }
  })
}))
jest.mock("components/db/events", () => ({ timeZone: "America/New_York" }))
jest.mock("components/testimony/cosign/loadCosignParent", () => ({
  loadCosignParent: async () => ({ fullName: "Rosa Quill", content: "Hers." })
}))
jest.mock("components/links", () => ({
  External: ({ href, children }: any) => <a href={href}>{children}</a>,
  Internal: ({ href, children }: any) => <a href={href}>{children}</a>
}))
jest.mock("components/buttons", () => ({
  CopyButton: ({ children, text }: any) => (
    <button data-copies={text}>{children}</button>
  )
}))

let mockRecords: EmailRecord[] | undefined
const mockApprove = jest.fn(async (_: unknown) => undefined)
const mockRead = jest.fn()
jest.mock("./records", () => ({
  useEmailRecords: (id?: string) => {
    mockRead(id)
    return { records: id ? mockRecords : [], failed: false }
  },
  approveTestimonyEmails: (approved: unknown) => mockApprove(approved)
}))

const DAY = 24 * 60 * 60 * 1000
const CLEAR =
  "Written testimony can be submitted via email at panel@example.gov."

const written: Emailed = {
  court: 197,
  billId: "H1234",
  position: "endorse",
  content: "Please pass this."
}
const publication = {
  id: "t1",
  version: 1,
  fullName: "Ada Lovelace",
  representativeId: "R1",
  senatorId: "S1"
}

function Page({ emailed }: { emailed: Emailed }) {
  const emails = useTestimonyEmails(emailed)
  return (
    <>
      <EmailReview
        emails={emails}
        testimony={emailed.content}
        kinds={emailed.cosigns ? ["legislators"] : ["legislators", "committee"]}
        cosign={!!emailed.cosigns}
      />
      <button onClick={() => void emails.approve()}>Publish</button>
      {emails.refused && "refused"}
    </>
  )
}
const show = async (emailed: Emailed = written) => {
  const shown = render(<Page emailed={emailed} />)
  await act(async () => {
    await new Promise(r => setTimeout(r, 0))
  })
  return shown
}
const card = (name: RegExp) => within(screen.getByRole("region", { name }))
const toLegislators = () => card(/^To your representative and senator$/)
const toCommittee = () => card(/^To the committee$/)
const publish = () =>
  act(async () => void fireEvent.click(screen.getByText("Publish")))

beforeEach(() => {
  mockAddress = {}
  mockSwitch = true
  mockVerified = true
  mockProfile = {
    fullName: "Ada Lovelace",
    representative: { id: "R1", name: "Rae Rep", district: "1st" },
    senator: { id: "S1", name: "Sy Sen", district: "2nd" }
  }
  mockHearings = ["hearing-7"]
  mockNotice = CLEAR
  mockStarts = Date.now() + 9 * DAY
  mockRecords = []
  jest.clearAllMocks()
})

describe("the switch", () => {
  it("shows and reads nothing while it is off", async () => {
    mockSwitch = false
    await show()
    expect(screen.queryAllByRole("region")).toEqual([])
    expect(mockGetBill).not.toHaveBeenCalled()
    await publish()
    expect(mockApprove).not.toHaveBeenCalled()
  })

  it("in the address alone, shows the emails as a test and sends nothing", async () => {
    mockSwitch = false
    mockAddress = { testimonyEmails: "enabled" }
    await show({ ...written, publication })
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This is a test. Nothing will be sent."
    )
    expect(toCommittee().getByText(/Dear Chairs/)).toBeInTheDocument()
    await publish()
    expect(mockApprove).not.toHaveBeenCalled()
    expect(mockRead).not.toHaveBeenCalledWith("t1")
  })
})

describe("before testimony is published", () => {
  it("shows both emails and hands over exactly what it shows", async () => {
    await show()
    expect(
      toLegislators().getByText(/^As your constituent/)
    ).toBeInTheDocument()
    expect(toCommittee().queryByText(/constituent/)).toBeNull()
    expect(
      toCommittee().getByText(/send testimony to panel@example.gov/)
    ).toBeInTheDocument()
    expect(toCommittee().getByRole("link")).toHaveAttribute(
      "href",
      "https://malegislature.gov/Events/Hearings/Detail/7"
    )
    expect(
      toCommittee().getByText(
        "Yours will be counted in it, even if you don’t send your own email to the committee."
      )
    ).toBeInTheDocument()
    expect(screen.getByText(/it can’t be taken back/)).toBeInTheDocument()
    await publish()
    const { approved } = mockApprove.mock.calls[0][0] as any
    expect(approved.map((a: any) => a.kind)).toEqual([
      "legislators",
      "committee"
    ])
    for (const { letter } of approved)
      expect(screen.getAllByText(letter.subject)).not.toHaveLength(0)
    expect(approved[0].letter.cc).toBe("ada@example.com")
  })

  it("leaves out one that is turned off", async () => {
    await show()
    fireEvent.click(toCommittee().getByRole("checkbox"))
    await publish()
    const { approved } = mockApprove.mock.calls[0][0] as any
    expect(approved.map((a: any) => a.kind)).toEqual(["legislators"])
  })

  it("says there is no notice yet, and emails only the legislators", async () => {
    mockHearings = []
    await show()
    expect(toCommittee().getByText(/no hearing notice yet/)).toBeInTheDocument()
    expect(
      toCommittee().getByText(/^If this bill gets a hearing/)
    ).toBeInTheDocument()
    expect(toCommittee().queryByRole("checkbox")).toBeNull()
    await publish()
    const { approved } = mockApprove.mock.calls[0][0] as any
    expect(approved.map((a: any) => a.kind)).toEqual(["legislators"])
  })

  it("shows an unclear notice and how to submit it yourself", async () => {
    mockNotice = "Tests and quizzes"
    await show()
    const committee = toCommittee()
    expect(committee.getByText("Tests and quizzes")).toBeInTheDocument()
    expect(committee.getByRole("link")).toBeInTheDocument()
    expect(committee.getByText("Copy your testimony")).toHaveAttribute(
      "data-copies",
      "Please pass this."
    )
    expect(committee.queryByRole("checkbox")).toBeNull()
    expect(committee.queryByText(/one summary/)).toBeNull()
  })

  it("promises no summary once its time has passed", async () => {
    mockStarts = Date.now() + 60 * 60 * 1000
    await show()
    expect(toCommittee().getByRole("checkbox")).toBeChecked()
    expect(screen.queryByText(/one summary/)).toBeNull()
  })

  it("leads to the profile where no legislators are saved", async () => {
    mockProfile = { fullName: "Ada Lovelace" }
    await show()
    expect(toLegislators().getByRole("link")).toHaveAttribute(
      "href",
      "/edit-profile/about-you"
    )
    expect(toCommittee().getByRole("checkbox")).toBeChecked()
  })

  it("needs a verified email address", async () => {
    mockVerified = false
    await show()
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Verify your email address"
    )
    await publish()
    expect(mockApprove).not.toHaveBeenCalled()
  })

  it("carries a co-signer's note, and nothing without one", async () => {
    const cosigns = { id: "t-rosa", authorUid: "rosa" }
    const { unmount } = await show({ ...written, cosigns })
    expect(toLegislators().getByText(/by Rosa Quill/)).toBeInTheDocument()
    expect(screen.getByText("Yours will be counted in it.")).toBeInTheDocument()
    unmount()
    await show({ ...written, content: "", cosigns })
    expect(
      toLegislators().getByText(/^Without a note, your co-sign is counted/)
    ).toBeInTheDocument()
    await publish()
    expect(mockApprove).not.toHaveBeenCalled()
  })

  it("says so where MAPLE refuses the emails, and shows them again", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {})
    mockApprove.mockRejectedValueOnce(Error("changed"))
    await show()
    await publish()
    await waitFor(() => expect(screen.getByText("refused")).toBeVisible())
    expect(mockGetBill).toHaveBeenCalledTimes(2)
  })
})

describe("an edit", () => {
  const sent = (over: Partial<EmailRecord> = {}): EmailRecord => ({
    id: "e1",
    kind: "legislators",
    version: 1,
    status: "sent",
    updated: false,
    letter: { to: "Rep. Rae Rep" },
    ...over
  })

  it("sends nothing until its author turns an email on, marked updated", async () => {
    mockRecords = [sent()]
    await show({ ...written, publication })
    for (const s of screen.getAllByRole("checkbox")) expect(s).not.toBeChecked()
    await publish()
    expect(mockApprove).not.toHaveBeenCalled()

    fireEvent.click(toLegislators().getByRole("checkbox"))
    await publish()
    const { approved } = mockApprove.mock.calls[0][0] as any
    expect(approved).toHaveLength(1)
    expect(approved[0].letter.subject).toMatch(/\(updated\)$/)
  })

  it("replaces one still waiting, and says so before it is published", async () => {
    mockRecords = [sent({ status: "waiting" })]
    const { unmount } = await show({ ...written, publication })
    expect(screen.getByRole("alert")).toHaveTextContent(
      "If you publish this edit, MAPLE won’t send that one."
    )
    fireEvent.click(toLegislators().getByRole("checkbox"))
    await publish()
    const { approved } = mockApprove.mock.calls[0][0] as any
    // Nobody was sent the first, so nothing is updated.
    expect(approved[0].letter.subject).toMatch(/An Act on tests$/)
    unmount()

    await show({ ...written, publication, published: true })
    expect(screen.queryByRole("alert")).toBeNull()
  })
})

describe("where each email is", () => {
  const record = (
    kind: EmailRecord["kind"],
    over: Partial<EmailRecord>
  ): EmailRecord => ({
    id: kind,
    kind,
    version: 1,
    status: "waiting",
    updated: false,
    letter: { to: "panel@example.gov" },
    ...over
  })

  it("is said for each, and never as delivered", () => {
    const { container } = render(
      <EmailStatuses
        records={[
          record("committee", { status: "sent" }),
          record("legislators", { status: "queued" })
        ]}
      />
    )
    const [a, b] = screen.getAllByRole("listitem")
    expect(a).toHaveTextContent("Waiting to be sent")
    expect(b).toHaveTextContent(/panel@example.gov.*Sent$/)
    expect(container).not.toHaveTextContent(/deliver|opened/i)
  })

  it("has words for every reason", () => {
    for (const reason of ["withdrawn", "edited", "noTestAddress"] as const)
      render(
        <EmailStatuses
          records={[record("committee", { status: "notSent", reason })]}
        />
      )
    expect(screen.getAllByText(/^Not sent/)).toHaveLength(3)
  })

  it("asks for a new email once an edit stops one that waited", () => {
    const old = record("committee", { id: "old" })
    const page = (records: EmailRecord[], version: number) => (
      <EmailStatuses
        records={records}
        version={version}
        approveUrl="/approve"
      />
    )
    const { rerender } = render(page([old], 1))
    expect(screen.getByText("Waiting to be sent")).toBeInTheDocument()
    expect(screen.queryByRole("link")).toBeNull()

    // Before the job that marks it has run, and after.
    for (const e of [
      old,
      { ...old, status: "notSent", reason: "edited" } as const
    ]) {
      rerender(page([e], 2))
      expect(
        screen.getByText(/^Not sent, because you edited your testimony first/)
      ).toHaveTextContent("read the new email and approve it")
      expect(screen.getByRole("link")).toHaveAttribute("href", "/approve")
    }
    rerender(page([old, record("committee", { id: "new", version: 2 })], 2))
    expect(
      screen.getByText(/You approved a new email instead/)
    ).toBeInTheDocument()
    expect(screen.getByText("Waiting to be sent")).toBeInTheDocument()
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("isn't read on a bill's page while the switch is off", () => {
    mockSwitch = false
    mockRecords = [record("committee", {})]
    const { container } = render(<MyEmailStatuses testimony={publication} />)
    expect(container).toBeEmptyDOMElement()
    expect(mockRead).toHaveBeenCalledWith(undefined)
  })
})

it("never says an email counts as official testimony", () => {
  const { emails } = jest.requireActual(
    "../../public/locales/en/testimony.json"
  )
  expect(JSON.stringify(emails)).not.toMatch(/official|delivered/i)
})
