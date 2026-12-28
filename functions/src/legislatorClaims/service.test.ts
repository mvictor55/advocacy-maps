import { currentGeneralCourt } from "../shared"
import { checkLegislatorSignup } from "./checkSignup"
import { removeLegislator } from "./claims"
import { fakeAdmin } from "./fakeAdmin.testUtil"
import {
  answerClaimLink,
  MAX_SENDS,
  readClaimLink,
  requestClaim,
  RESEND_AFTER
} from "./service"

jest.mock("../firebase", () => ({ Timestamp: class {} }))

const START = new Date("2027-02-01T15:00:00Z")
const later = (ms: number) => new Date(START.getTime() + ms)
const DAY = 24 * 60 * 60 * 1000

const member = (Name: string, EmailAddress: string | null) => ({
  content: { Name, EmailAddress }
})

/** Rep. Example's office: `staff` signed up as a staffer, `rep` with the
 * legislator's own address. */
function office() {
  const at = `/generalCourts/${currentGeneralCourt}/members`
  const admin = fakeAdmin({
    [`${at}/E_X1`]: member("Pat Example", "Pat.Example@mahouse.gov"),
    [`${at}/NOMAIL`]: member("Sam Sample", null),
    [`${at}/ODD`]: member("Lee Odd", "lee@example.com")
  })
  const add = (uid: string, email: string, memberId: string, rest = {}) => {
    admin.addUser(uid, {
      email,
      emailVerified: true,
      customClaims: { role: "pendingLegislator" },
      ...rest
    })
    void admin.db.doc(`/profiles/${uid}`).set({
      fullName: `Person ${uid}`,
      role: "pendingLegislator",
      memberId
    } as any)
  }
  add("staff", "aide@mahouse.gov", "E_X1")
  add("rep", "pat.example@mahouse.gov", "E_X1")
  const ask = (uid: string, now = START, options = {}) =>
    requestClaim({ ...admin, now }, uid, options)
  /** The token in the latest claim link emailed. */
  const link = () =>
    admin
      .emails()
      .flatMap(
        e => /legislator-claim#(\S+)/.exec(e.message.text)?.slice(1) ?? []
      )
      .pop()!
  return { ...admin, add, ask, link }
}

let env: NodeJS.ProcessEnv
beforeEach(() => {
  env = process.env
  process.env = { ...env, GCLOUD_PROJECT: "digital-testimony-prod" }
})
afterEach(() => {
  process.env = env
})

describe("signing up", () => {
  const signup = (
    email: string,
    { memberId = "E_X1", role }: { memberId?: any; role?: string } = {}
  ) => {
    const { db, auth, addUser } = office()
    addUser("new", { email, customClaims: role ? { role } : undefined })
    return checkLegislatorSignup({ db, auth }, { uid: "new", memberId })
  }

  it("needs a State House address", async () => {
    await expect(signup("aide@mahouse.gov")).resolves.toBe("aide@mahouse.gov")
    await expect(signup("aide@gmail.com")).rejects.toMatchObject({
      code: "permission-denied"
    })
  })

  it.each(["NOPE", "", "a/b", undefined, null])(
    "refuses %p as the legislator",
    memberId =>
      expect(
        signup("aide@mahouse.gov", { memberId: memberId ?? 0 })
      ).rejects.toMatchObject({ code: "invalid-argument" })
  )

  it.each(["admin", "organization", "legislator"])(
    "refuses an account that is already %s",
    role =>
      expect(signup("aide@mahouse.gov", { role })).rejects.toMatchObject({
        code: "permission-denied"
      })
  )
})

describe("a legislator who signs up with their own address", () => {
  it("gets the page with no second email", async () => {
    const o = office()
    await expect(o.ask("rep")).resolves.toEqual({ status: "claimed" })
    expect(o.emails()).toEqual([])
    expect(o.role("rep")).toBe("legislator")
    expect(o.get("/profiles/rep")).toMatchObject({
      role: "legislator",
      public: true,
      memberId: "E_X1",
      fullName: "Pat Example"
    })
    expect(o.get("/legislatorClaims/E_X1")).toMatchObject({
      uid: "rep",
      via: "officialEmail",
      requestedBy: "Person rep"
    })
  })
})

describe("a staffer", () => {
  it("has to verify their own address first", async () => {
    const o = office()
    o.add("staff", "aide@mahouse.gov", "E_X1", { emailVerified: false })
    await expect(o.ask("staff")).rejects.toMatchObject({
      code: "failed-precondition"
    })
    expect(o.emails()).toEqual([])
  })

  it("has the link sent to the legislator, not to themselves", async () => {
    const o = office()
    await expect(o.ask("staff")).resolves.toEqual({ status: "linkSent" })
    const [email] = o.emails()
    expect(email.to).toEqual(["Pat.Example@mahouse.gov"])
    expect(email.message.text).toContain("Person staff (aide@mahouse.gov)")
    expect(o.role("staff")).toBe("pendingLegislator")
  })

  it("can't read the link's secret back from the record", async () => {
    const o = office()
    await o.ask("staff")
    const secret = o.link().split(".")[1]
    const record = JSON.stringify(o.get("/legislatorClaimRequests/staff"))
    expect(record).not.toContain(secret)
  })

  it("is only emailed about again when asked, and not too often", async () => {
    const o = office()
    await o.ask("staff")
    await o.ask("staff", later(RESEND_AFTER * 2))
    expect(o.emails()).toHaveLength(1)
    await expect(
      o.ask("staff", later(RESEND_AFTER - 1), { resend: true })
    ).rejects.toMatchObject({ code: "resource-exhausted" })
    for (let i = 1; i < MAX_SENDS; i++) {
      await expect(
        o.ask("staff", later(i * RESEND_AFTER), { resend: true })
      ).resolves.toEqual({ status: "linkSent" })
    }
    await expect(
      o.ask("staff", later(MAX_SENDS * RESEND_AFTER), { resend: true })
    ).resolves.toEqual({ status: "needsAdmin" })
    expect(o.emails()).toHaveLength(MAX_SENDS)
  })

  it.each(["NOMAIL", "ODD", "GONE"])(
    "waits for an admin when MAPLE can't email the office (%s)",
    async memberId => {
      const o = office()
      o.add("staff", "aide@mahouse.gov", memberId)
      await expect(o.ask("staff")).resolves.toEqual({ status: "needsAdmin" })
      expect(o.emails()).toEqual([])
    }
  )

  it("is told when another account has the page", async () => {
    const o = office()
    await o.ask("rep")
    await expect(o.ask("staff")).resolves.toEqual({ status: "taken" })
    expect(o.emails()).toEqual([])
  })
})

