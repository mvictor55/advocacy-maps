import type { CallableRequest } from "firebase-functions/v2/https"
import { Timestamp } from "../firebase"
import { withdrawalRefusal } from "./cosign"
import { performDeleteTestimony } from "./deleteTestimony"
import { withdrawCosignHandler } from "./withdrawCosign"

/** A small stand-in for Firestore: documents by path, and the few ways a
 * deletion reads and writes them. */
const mockStore = new Map<string, Record<string, any>>()
jest.mock("../firebase", () => {
  const actual = jest.requireActual("../firebase")
  const at = (path: string) => path.replace(/^\//, "")
  const snap = (path: string) => ({
    id: path.split("/").pop(),
    ref: { path },
    exists: mockStore.has(path),
    data: () => mockStore.get(path)
  })
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, _: string, value: unknown) =>
        query(() => paths().filter(p => mockStore.get(p)![field] === value)),
      orderBy: (field: string) =>
        query(() =>
          paths().sort(
            (a, b) =>
              mockStore.get(b)![field].toMillis() -
              mockStore.get(a)![field].toMillis()
          )
        ),
      limit: (n: number) => query(() => paths().slice(0, n)),
      read: () => ({ docs: paths().map(snap) })
    }
    return q
  }
  const keys = () => [...mockStore.keys()]
  return {
    ...actual,
    storage: {},
    db: {
      doc: (path: string) => ({ path: at(path) }),
      collection: (path: string) =>
        query(() =>
          keys().filter(k => k.slice(0, k.lastIndexOf("/")) === at(path))
        ),
      collectionGroup: (name: string) =>
        query(() => keys().filter(k => k.split("/").at(-2) === name)),
      // All or nothing: the writes wait for the run to finish.
      runTransaction: async (run: (t: any) => Promise<unknown>) => {
        const writes: (() => void)[] = []
        const result = await run({
          get: async (from: any) => from.read?.() ?? snap(from.path),
          update: (ref: any, data: Record<string, any>) =>
            writes.push(() => {
              const next: Record<string, any> = {
                ...mockStore.get(ref.path),
                ...data
              }
              for (const [field, value] of Object.entries(next))
                if (actual.FieldValue.delete().isEqual?.(value))
                  delete next[field]
              mockStore.set(ref.path, next)
            }),
          delete: (ref: any) => writes.push(() => mockStore.delete(ref.path))
        })
        writes.forEach(write => write())
        return result
      }
    }
  }
})
jest.mock("firebase-functions/logger")

const BILL = "generalCourts/194/bills/H1234"
const published = (uid: string, id: string) =>
  `users/${uid}/publishedTestimony/${id}`

const testimony = (uid: string, id: string, rest = {}) => ({
  id,
  authorUid: uid,
  authorDisplayName: `Person ${uid}`,
  authorRole: "user",
  fullName: `Person ${uid}`,
  billId: "H1234",
  billTitle: "An Act to test",
  court: 194,
  position: "endorse",
  content: "Please pass this bill.",
  version: 1,
  public: true,
  publishedAt: Timestamp.fromMillis(1000),
  updatedAt: Timestamp.fromMillis(1000),
  attachmentId: null,
  ballotQuestionId: null,
  conferenceId: null,
  cosignOfId: null,
  cosignOfAuthorUid: null,
  ...rest
})

const cosigns = { cosignOfId: "t-rosa", cosignOfAuthorUid: "rosa" }
const draftOf = (rest = {}) => ({
  billId: "H1234",
  court: 194,
  position: "endorse",
  content: "I agree.",
  ballotQuestionId: null,
  conferenceId: null,
  publishedVersion: 1,
  ...rest
})

const withdraw = (
  uid: string | undefined,
  data: unknown = { publicationId: "t-ana" }
) =>
  withdrawCosignHandler({
    auth: uid && { uid, token: {} },
    data
  } as unknown as CallableRequest)

const original = process.env.BILL_COSIGNS
beforeEach(() => {
  process.env.BILL_COSIGNS = "on"
  mockStore.clear()
  // Rosa's testimony, Ana's cosign of it, and Sol's own testimony.
  mockStore.set(published("rosa", "t-rosa"), testimony("rosa", "t-rosa"))
  mockStore.set(
    published("ana", "t-ana"),
    testimony("ana", "t-ana", {
      ...cosigns,
      content: "I agree.",
      publishedAt: Timestamp.fromMillis(3000)
    })
  )
  mockStore.set(
    published("sol", "t-sol"),
    testimony("sol", "t-sol", {
      position: "oppose",
      publishedAt: Timestamp.fromMillis(2000)
    })
  )
  mockStore.set("users/ana/draftTestimony/d-ana", draftOf(cosigns))
  mockStore.set("users/ana/archivedTestimony/a-1", { id: "t-ana" })
  mockStore.set(BILL, {
    testimonyCount: 3,
    endorseCount: 2,
    neutralCount: 0,
    opposeCount: 1,
    latestTestimonyId: "t-ana",
    latestTestimonyAt: Timestamp.fromMillis(3000)
  })
})
afterAll(() => {
  if (original === undefined) delete process.env.BILL_COSIGNS
  else process.env.BILL_COSIGNS = original
})

