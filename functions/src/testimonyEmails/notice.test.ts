import { DateTime } from "luxon"
import { noticeText, readHearingNotice } from "./notice"

const at = (iso: string) =>
  DateTime.fromISO(iso, { zone: "America/New_York" }).toMillis()
const HEARING = at("2025-10-21T13:00")

const read = (notice: string, billId = "H1234") =>
  readHearingNotice(notice, { billId, bill: "H.1234", hearingAt: HEARING })
const clear = (notice: string, billId?: string) => {
  const r = read(notice, billId)
  if (!r.clear) throw Error(`not clear: ${r.why}`)
  return r
}

// Each is worded as a notice of the 194th's was, with made-up addresses.
describe("a hearing notice", () => {
  it("gives the address it says testimony goes to", () => {
    expect(
      clear(
        "Written testimony can be submitted via email at committee@example.gov or physically mailed to the House Chair:\nCHAIR A. PERSON"
      )
    ).toEqual({
      clear: true,
      to: ["committee@example.gov"],
      untilActedOn: false
    })
  })

  it("has no instructions where MAPLE's copy is only the topic", () => {
    expect(read("Condominiums and Homeowner Associations")).toEqual({
      clear: false,
      why: "noInstructions"
    })
    expect(read("")).toMatchObject({ why: "noInstructions" })
  })

  it("never takes an address for questions or signing up as one for testimony", () => {
    for (const s of [
      "In-person oral testimony and remote testimony sign-up via email to Sam at sam@example.gov.",
      "Those wishing to register to testify may do so by emailing sam@example.gov.",
      "Questions regarding the submission of written testimony may be directed to Sam, sam@example.gov.",
      "If you prefer your testimony to be sent in confidence, please send it to sam@example.gov."
    ])
      expect(read(s).clear).toBe(false)
  })

  it("takes testimony by email but doesn't say where", () => {
    expect(
      read(
        "Written testimony may be submitted via email or mail to the Committee."
      )
    ).toEqual({ clear: false, why: "noAddress" })
  })

  describe("with an address for each chamber", () => {
    const inline =
      "Written testimony on House bills should be sent to Ana (ana@example.gov) and written testimony on Senate bills should be sent to Ben (ben@example.gov)."
    const after =
      "Written testimony may be submitted electronically to ben@example.gov for Senate Bills or ana@example.gov for House Bills."
    const headed =
      "WRITTEN TESTIMONY SUBMISSION\nSubmitting Testimony for Senate Bills:\nEmail: ben@example.gov\nMailing Address:\nBoston\nSubmitting Testimony for House Bills:\nEmail: ana@example.gov"
    it.each([inline, after, headed])("uses the bill's own: %s", notice => {
      expect(clear(notice, "H1234").to).toEqual(["ana@example.gov"])
      expect(clear(notice, "S99").to).toEqual(["ben@example.gov"])
    })

    it("uses neither for a bill of the chamber it leaves out", () => {
      const s =
        "To submit written testimony regarding Senate bills, email ben@example.gov."
      expect(read(s, "S1").clear).toBe(true)
      expect(read(s, "H1")).toEqual({ clear: false, why: "otherChamberOnly" })
    })

    it("sends to one address where both chambers' bills share it", () => {
      expect(
        clear(
          "Written testimony for House and Senate bills can be emailed to both@example.gov."
        ).to
      ).toEqual(["both@example.gov"])
    })
  })

  it("sends to both of two people, and to the first where either will do", () => {
    const both =
      "Written testimony can be submitted via email to Ana at ana@example.gov and Ben at ben@example.gov."
    expect(clear(both).to).toEqual(["ana@example.gov", "ben@example.gov"])
    expect(clear(both.replace(" and ", " or ")).to).toEqual(["ana@example.gov"])
  })

  it("is unclear where two sentences name different addresses", () => {
    expect(
      read(
        "Written testimony can be emailed to ana@example.gov. Please submit written testimony to ben@example.gov."
      )
    ).toEqual({ clear: false, why: "differentAddresses" })
  })

  it("is unclear where an address is broken", () => {
    expect(
      read(
        "Submitting written testimony for Senate Bills | Email: ben@example .gov",
        "S1"
      )
    ).toEqual({ clear: false, why: "brokenAddress" })
  })

  describe("asking for what MAPLE can't give", () => {
    const base =
      "Written testimony may be submitted via email to a@example.gov. "
    it.each([
      [
        "Please include the bill number in the subject line of the email, as well as your name, address, phone number, and organization, if any, on the submitted testimony.",
        "asksForDetails"
      ],
      [
        "The Chairs request that those submitting written testimony provide the Committee with the following:\n1. Your full name\n2. Phone number",
        "asksForDetails"
      ],
      [
        "When submitting written testimony, please send it as an attachment and use the following document title format:",
        "asksForAttachment"
      ],
      [
        "Please use the subject line “Testimony (Bill #) SUPPORT/OPPOSE”.",
        "asksForSubject"
      ],
      [
        "The deadline to submit written testimony is Monday, October 14, 2025.",
        "deadlineUnclear"
      ]
    ])("%s", (ask, why) => {
      expect(read(base + ask)).toEqual({ clear: false, why })
    })

    it("does not mind what it asks of people who speak", () => {
      expect(
        clear(
          `${base}\nFor in-person and remote testimony please include:\n1. Name;\n2. Telephone number;`
        ).to
      ).toEqual(["a@example.gov"])
    })
  })

  describe("setting a subject line", () => {
    const subject = (ask: string) =>
      clear(`Written testimony can be emailed to a@example.gov. ${ask}`).subject
    it("adds nothing for the bill number, the position or the word testimony", () => {
      expect(
        subject(
          "Please include the bill number and “TESTIMONY” in the subject line."
        )
      ).toBeUndefined()
      expect(
        subject(
          "We ask that you indicate your position (support or oppose) along with the bill number(s) in the subject line."
        )
      ).toBeUndefined()
    })
    it("puts the committee's words first, with the bill's number filled in", () => {
      expect(
        subject(
          'Please include "Public Health Committee Testimony, [Relevant Bill Number]" in the subject line of the email.'
        )
      ).toEqual({
        text: "Public Health Committee Testimony, H.1234",
        whole: false
      })
    })
    it("uses the whole of one it is told to use", () => {
      expect(
        subject("Please use the subject line “Written Testimony – 10/21/25”.")
      ).toEqual({ text: "Written Testimony – 10/21/25", whole: true })
    })
  })

  describe("with a deadline", () => {
    const base = "Written testimony can be emailed to a@example.gov. "
    it.each([
      [
        "The deadline to submit written testimony is Friday, October 24, 2025 at 5:00 PM.",
        "2025-10-24T17:00",
        true
      ],
      [
        "Please submit by Monday October 27, 2025 at 9:30am:",
        "2025-10-27T09:30",
        true
      ],
      [
        "The Committee will accept written testimony until November 5, 2025.",
        "2025-11-05T17:00",
        false
      ],
      [
        "Written testimony will be accepted until Tuesday, October 28th at noon.",
        "2025-10-28T12:00",
        true
      ],
      [
        "Written testimony should be submitted not later than two (2) weeks following the hearing date.",
        "2025-11-04T17:00",
        false
      ],
      [
        "The deadline to submit written testimony is 53 days from the date of the hearing.",
        "2025-12-13T17:00",
        false
      ]
    ])("%s", (says, iso, timed) => {
      expect(clear(base + says).deadline).toEqual({ at: at(iso), timed })
    })

    it("leaves the deadlines to sign up and to speak alone", () => {
      expect(
        clear(
          `${base}The deadline to register to testify is Monday, October 20, 2025 at 5:00 PM.`
        ).deadline
      ).toBeUndefined()
    })

    it("reads when a written-only hearing opens and closes", () => {
      const r = clear(
        "The Committee will accept testimony from 10:00 AM on Wednesday, November 26 until 5:00 PM Friday, December 5, 2025.\nTestimony should be addressed to House Chair Rep. A. Person and Senate Chair Sen. B. Person, and may be submitted via email to a@example.gov or by sending correspondence to:"
      )
      expect(r.opens).toEqual({ at: at("2025-11-26T10:00"), timed: true })
      expect(r.deadline).toEqual({ at: at("2025-12-05T17:00"), timed: true })
    })

    it("knows when testimony is taken until the committee acts", () => {
      expect(
        clear(
          `${base}Written testimony will continue to be accepted after the hearing until the relevant bill is acted upon.`
        )
      ).toMatchObject({ untilActedOn: true })
    })
  })

  it("is read as text, with a sentence broken over lines put together", () => {
    expect(
      noticeText(
        "<p>Written&nbsp;testimony</p><p>to <a href='#'>a@example.gov</a></p>"
      )
    ).toBe("Written testimony\nto a@example.gov")
    expect(
      clear(
        "Written\ntestimony may be submitted by mail at 24 Beacon Street, Room 235,\nBoston, MA 02133 or via email at\na@example.gov."
      ).to
    ).toEqual(["a@example.gov"])
  })
})