describe("the emailed link", () => {
  const sent = async () => {
    const o = office()
    await o.ask("staff")
    const answer = (approve: boolean, now = START, token = o.link()) =>
      answerClaimLink({ ...o, now }, token, approve)
    const read = (now = START, token = o.link()) =>
      readClaimLink({ ...o, now }, token)
    return { ...o, answer, read }
  }

  it("changes nothing when it is only opened", async () => {
    const o = await sent()
    await expect(o.read()).resolves.toMatchObject({
      legislator: "Pat Example",
      requesterName: "Person staff",
      requesterEmail: "aide@mahouse.gov",
      state: "open"
    })
    expect(o.role("staff")).toBe("pendingLegislator")
  })

  it("gives the staffer the page when it is approved", async () => {
    const o = await sent()
    await expect(o.answer(true)).resolves.toEqual({ state: "approved" })
    expect(o.role("staff")).toBe("legislator")
    expect(o.get("/profiles/staff")).toMatchObject({
      fullName: "Pat Example",
      memberId: "E_X1",
      public: true
    })
    expect(o.get("/legislatorClaims/E_X1")).toMatchObject({
      uid: "staff",
      via: "emailedLink",
      requestedBy: "Person staff"
    })
    const [, told] = o.emails()
    expect(told.to).toEqual(["aide@mahouse.gov"])
    expect(told.message.subject).toContain("You can now manage Pat Example")
    expect(told.message.text).toContain(
      `/legislators/${currentGeneralCourt}/E_X1`
    )
    // Pressing the button twice is harmless.
    await expect(o.answer(true)).resolves.toEqual({ state: "approved" })
    expect(o.emails()).toHaveLength(2)
  })

  it("makes the account an ordinary, private one when declined", async () => {
    const o = await sent()
    await expect(o.answer(false)).resolves.toEqual({ state: "declined" })
    expect(o.role("staff")).toBe("user")
    expect(o.get("/profiles/staff")).toMatchObject({
      role: "user",
      memberId: null,
      public: false
    })
    expect(o.get("/legislatorClaims/E_X1")).toBeUndefined()
    const [, told] = o.emails()
    expect(told.to).toEqual(["aide@mahouse.gov"])
    expect(told.message.text).toContain("turned down your request")
    await expect(o.read()).resolves.toMatchObject({ state: "declined" })
    await expect(o.answer(true)).rejects.toMatchObject({
      code: "failed-precondition"
    })
  })

  it("stops working after a week", async () => {
    const o = await sent()
    const after = later(7 * DAY)
    await expect(o.read(after)).resolves.toMatchObject({ state: "expired" })
    await expect(o.answer(true, after)).rejects.toMatchObject({
      code: "deadline-exceeded"
    })
  })

  it("is replaced by the next one", async () => {
    const o = await sent()
    const first = o.link()
    await o.ask("staff", later(RESEND_AFTER), { resend: true })
    await expect(o.read(START, first)).rejects.toMatchObject({
      code: "not-found"
    })
    await expect(o.answer(true)).resolves.toEqual({ state: "approved" })
  })

  it.each(["", "staff", "staff.", "staff.wrong", ".x", "a/b.c", "nobody.x"])(
    "refuses a made-up link (%p)",
    async token => {
      const o = await sent()
      await expect(o.answer(true, START, token)).rejects.toMatchObject({
        code: "not-found"
      })
    }
  )

  it("doesn't take the page from the account that has it", async () => {
    const o = await sent()
    await o.ask("rep")
    await expect(o.answer(true)).resolves.toEqual({ state: "taken" })
    expect(o.role("staff")).toBe("pendingLegislator")
    expect(o.get("/legislatorClaims/E_X1")).toMatchObject({ uid: "rep" })
  })
})

it("goes to the test address outside production", async () => {
  process.env.GCLOUD_PROJECT = "digital-testimony-dev"
  process.env.LETTER_TEST_RECIPIENT = "tester@example.com"
  const o = office()
  await o.ask("staff")
  const [email] = o.emails()
  expect(email.to).toEqual(["tester@example.com"])
  expect(email.message.subject).toContain("Pat.Example@mahouse.gov")
  expect(email.message.text).toContain("https://maple-dev.vercel.app/")
})

it("frees the page and gives the account its own name back", async () => {
  const o = office()
  await o.ask("staff")
  await answerClaimLink({ ...o, now: START }, o.link(), true)
  await removeLegislator(o, "staff")
  expect(o.role("staff")).toBe("user")
  expect(o.get("/profiles/staff")).toMatchObject({
    fullName: "Person staff",
    memberId: null,
    public: false
  })
  await expect(o.ask("rep")).resolves.toEqual({ status: "claimed" })
})
