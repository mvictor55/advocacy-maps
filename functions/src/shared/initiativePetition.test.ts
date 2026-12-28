import {
  approvedByVoters,
  BallotRecord,
  isInitiativePetition,
  petitionCommitteeIn,
  readPetition,
  stateElectionDay
} from "./initiativePetition"

// The wordings of the Legislature's record of the 2024 and 2026 petitions.
const REFERRED =
  "Referred to the Special Joint Committee on Initiative Petitions"
const REPORTED_2026 = "Committee recommends no action taken"
const REPORTED_2024 = "Committee recommended ought NOT to pass"
const ON_FILE = "Placed on file"
const APPROVED =
  "Approved by people at state election, Chapter 282 of the Acts of 2026"

const DONE = [REFERRED, "Senate concurred", REPORTED_2026, ON_FILE]

const ballot = (over: Partial<BallotRecord> = {}): BallotRecord => ({
  id: "25-00",
  electionYear: 2026,
  ballotStatus: "expectedOnBallot",
  ballotQuestionNumber: null,
  ...over
})

const AFTER = "2026-12-28"
const BEFORE = "2026-08-01"

describe("telling an initiative petition", () => {
  it("goes by the committee the bill was sent to", () => {
    expect(isInitiativePetition([REFERRED])).toBe(true)
    expect(petitionCommitteeIn(REFERRED)).toBe(
      "Special Joint Committee on Initiative Petitions"
    )
    expect(
      isInitiativePetition(["Referred to the committee on Housing", ON_FILE])
    ).toBe(false)
    expect(isInitiativePetition([])).toBe(false)
  })

  it("or by the voters' approval, however the session worded it", () => {
    for (const action of [
      APPROVED,
      "Approved by the people at the state election, Chapter 334 of the Acts of 2016"
    ]) {
      expect(approvedByVoters(action)).toBe(true)
      expect(isInitiativePetition([action])).toBe(true)
    }
    expect(approvedByVoters("Approved by the committee")).toBe(false)
  })
})

describe("the day of a state election", () => {
  it("is the Tuesday after the first Monday of November", () => {
    expect(stateElectionDay(2024)).toBe("2024-11-05")
    expect(stateElectionDay(2026)).toBe("2026-11-03")
    // November 1 is a Monday, and then a Tuesday.
    expect(stateElectionDay(2032)).toBe("2032-11-02")
    expect(stateElectionDay(2022)).toBe("2022-11-08")
  })
})

describe("where a petition stands", () => {
  const standing = (
    actions: string[],
    record: BallotRecord | null = null,
    today = AFTER
  ) => readPetition(actions, record, today)?.standing

  it("is nothing for any other bill, placed on file or signed", () => {
    expect(
      readPetition(["Referred to the committee on Housing", ON_FILE], null, "")
    ).toBeNull()
    // A question that asks voters about a law already signed.
    expect(
      readPetition(
        ["Signed by the Governor, Chapter 135 of the Acts of 2024"],
        ballot({ ballotStatus: "accepted", ballotQuestionNumber: 9 }),
        AFTER
      )
    ).toBeNull()
  })

  it("is read as any law where the Legislature enacted it itself", () => {
    expect(
      readPetition(
        [REFERRED, "Signed by the Governor, Chapter 1 of the Acts of 2026"],
        null,
        AFTER
      )
    ).toBeNull()
  })

  it("is approved by the bill's own record, before the question's is updated", () => {
    expect(readPetition([...DONE, APPROVED], ballot(), AFTER)).toEqual({
      standing: "approved",
      question: null,
      year: 2026
    })
    expect(readPetition([...DONE, APPROVED], null, AFTER)).toEqual({
      standing: "approved",
      question: null,
      year: null
    })
  })

  it("is what the question's record says where the bill's says nothing", () => {
    const old = [REFERRED, REPORTED_2024, ON_FILE]
    expect(
      readPetition(
        old,
        ballot({
          electionYear: 2024,
          ballotStatus: "accepted",
          ballotQuestionNumber: 3
        }),
        AFTER
      )
    ).toEqual({ standing: "approved", question: 3, year: 2024 })
    expect(
      readPetition(
        DONE,
        ballot({ ballotStatus: "rejected", ballotQuestionNumber: 7 }),
        AFTER
      )
    ).toEqual({ standing: "rejected", question: 7, year: 2026 })
    expect(
      readPetition(DONE, ballot({ ballotStatus: "failedToAppear" }), AFTER)
    ).toEqual({ standing: "notOnBallot", question: null, year: null })
  })

  it("has no result where neither record gives one", () => {
    expect(standing(DONE)).toBe("noResult")
    // Still "expected" on a ballot after its election.
    expect(readPetition(DONE, ballot(), AFTER)).toEqual({
      standing: "noResult",
      question: null,
      year: null
    })
    expect(standing(DONE, ballot(), "2026-11-04")).toBe("noResult")
  })

  it("goes to the voters while its election is still to come", () => {
    expect(readPetition(DONE, ballot(), BEFORE)).toEqual({
      standing: "toVoters",
      question: null,
      year: 2026
    })
    expect(standing(DONE, ballot(), "2026-11-03")).toBe("toVoters")
  })

  it("is before the Legislature until it is placed on file", () => {
    expect(standing([REFERRED], null, "2026-03-01")).toBe("before")
    expect(standing([REFERRED], ballot(), "2026-03-01")).toBe("before")
    // The committee's report does not decide it: the Legislature may.
    expect(standing([REFERRED, REPORTED_2026], ballot(), "2026-05-01")).toBe(
      "before"
    )
  })
})
