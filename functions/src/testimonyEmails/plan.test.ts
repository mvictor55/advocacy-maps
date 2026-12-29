import { PACING } from "./pacing"
import { PlanInput, planTestimonyEmails } from "./plan"
import { renderCosignTotalLetter } from "./letter"

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const NOW = Date.parse("2031-05-12T16:00:00Z")
const CLEAR =
  "Written testimony can be submitted via email at panel@example.gov."

const hearing = (over: Partial<PlanInput["hearings"][number]> = {}) => ({
  id: "hearing-1",
  startsAt: NOW + 5 * DAY,
  status: "Confirmed",
  committee: "Joint Committee on Tests",
  committeeCode: "J99",
  notice: CLEAR,
  ...over
})

const input = (over: Partial<PlanInput> = {}): PlanInput => ({
  now: NOW,
  authorUid: "ada",
  author: "Ada Lovelace",
  email: "ada@example.com",
  bill: {
    court: 197,
    id: "H1234",
    title: "An Act on tests",
    committeeCode: "J99"
  },
  position: "endorse",
  content: "First.\n\nSecond.",
  representative: {
    memberCode: "R1",
    name: "Rae Rep",
    district: "1st Test",
    email: "rae@example.gov"
  },
  senator: {
    memberCode: "S1",
    name: "Sy Sen",
    district: "2nd Test",
    email: "sy@example.gov"
  },
  hearings: [hearing()],
  cosignsOn: true,
  ...over
})
const plan = (over: Partial<PlanInput> = {}) => planTestimonyEmails(input(over))
const committee = (over: Partial<PlanInput> = {}) => {
  const p = plan(over).committee
  if (!p.ready) throw Error(p.why)
  return p
}
const legislators = (over: Partial<PlanInput> = {}) => {
  const p = plan(over).legislators
  if (!p.ready) throw Error(p.why)
  return p
}

describe("the email to the author's own legislators", () => {
  it("is one email to both, as from a constituent", () => {
    const { letter, addresses, memberCodes } = legislators()
    expect(addresses).toEqual(["rae@example.gov", "sy@example.gov"])
    expect(memberCodes).toEqual(["R1", "S1"])
    expect(letter).toEqual({
      from: "Ada Lovelace via MAPLE",
      replyTo: "ada@example.com",
      cc: "ada@example.com",
      to: "Rep. Rae Rep, Sen. Sy Sen",
      subject: "Testimony in support of H.1234: An Act on tests",
      salutation: "Dear Representative Rae Rep and Senator Sy Sen,",
      paragraphs: [
        "As your constituent, I am writing to let you know that I support H.1234, “An Act on tests”.",
        "First.",
        "Second."
      ],
      signature: [
        "Ada Lovelace",
        "House district: 1st Test",
        "Senate district: 2nd Test",
        "ada@example.com"
      ],
      footer:
        "Sent by a constituent through MAPLE, where this testimony is posted publicly: https://mapletestimony.org/testimony/ada/197/H1234"
    })
  })

  it("names only the one who can be sent it", () => {
    const { letter, addresses } = legislators({
      senator: { memberCode: "S1", name: "Sy Sen", district: "2nd Test" }
    })
    expect(addresses).toEqual(["rae@example.gov"])
    expect(JSON.stringify(letter)).not.toContain("Sy Sen")
  })

  it("isn't there without saved legislators, their addresses, or a name", () => {
    const none = { representative: undefined, senator: undefined }
    expect(plan(none).legislators).toEqual({
      ready: false,
      why: "noLegislators"
    })
    const [representative] = [
      { memberCode: "R1", name: "Rae Rep", district: "1st" }
    ]
    expect(plan({ ...none, representative }).legislators).toEqual({
      ready: false,
      why: "noLegislatorEmail"
    })
    expect(plan({ author: "" })).toMatchObject({
      legislators: { why: "noName" },
      committee: { why: "noName" }
    })
  })

  it("carries a co-signer's note, and the testimony they signed", () => {
    const cosign = { author: "Rosa Quill", content: "Hers." }
    const { letter } = legislators({ cosign, content: "My note." })
    expect(letter.subject).toBe(
      "Co-signed testimony in support of H.1234: An Act on tests"
    )
    expect(letter.paragraphs[1]).toBe("My note.")
    expect(letter.cosigned).toEqual({
      lead: "I co-signed this testimony by Rosa Quill on MAPLE:",
      quote: ["Hers."]
    })
    expect(letter.footer).toContain("this co-sign is posted")
  })

  it("isn't there for a co-sign without a note, which is only counted", () => {
    const cosign = { author: "Rosa Quill", content: "Hers." }
    expect(plan({ cosign, content: "  " })).toMatchObject({
      legislators: { ready: false, why: "noNote" },
      committee: { ready: false, why: "cosign" }
    })
  })
})

