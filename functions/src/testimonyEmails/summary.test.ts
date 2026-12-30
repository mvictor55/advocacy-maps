import {
  buildHearingSummary,
  hearingSummarySubject,
  NAMED,
  renderHearingSummary,
  renderHearingSummaryText,
  SummaryBill,
  SummaryTestimony
} from "./summary"
import { planSummary } from "./summaryPlan"

const at = (iso: string) => Date.parse(iso)
const HEARING = at("2031-05-15T14:00:00Z") // Thursday, 10 a.m.
const CLEAR =
  "Written testimony can be submitted via email at panel@example.gov."

describe("whether, when and where the summary goes", () => {
  const plan = (notice: string, bills = ["H1234", "S56"]) =>
    planSummary(notice, HEARING, bills)

  it("goes to the notice's address at 9 a.m. the business day before", () => {
    expect(plan(CLEAR)).toEqual({
      ready: true,
      to: ["panel@example.gov"],
      at: at("2031-05-14T13:00:00Z"),
      neededBy: HEARING
    })
  })

  it("goes before the deadline where that is first", () => {
    const deadline = `${CLEAR} The deadline to submit written testimony is May 13, 2031 at 12 PM.`
    expect(plan(deadline)).toMatchObject({
      at: at("2031-05-12T13:00:00Z"),
      neededBy: at("2031-05-13T16:00:00Z")
    })
  })

  it("doesn't go where the notice isn't clear, or isn't taking any yet", () => {
    expect(plan("Tests and quizzes")).toEqual({
      ready: false,
      why: "noInstructions"
    })
    expect(
      plan(
        `The Committee will accept testimony from 9 AM on May 15, 2031 until 5 PM on May 16, 2031.\n${CLEAR}`
      )
    ).toEqual({ ready: false, why: "notYetOpen" })
  })
})

const person = (
  n: number,
  over: Partial<SummaryTestimony> = {}
): SummaryTestimony => ({
  uid: `u${n}`,
  author: `Person ${n}`,
  position: "endorse",
  cosigns: 0,
  ...over
})
const bills: SummaryBill[] = [
  {
    court: 197,
    id: "H1234",
    title: "An Act on tests",
    testimony: [
      person(1, { cosigns: 12 }),
      person(2, { position: "oppose", cosigns: 1 }),
      person(3)
    ]
  },
  {
    court: 197,
    id: "S56",
    title: "An Act on quizzes & more",
    testimony: [person(4, { position: "neutral", author: "" })]
  }
]
const build = (over: SummaryBill[] = bills) =>
  buildHearingSummary({
    committee: "Joint Committee on Tests",
    hearingAt: HEARING,
    noticeUrl: "https://example.gov/notice",
    bills: over,
    now: at("2031-05-14T13:00:00Z")
  })

describe("the summary email", () => {
  it("has each bill's testimony by position, with co-signs and links", () => {
    const text = renderHearingSummaryText(build())
    expect(text).toContain("In all: 4 testimonies, 13 co-signs")
    expect(text).toContain(
      [
        "H.1234: An Act on tests",
        "3 testimonies, 13 co-signs",
        "https://mapletestimony.org/bills/197/H1234",
        "",
        "In support: 2 testimonies, 12 co-signs",
        "- Person 1 (12 co-signs): https://mapletestimony.org/testimony/u1/197/H1234",
        "- Person 3: https://mapletestimony.org/testimony/u3/197/H1234",
        "",
        "Opposed: 1 testimony, 1 co-sign",
        "- Person 2 (1 co-sign): https://mapletestimony.org/testimony/u2/197/H1234"
      ].join("\n")
    )
    expect(text).toContain("Neutral: 1 testimony\n- Anonymous:")
    expect(text).not.toMatch(/constituent|official/i)
  })

  it("says the same as a page", () => {
    const html = renderHearingSummary(build())
    expect(html).toContain("Joint Committee on Tests")
    expect(html).toContain("Thursday, May 15, 2031")
    expect(html).toContain("An Act on quizzes &amp; more")
    expect(html).toMatch(
      /testimony\/u1\/197\/H1234"[^>]*>Person 1<\/a> \(12 co-signs\)/
    )
    expect(html).not.toContain("more on the bill")
  })

  it("names the first of many and links to the rest", () => {
    const many = Array.from({ length: NAMED + 7 }, (_, i) => person(i))
    const [bill] = build([{ ...bills[0], testimony: many }]).bills
    expect(bill.count).toBe(`${NAMED + 7} testimonies`)
    expect(bill.positions[0].testimony).toHaveLength(NAMED)
    expect(bill.positions[0].more).toBe("And 7 more on the bill’s page")
    expect(
      renderHearingSummary(build([{ ...bills[0], testimony: many }]))
    ).toMatch(/bills\/197\/H1234"[^>]*>And 7 more/)
  })

  it("has every bill's number and positions in its subject", () => {
    expect(hearingSummarySubject(bills)).toBe(
      "Testimony on MAPLE: H.1234 (2 support, 1 oppose), S.56 (1 neutral)"
    )
    expect(
      hearingSummarySubject(bills, { text: "TESTIMONY", whole: false })
    ).toMatch(/^TESTIMONY – Testimony on MAPLE: H.1234/)
    expect(
      hearingSummarySubject(bills, { text: "Written testimony", whole: true })
    ).toBe("Written testimony")
    expect(hearingSummarySubject(Array(12).fill(bills[1]))).toMatch(
      /^Testimony on MAPLE: (S\.56 \(1 neutral\)(, )?){10} and 2 more bills$/
    )
  })
})