/** Nothing was deleted, and the bill counts what it did. */
const expectNothingDone = (before: Map<string, unknown>) =>
  expect(new Map(mockStore)).toEqual(before)

describe("withdrawCosign", () => {
  it("deletes the caller's cosign and lowers the bill's totals", async () => {
    expect(await withdraw("ana")).toEqual({ deleted: true })

    expect(mockStore.has(published("ana", "t-ana"))).toBe(false)
    expect(mockStore.get(BILL)).toMatchObject({
      testimonyCount: 2,
      endorseCount: 1,
      neutralCount: 0,
      opposeCount: 1,
      latestTestimonyId: "t-sol"
    })
    // Nobody else's testimony goes with it.
    expect(mockStore.has(published("rosa", "t-rosa"))).toBe(true)
    expect(mockStore.has(published("sol", "t-sol"))).toBe(true)
  })

  it("keeps the archive's copy, as any deletion does", async () => {
    await withdraw("ana")
    expect(mockStore.has("users/ana/archivedTestimony/a-1")).toBe(true)
  })

  it("deletes the cosign's draft, so the bill is open to them again", async () => {
    await withdraw("ana")
    expect(mockStore.has("users/ana/draftTestimony/d-ana")).toBe(false)
  })

  it("leaves a draft that is not the cosign's", async () => {
    mockStore.set("users/ana/draftTestimony/d-ana", draftOf())
    await withdraw("ana")
    expect(mockStore.get("users/ana/draftTestimony/d-ana")).toMatchObject({
      content: "I agree."
    })
  })

  it("answers a second withdrawal without counting it twice", async () => {
    await withdraw("ana")
    expect(await withdraw("ana")).toEqual({ deleted: false })
    expect(mockStore.get(BILL)).toMatchObject({ testimonyCount: 2 })
  })

  it("does nothing to another person's cosign", async () => {
    const before = new Map(mockStore)
    expect(await withdraw("sol")).toEqual({ deleted: false })
    // The caller's id is the only one it reads, whatever the request says.
    expect(
      await withdraw("sol", { publicationId: "t-ana", uid: "ana" })
    ).toEqual({ deleted: false })
    expectNothingDone(before)
  })

  it("refuses testimony that is not a cosign", async () => {
    const before = new Map(mockStore)
    await expect(
      withdraw("sol", { publicationId: "t-sol" })
    ).rejects.toMatchObject({
      code: "failed-precondition",
      message: "Only a cosign can be withdrawn"
    })
    expectNothingDone(before)
  })

  it("refuses a cosign of conference testimony", async () => {
    mockStore.set(
      published("ana", "t-conference"),
      testimony("ana", "t-conference", {
        ...cosigns,
        position: "passNothing",
        conferenceId: "data-privacy"
      })
    )
    const before = new Map(mockStore)
    await expect(
      withdraw("ana", { publicationId: "t-conference" })
    ).rejects.toMatchObject({
      message: "Only a cosign of testimony on a bill can be withdrawn"
    })
    expectNothingDone(before)
  })

  it("refuses everything where BILL_COSIGNS is not on", async () => {
    const before = new Map(mockStore)
    for (const value of ["off", undefined]) {
      if (value === undefined) delete process.env.BILL_COSIGNS
      else process.env.BILL_COSIGNS = value
      await expect(withdraw("ana")).rejects.toMatchObject({
        code: "failed-precondition",
        message: "Cosigns cannot be withdrawn here"
      })
    }
    expectNothingDone(before)
  })

  it("refuses a caller who is not signed in, or names no cosign", async () => {
    await expect(withdraw(undefined)).rejects.toMatchObject({
      code: "unauthenticated"
    })
    await expect(withdraw("ana", {})).rejects.toMatchObject({
      code: "invalid-argument"
    })
    await expect(
      withdraw("ana", { publicationId: "../rosa/t-rosa" })
    ).rejects.toMatchObject({ code: "invalid-argument" })
  })
})

describe("deleting a cosign any other way", () => {
  it("still leaves its draft, as an admin's deletion always has", async () => {
    expect(await performDeleteTestimony("ana", "t-ana")).toEqual({
      deleted: true
    })
    const draft = mockStore.get("users/ana/draftTestimony/d-ana")!
    expect(draft).toMatchObject(cosigns)
    expect(draft.publishedVersion).toBeUndefined()
  })
})

describe("withdrawalRefusal", () => {
  it("allows only a cosign of bill testimony, where the switch is on", () => {
    expect(withdrawalRefusal(cosigns, true)).toBeUndefined()
    expect(withdrawalRefusal(cosigns, false)).toBe(
      "Cosigns cannot be withdrawn here"
    )
    expect(withdrawalRefusal({}, true)).toBe("Only a cosign can be withdrawn")
    for (const target of [{ conferenceId: "c-1" }, { ballotQuestionId: "b-1" }])
      expect(withdrawalRefusal({ ...cosigns, ...target }, true)).toBe(
        "Only a cosign of testimony on a bill can be withdrawn"
      )
  })
})
