import { readFileSync } from "fs"
import { join } from "path"
import { omnibusOf } from "./index"
import {
  closest,
  howMuch,
  otherValues,
  pieceKey,
  piecesOf,
  readPieces
} from "./pieces"

/**
 * Real texts of the 194th session, cut to the sections that matter: the cases
 * that the comparison has to get right (docs/omnibus.md).
 */
const text: Record<string, string> = JSON.parse(
  readFileSync(join(__dirname, "cases.json"), "utf8")
)
const { carried: CARRIED } = omnibusOf(194)

const count = (small: string, big: string) => {
  const { found, of } = howMuch(small, big)
  return [found.length, of]
}

it("finds all of H.341 in both budget bills", () => {
  expect(count(text.H341, text.H4615)).toEqual([17, 17])
  expect(count(text.H341, text.H4761)).toEqual([17, 17])
})

it("finds H.432 in the budget, and that it runs to another year", () => {
  const { found } = howMuch(text.H432, text.H4615)
  const [first] = found
  expect(pieceKey(first.other)).toBe("36")
  expect(otherValues(first.piece, first.other)).toEqual([
    { mine: "December 15, 2030", theirs: "December 15, 2027" }
  ])
})

it("doesn't match two repeals of different laws", () => {
  expect(piecesOf(text.S3228).map(pieceKey)).toContain("13")
  expect(count(text.H940, text.S3228)).toEqual([0, 1])
})

it("counts by the sections of a law that one section writes", () => {
  const law = piecesOf(text.H4746).filter(({ inner }) => inner)
  expect(law).toHaveLength(16)
  const budget = [
    text.H4761,
    "SECTION 900. The General Laws are hereby amended by inserting after chapter 93L the following chapter:-",
    ...law.slice(-10).map(({ text }) => text)
  ].join("\n")
  expect(count(text.H4746, budget)).toEqual([10, 16])
})

it("doesn't match H.482 with S.3228's other Gateway municipality", () => {
  // 70% of the words it strikes and adds. S.3228 leaves out what H.482 was filed to add.
  expect(count(text.H482, text.S3228)).toEqual([0, 2])
  const ids = new Map<string, number>()
  const [near] = closest(
    readPieces(text.H482, ids),
    readPieces(text.S3228, ids)
  )
  expect([near.piece, near.other].map(pieceKey)).toEqual(["1", "14"])
  expect(near.score).toBeGreaterThan(0.69)
  expect(near.score).toBeLessThan(0.8)
  expect(CARRIED.some(({ bill }) => bill === "H482")).toBe(false)
})

it("doesn't match a repeal of section 54A with a change to it", () => {
  expect(count(text.S2835, text.S3228)[0]).toBe(0)
  expect(
    CARRIED.find(
      ({ bill, version }) => bill === "S2835" && version === "S3228"
    )?.sections.map(([, theirs]) => theirs)
  ).not.toEqual(expect.arrayContaining(["61"]))
})

it("counts nothing of the usual wording for borrowing", () => {
  // Two bills say it in nearly the same words, for unrelated things.
  expect(piecesOf(text.H4130)).toEqual([])
  expect(piecesOf(text.S3228).some(({ section }) => section === "328")).toBe(
    false
  )
})
