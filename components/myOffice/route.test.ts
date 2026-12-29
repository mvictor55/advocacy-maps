/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from "next"

jest.mock("components/chat/server", () => ({ signedInToken: jest.fn() }))
jest.mock("components/issues/histories", () => ({
  database: () => ({ url: "https://db.test/documents" })
}))
const mockFlags = { myOffice: true }
jest.mock("components/featureFlags", () => ({ flags: () => mockFlags }))

import handler from "../../pages/api/my-office"

const { signedInToken } = jest.requireMock("components/chat/server")
const fetchMock = jest.fn()
global.fetch = fetchMock as any

async function call(method = "GET") {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    setHeader: jest.fn(),
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: unknown) {
      this.body = body
      return this
    },
    end() {
      return this
    }
  }
  await handler(
    {
      method,
      headers: { authorization: "Bearer theirs" }
    } as NextApiRequest,
    res as unknown as NextApiResponse
  )
  return res
}

const profile = (fields: Record<string, string>) => ({
  ok: true,
  status: 200,
  json: async () => ({
    fields: Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])
    )
  })
})

beforeEach(() => {
  jest.clearAllMocks()
  mockFlags.myOffice = true
  signedInToken.mockResolvedValue({ uid: "u-1", role: "legislator" })
  fetchMock.mockResolvedValue(profile({ role: "legislator", memberId: "ABC0" }))
})

it("is not there where the switch is off", async () => {
  mockFlags.myOffice = false
  expect((await call()).statusCode).toBe(404)
  expect(signedInToken).not.toHaveBeenCalled()
})

it("opens for a legislator's approved account, and says whose office it is", async () => {
  const res = await call()
  expect(res).toMatchObject({ statusCode: 200, body: { memberCode: "ABC0" } })
  // Read as the account itself, of itself.
  expect(fetchMock).toHaveBeenCalledWith(
    "https://db.test/documents/profiles/u-1",
    { headers: { authorization: "Bearer theirs" } }
  )
})

it("refuses anyone signed out", async () => {
  signedInToken.mockResolvedValue(null)
  expect((await call()).statusCode).toBe(401)
})

it.each([
  ["user"],
  ["organization"],
  ["pendingLegislator"],
  ["admin"],
  [undefined]
])(
  "refuses an account whose role is %s, whatever its profile says",
  async role => {
    signedInToken.mockResolvedValue({ uid: "u-1", role })
    expect((await call()).statusCode).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  }
)

it.each([
  [{ role: "user", memberId: "ABC0" }],
  [{ role: "legislator" }],
  [{ memberId: "ABC0" }]
])("refuses one whose profile is %j", async fields => {
  fetchMock.mockResolvedValue(profile(fields as Record<string, string>))
  expect((await call()).statusCode).toBe(403)
})

it("opens nothing when the profile can't be read", async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 500 })
  expect((await call()).statusCode).toBe(502)
  fetchMock.mockRejectedValue(new Error("down"))
  expect((await call()).statusCode).toBe(502)
})
