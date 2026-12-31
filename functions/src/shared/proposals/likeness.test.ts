import {
  closeTexts,
  likeness,
  numbered,
  sharedInOrder,
  wordsOfText
} from "./likeness"

/** The longest common subsequence, worked out the plain way. */
const plainly = (a: Int32Array, b: Int32Array) => {
  let row = new Array(b.length + 1).fill(0)
  for (const word of a) {
    const next = [0]
    for (let j = 0; j < b.length; j++)
      next.push(word === b[j] ? row[j] + 1 : Math.max(next[j], row[j + 1]))
    row = next
  }
  return row[b.length]
}

/** The same "random" numbers every time. */
const random = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}

it("counts what two texts share in order, exactly", () => {
  const next = random(7)
  const text = () =>
    Int32Array.from({ length: Math.floor(next() * 140) }, () =>
      Math.floor(next() * 12)
    )
  for (let i = 0; i < 200; i++) {
    const [a, b] = [text(), text()]
    expect(sharedInOrder(a, b)).toBe(plainly(a, b))
  }
})

it("passes over the edition a law is quoted from, capitals and punctuation", () => {
  expect(
    wordsOfText(
      "Section 30 of chapter 23B of the General Laws, as so appearing in the 2024 Official Edition, is hereby repealed."
    ).join(" ")
  ).toBe("section 30 of chapter 23b of the general laws is hereby repealed")
  expect(
    wordsOfText("chapter 5 as appearing in the 2022 Official Edition is")
  ).toEqual(["chapter", "5", "is"])
})

it("scores twice what is shared over all the words of both", () => {
  const ids = new Map<string, number>()
  const words = (text: string) => numbered(wordsOfText(text), ids)
  expect(likeness(words("a b c d"), words("a b x d"))).toBe(0.75)
  expect(likeness(words(""), words(""))).toBe(0)
})

it("finds every pair from the score asked for, and no other", () => {
  const text = (changed: number) =>
    Array.from({ length: 100 }, (_, i) =>
      i < changed ? `new${i}` : `word${i}`
    ).join(" ")
  const pairs = closeTexts([
    { id: "H1", text: text(0) },
    { id: "H2", text: text(5) },
    { id: "H3", text: text(6) },
    { id: "H4", text: "" }
  ])
  expect(pairs.map(([a, b]) => [a, b].sort().join(" ")).sort()).toEqual([
    "H1 H2",
    "H2 H3"
  ])
})