describe("the email to the committee", () => {
  it("goes to the notice's address and never says constituent", () => {
    const { letter, addresses, neededBy, notice } = committee()
    expect(addresses).toEqual(["panel@example.gov"])
    expect(letter.to).toBe("panel@example.gov")
    expect(letter.salutation).toBe(
      "Dear Chairs and members of the Joint Committee on Tests,"
    )
    expect(letter.paragraphs[0]).toBe(
      "I am writing in support of H.1234, “An Act on tests”."
    )
    expect(JSON.stringify(letter)).not.toMatch(/constituent|district/i)
    expect(notice.hearingId).toBe("hearing-1")
    expect(neededBy).toBe(NOW + 5 * DAY)
  })

  it("uses each chamber's own address", () => {
    const notice =
      "Written testimony on House bills should be sent to h@example.gov and written testimony on Senate bills should be sent to s@example.gov."
    const hearings = [hearing({ notice })]
    const bill = input().bill
    expect(committee({ hearings }).addresses).toEqual(["h@example.gov"])
    expect(
      committee({ hearings, bill: { ...bill, id: "S5" } }).addresses
    ).toEqual(["s@example.gov"])
  })

  it("writes the subject line the notice sets", () => {
    const at = (line: string) =>
      committee({
        hearings: [
          hearing({ notice: `${CLEAR} Please ${line} the subject line` })
        ]
      })
    expect(at("include “TESTS TESTIMONY” in").letter.subject).toBe(
      "TESTS TESTIMONY – Testimony in support of H.1234: An Act on tests"
    )
  })

  it("isn't there with no hearing, or only a canceled one", () => {
    expect(plan({ hearings: [] }).committee).toEqual({
      ready: false,
      why: "noHearing"
    })
    expect(
      plan({ hearings: [hearing({ status: "Canceled" })] }).committee
    ).toEqual({ ready: false, why: "noHearing" })
  })

  it("isn't there where the notice is unclear, and the notice is shown", () => {
    const { committee, legislators } = plan({
      hearings: [hearing({ notice: "Tests and quizzes" })]
    })
    expect(committee).toMatchObject({
      ready: false,
      why: "noInstructions",
      notice: { hearingId: "hearing-1", text: "Tests and quizzes" }
    })
    expect(legislators.ready).toBe(true)
  })

  it("goes by the next hearing, or else the last", () => {
    const hearings = [
      hearing({ id: "hearing-3", startsAt: NOW + 9 * DAY }),
      hearing({ id: "hearing-2", startsAt: NOW + DAY }),
      hearing({ id: "hearing-0", startsAt: NOW - DAY })
    ]
    expect(committee({ hearings }).notice.hearingId).toBe("hearing-2")
    expect(plan({ hearings: [hearings[2]] }).committee).toMatchObject({
      why: "hearingOver",
      notice: { hearingId: "hearing-0" }
    })
  })

  describe("after the hearing", () => {
    const after = (says: string, over: Partial<PlanInput> = {}) =>
      plan({
        hearings: [
          hearing({ startsAt: NOW - DAY, notice: `${CLEAR} ${says}` })
        ],
        ...over
      }).committee
    it("goes only while the notice says testimony is taken", () => {
      expect(after("")).toMatchObject({ ready: false, why: "hearingOver" })
      expect(
        after("The Committee will accept written testimony until May 20, 2031.")
      ).toMatchObject({ ready: true })
      expect(
        after(
          "The Committee will accept written testimony until May 12, 2031 at 9 AM."
        )
      ).toMatchObject({ ready: false, why: "deadlinePassed" })
    })
    it("goes until the committee has acted, and sends no co-sign total", () => {
      const says = "Written testimony is accepted until the bill is acted upon."
      const p = after(says)
      expect(p).toMatchObject({ ready: true })
      expect(p).not.toHaveProperty("cosignTotalAt")
      const bill = { ...input().bill, committeeCode: "S30" }
      expect(after(says, { bill })).toMatchObject({ why: "hearingOver" })
    })
  })

  it("waits for a notice that isn't taking testimony yet", () => {
    const notice = `The Committee will accept testimony from 9 AM on May 14, 2031 until 5 PM on May 16, 2031.\n${CLEAR}`
    expect(plan({ hearings: [hearing({ notice })] }).committee).toMatchObject({
      why: "notYetOpen"
    })
  })
})

describe("the number of co-signers", () => {
  it("goes before the hearing, or the deadline where that is sooner", () => {
    expect(committee().cosignTotalAt).toBe(
      NOW + 5 * DAY - PACING.cosignTotalBefore
    )
    const notice = `${CLEAR} The deadline to submit written testimony is May 14, 2031 at 12 PM.`
    expect(committee({ hearings: [hearing({ notice })] }).cosignTotalAt).toBe(
      Date.parse("2031-05-14T16:00:00Z") - PACING.cosignTotalBefore
    )
  })

  it("isn't promised where there is no time, or no co-signing", () => {
    const hearings = [hearing({ startsAt: NOW + HOUR })]
    expect(committee({ hearings })).not.toHaveProperty("cosignTotalAt")
    expect(committee({ cosignsOn: false })).not.toHaveProperty("cosignTotalAt")
  })

  it("comes with the testimony as it was approved", () => {
    const approved = committee().letter
    const total = (cosigns: number) =>
      renderCosignTotalLetter(approved, { cosigns, sentOn: "May 12, 2031" })
    expect(total(14).subject).toBe(
      `${approved.subject} (co-signed by 14 people)`
    )
    expect(total(1).paragraphs).toEqual([
      "I sent you this testimony on May 12, 2031. Since I published it, 1 person has co-signed it on MAPLE.",
      ...approved.paragraphs
    ])
  })
})

it("says (updated) only to those who had one before", () => {
  const p = plan({ earlier: { legislators: true } })
  if (!p.legislators.ready || !p.committee.ready) throw Error("not ready")
  expect(p.legislators.letter.subject).toMatch(/An Act on tests \(updated\)$/)
  expect(p.committee.letter.subject).toMatch(/An Act on tests$/)
})
