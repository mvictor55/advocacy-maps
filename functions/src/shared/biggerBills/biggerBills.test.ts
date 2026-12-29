import { generalCourts } from "../constants"
import { ISSUES } from "../issues"
import {
  BIGGER_BILLS,
  BiggerBill,
  endingOf,
  InFinal,
  isConfirmed,
  MatchPlace,
  matchesToShow,
  resultOf
} from "."

const placesOf = (bill: BiggerBill) => bill.matches.flatMap(m => m.places)

describe("the matches on file", () => {
  it.each(BIGGER_BILLS.map(bill => [bill.name, bill] as const))(
    "%s: is whole",
    (_, bill) => {
      const { court, matches, lookedAt, versions, issues } = bill
      expect(generalCourts[court]).toBeDefined()
      const versionOf = (id: string) => versions.find(v => v.bill === id)
      for (const match of matches) {
        expect(match.places.length).toBeGreaterThan(0)
        expect(match.asBill).toBeTruthy()
        // It is told of as a bill that was compared, and another that carries
        // it is another.
        expect(match.places.map(p => p.bill)).toContain(match.summarizes)
        if (match.now) {
          expect(match.now.differs).toBeTruthy()
          expect(match.now.bill).not.toBe(match.summarizes)
        }
        for (const place of match.places) {
          const version = versionOf(place.version)!
          expect(match.inBigger[version.branch]).toBeTruthy()
          if (place.added) {
            expect(place.kind).toBe("similar")
            expect(place.note).toBeTruthy()
          } else
            expect(place.passage.split(/\s+/).length).toBeGreaterThanOrEqual(9)
          // Compared with the final text wherever there is one.
          expect(place.final?.bill ?? null).toBe(bill.final)
        }
        // A summary only of a version it is in.
        for (const { branch, bill } of versions)
          if (match.inBigger[branch])
            expect(match.places.some(p => p.version === bill)).toBe(true)
      }
      for (const pair of lookedAt) expect(versionOf(pair.version)).toBeDefined()
      for (const [issue, read] of Object.entries(issues)) {
        expect(ISSUES.some(({ key }) => key === issue)).toBe(true)
        expect(read!.changes.length).toBeGreaterThan(0)
      }
    }
  )

  it("gives each match and each pair looked at a number of its own", () => {
    const numbers = BIGGER_BILLS.flatMap(({ matches, lookedAt }) =>
      [...matches, ...lookedAt].map(({ number }) => number)
    )
    expect(new Set(numbers).size).toBe(numbers.length)
  })

  // A person's answer has a name and a day.
  it("has none confirmed that no person has checked", () => {
    for (const { checked } of BIGGER_BILLS.flatMap(placesOf))
      if (checked) {
        expect(checked.by.trim()).toBeTruthy()
        expect(checked.by).not.toMatch(/\b(?:ai|claude|maple|bot)\b/i)
        expect(checked.on).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }
  })

  it("never calls a proposal an idea, or says where wording came from", () => {
    expect(JSON.stringify(BIGGER_BILLS.map(b => [b.issues, b.lookedAt, b.matches.map(m => [m.asBill, m.now, m.inBigger, m.places.map(p => p.note)])]))) // prettier-ignore
      .not.toMatch(/\bideas?\b|\b(?:came|taken|copied) from\b/i)
  })
})

const place = (more: Partial<MatchPlace>): MatchPlace => ({
  kind: "shares",
  bill: "H1",
  section: "1",
  version: "H100",
  bigSection: "7",
  law: null,
  passage: "the words they share",
  final: null,
  checked: null,
  ...more
})
const yes = { holds: true, by: "A. Reader", on: "2026-12-30" }
const no = { ...yes, holds: false }

describe("which matches readers see", () => {
  const bill = {
    versions: [
      { branch: "House" as const, bill: "H100" },
      { branch: "Senate" as const, bill: "S200" }
    ],
    matches: [
      {
        number: 1,
        proposal: "H1",
        summarizes: "H1",
        asBill: "Would do it.",
        inBigger: { House: "The same.", Senate: "Less." },
        places: [
          place({ checked: yes }),
          place({ version: "S200", checked: null })
        ]
      },
      {
        number: 2,
        proposal: "H2",
        summarizes: "H2",
        asBill: "Would do that.",
        inBigger: { House: "The same." },
        places: [place({ checked: no })]
      }
    ]
  }

  it("is only the confirmed ones, with nothing said of the rest", () => {
    const [match, ...others] = matchesToShow(bill, false)
    expect(others).toEqual([])
    expect(match.places).toHaveLength(1)
    expect(match.inBigger).toEqual({ House: "The same." })
    expect(isConfirmed(match)).toBe(true)
  })

  it("adds the unchecked in development, and never one found wrong", () => {
    const found = matchesToShow(bill, true)
    expect(found.map(({ number }) => number)).toEqual([1])
    expect(found[0].places).toHaveLength(2)
    expect(isConfirmed(found[0])).toBe(false)
  })
})

describe("how a bigger bill ended", () => {
  const of = (...actions: string[]): [string, { actions: string[] }][] => [
    ["H4761", { actions }]
  ]

  it("is not decided before it is signed or its session ends", () => {
    const record = of("Reported by a committee of conference", "Enacted")
    expect(endingOf(record, false)).toEqual({ how: "undecided" })
    expect(endingOf(record, true)).toEqual({ how: "died" })
  })

  it("waits for the Governor, where it was sent up before the session ended", () => {
    const sent = of("Enacted and laid before the Governor")
    expect(endingOf(sent, true, false)).toEqual({ how: "undecided" })
    expect(endingOf(sent, true, true)).toEqual({ how: "died" })
    expect(endingOf(of("Enacted"), true, false)).toEqual({ how: "died" })
    const vetoed = of(
      "Laid before the Governor",
      "Governor returned to the House with veto"
    )
    expect(endingOf(vetoed, true, false)).toEqual({ how: "died" })
  })

  it("is a law, or a law with parts vetoed", () => {
    expect(
      endingOf(of("Signed by the Governor, Chapter 73 of the Acts of 2025"), true) // prettier-ignore
    ).toEqual({
      how: "law",
      bill: "H4761",
      act: "Chapter 73 of the Acts of 2025",
      date: null
    })
    expect(
      endingOf(
        of(
          "Signed (in part) by the Governor, Chapter 9 of the Acts of 2025",
          "Item 1595-6368 passed over veto - 130 YEAS to 25 NAYS"
        ),
        false
      )
    ).toMatchObject({ how: "inPart", act: "Chapter 9 of the Acts of 2025" })
  })
})

describe("what became of a proposal in the final text", () => {
  const ended = (result: InFinal["result"], more: Partial<MatchPlace> = {}) =>
    place({
      ...more,
      final: {
        bill: "H9",
        section: result === "leftOut" ? null : "3",
        result
      }
    })

  it("is not guessed before there is one", () => {
    expect(resultOf([ended("same"), place({ section: "2" })])).toBeNull()
  })

  it("is the version that was kept, where each had one", () => {
    expect(
      resultOf([ended("same"), ended("leftOut", { version: "S200" })])
    ).toBe("same")
    expect(resultOf([ended("leftOut")])).toBe("leftOut")
  })

  it("is changed where only some of it is there", () => {
    expect(resultOf([ended("same"), ended("leftOut", { section: "2" })])).toBe(
      "changed"
    )
  })
})
