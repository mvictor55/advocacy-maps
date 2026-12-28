import { loadLegislatorClaim } from "./claim"

const where = jest.fn((field: string, op: string, value: unknown) => ({
  field,
  op,
  value
}))
const getDocs = jest.fn()

jest.mock("components/firebase", () => ({ firestore: {} }))
jest.mock("firebase/firestore", () => ({
  collection: (_db: unknown, name: string) => ({ name }),
  getDocs: (q: unknown) => getDocs(q),
  limit: (n: number) => ({ limit: n }),
  query: (collection: unknown, ...constraints: unknown[]) => ({
    collection,
    constraints
  }),
  where: (field: string, op: string, value: unknown) => where(field, op, value)
}))

const found = (...profiles: Record<string, unknown>[]) => ({
  docs: profiles.map((data, i) => ({ id: `uid-${i}`, data: () => data }))
})

describe("loadLegislatorClaim", () => {
  beforeEach(() => {
    where.mockClear()
    getDocs.mockReset()
  })

  it("asks only for public accounts with the legislator role", async () => {
    getDocs.mockResolvedValue(found())

    await loadLegislatorClaim("E_X1")

    expect(where.mock.calls).toEqual(
      expect.arrayContaining([
        ["memberId", "==", "E_X1"],
        ["role", "==", "legislator"],
        ["public", "==", true]
      ])
    )
  })

  it("gives the account that has the legislator role for the page", async () => {
    getDocs.mockResolvedValue(
      found({ memberId: "E_X1", role: "legislator", public: true })
    )

    expect(await loadLegislatorClaim("E_X1")).toEqual({
      uid: "uid-0",
      profile: { memberId: "E_X1", role: "legislator", public: true }
    })
  })

  it("says the page is unclaimed when no account has it", async () => {
    getDocs.mockResolvedValue(found())

    expect(await loadLegislatorClaim("E_X1")).toBeNull()
  })

  // An account that names the legislator but hasn't been approved (still
  // waiting, turned down, or an ordinary account) must never claim the page,
  // even if a query were to return it.
  it.each(["pendingLegislator", "user", "organization", "admin", undefined])(
    "does not count an account whose role is %s",
    async role => {
      getDocs.mockResolvedValue(found({ memberId: "E_X1", role, public: true }))

      expect(await loadLegislatorClaim("E_X1")).toBeNull()
    }
  )

  it("does not count a legislator account for another page", async () => {
    getDocs.mockResolvedValue(
      found({ memberId: "SAM0", role: "legislator", public: true })
    )

    expect(await loadLegislatorClaim("E_X1")).toBeNull()
  })
})
