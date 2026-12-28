import { loadDoc } from "../db/common"
import { loadHearingPage } from "./loadHearing"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../firebase", () => ({ app: { options: {} }, firestore: {} }))
jest.mock("../db/common", () => ({ loadDoc: jest.fn() }))
jest.mock("../db/bills", () => ({ getBill: jest.fn() }))
jest.mock("./catalog", () => ({
  ...jest.requireActual("./catalog"),
  listIssueMenu: jest.fn(async () => [])
}))

const hearing = (GeneralCourtNumber: number | null) => ({
  startsAt: { toMillis: () => 1000 },
  content: {
    Name: "Joint Committee on Housing",
    HearingHost: { CommitteeCode: "J28", GeneralCourtNumber },
    HearingAgendas: []
  }
})

describe("loadHearingPage", () => {
  const load = (court: number, of: number | null) => {
    ;(loadDoc as jest.Mock).mockResolvedValue(hearing(of))
    return loadHearingPage(court, "housing", 5474)
  }

  it("has a hearing's page under its own session and no other", async () => {
    expect((await load(194, 194))?.hearing.eventId).toBe(5474)
    expect(await load(195, 194)).toBeNull()
  })

  it("takes a hearing with no session on record at its word", async () => {
    expect(await load(194, null)).not.toBeNull()
  })
})
