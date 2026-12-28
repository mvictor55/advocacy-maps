import { targetCountsUpdate, targetOf } from "./target"

const ids = { court: 194, billId: "S2581" }

describe("targetOf", () => {
  it("targets the bill when no other target is named", () => {
    const target = targetOf({ ...ids, ballotQuestionId: null })
    expect(target.kind).toBe("bill")
    expect(target.ref.path).toBe("generalCourts/194/bills/S2581")
  })

  it("targets a ballot question", () => {
    const target = targetOf({ ...ids, ballotQuestionId: "bq-1" })
    expect(target.kind).toBe("ballotQuestion")
    expect(target.ref.path).toBe("ballotQuestions/bq-1")
  })

  it("targets a conference", () => {
    const target = targetOf({ ...ids, conferenceId: "data-privacy" })
    expect(target.kind).toBe("conference")
    expect(target.ref.path).toBe("generalCourts/194/conferences/data-privacy")
  })

  it("throws on a testimony naming two targets", () => {
    expect(() =>
      targetOf({ ...ids, ballotQuestionId: "bq-1", conferenceId: "x" })
    ).toThrow("Testimony targets a ballot question or a conference, not both")
  })
})

describe("targetCountsUpdate", () => {
  const bill = targetOf({ ...ids, ballotQuestionId: null })
  const conference = targetOf({ ...ids, conferenceId: "data-privacy" })
  const counted = { testimonyCount: 3, endorseCount: 2, opposeCount: 1 }

  it("counts a bill's cosign apart from its testimony, which it leaves alone", () => {
    expect(
      targetCountsUpdate(bill, counted, undefined, {
        position: "endorse",
        cosignOfId: "t-1"
      })
    ).toEqual({
      cosignCount: 1,
      cosignEndorseCount: 1,
      cosignNeutralCount: 0,
      cosignOpposeCount: 0
    })
  })

  it("adds no count of cosigns to a bill that takes testimony alone", () => {
    expect(
      targetCountsUpdate(bill, counted, undefined, { position: "endorse" })
    ).toEqual({
      testimonyCount: 4,
      endorseCount: 3,
      neutralCount: 0,
      opposeCount: 1
    })
  })

  it("takes a removed cosign off the count of cosigns", () => {
    expect(
      targetCountsUpdate(
        bill,
        { ...counted, cosignCount: 2, cosignOpposeCount: 2 },
        { position: "oppose", cosignOfId: "t-1" }
      )
    ).toMatchObject({ cosignCount: 1, cosignOpposeCount: 1 })
  })

  it("counts a conference's cosign with its testimony, as before", () => {
    expect(
      targetCountsUpdate(conference, { testimonyCount: 3 }, undefined, {
        position: "passNothing",
        cosignOfId: "t-1"
      })
    ).toMatchObject({ testimonyCount: 4, passNothingCount: 1 })
  })
})
