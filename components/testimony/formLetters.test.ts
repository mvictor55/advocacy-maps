import {
  countSenders,
  FORM_LETTER_MIN_LENGTH,
  groupFormLetters,
  letterOf
} from "./formLetters"

const FORM =
  "Dear committee, please report this bill favorably. Our ponds need lifeguards, and every family that swims in them deserves to come home safe."

let made = 0
const piece = (over: Partial<Parameters<typeof letterOf>[0]> = {}) => {
  const id = `u${++made}`
  return {
    authorUid: id,
    fullName: `Person ${id}`,
    position: "endorse",
    content: FORM,
    ...over
  }
}

const sizes = (items: ReturnType<typeof piece>[]) =>
  groupFormLetters(items).map(g => g.members.length)

describe("groupFormLetters", () => {
  it("shows a letter once, where its first copy was, with everyone who sent it", () => {
    const first = piece()
    const own = piece({ content: "My cousin nearly drowned in that pond." })
    const second = piece()
    const groups = groupFormLetters([first, own, second])
    expect(groups).toEqual([
      { representative: first, members: [first, second] },
      { representative: own, members: [own] }
    ])
  })

  it("ignores capitals, spacing, punctuation and markup", () => {
    expect(
      sizes([
        piece(),
        piece({ content: FORM.toUpperCase().replace(/[.,]/g, " \n") }),
        piece({ content: `<p>${FORM.replace("bill ", "bill</p><p>")}</p>` })
      ])
    ).toEqual([3])
  })

  it("ignores the sender's own name at the end, and no one else's", () => {
    const signed = (fullName: string, signature: string) =>
      piece({ fullName, content: `${FORM}\n\n${signature}` })
    expect(
      sizes([
        signed("Ana Sample", "Ana Sample"),
        signed("Rosa Quill", "ROSA QUILL"),
        signed("Sam Reed", "Someone Else")
      ])
    ).toEqual([2, 1])
  })

  it("keeps apart a copy with a word changed or a line added", () => {
    expect(
      sizes([
        piece(),
        piece({ content: FORM.replace("every", "each") }),
        piece({ content: `${FORM} I swim there with my own children.` })
      ])
    ).toEqual([1, 1, 1])
  })

  it("keeps apart the same words sent for and against", () => {
    expect(sizes([piece(), piece({ position: "oppose" })])).toEqual([1, 1])
  })

  it("leaves short texts alone, however many wrote them", () => {
    const short = "I support this bill and hope it passes."
    expect(
      sizes([piece({ content: short }), piece({ content: short })])
    ).toEqual([1, 1])
    const least = "a".repeat(FORM_LETTER_MIN_LENGTH)
    expect(letterOf(piece({ content: least }))).toBeDefined()
    expect(letterOf(piece({ content: least.slice(1) }))).toBeUndefined()
  })

  it("leaves alone testimony that is only an attachment, and cosigns", () => {
    expect(
      sizes([
        piece({ content: "" }),
        piece({ content: "" }),
        piece({ content: undefined }),
        piece({ cosignOfId: "t1" }),
        piece({ cosignOfId: "t1" })
      ])
    ).toEqual([1, 1, 1, 1, 1])
  })

  it("needs two people, not two copies from one", () => {
    expect(
      sizes([piece({ authorUid: "one" }), piece({ authorUid: "one" })])
    ).toEqual([1, 1])
  })

  it("reads letters in other scripts", () => {
    const chinese = "请通过这项法案让每个家庭都能安全地在池塘里游泳".repeat(6)
    expect(
      sizes([
        piece({ content: `${chinese}。` }),
        piece({ content: chinese }),
        piece({ content: chinese.replace(/通过/g, "反对") })
      ])
    ).toEqual([2, 1])
  })

  it("drops nobody", () => {
    const items = [piece(), piece({ content: "No." }), piece(), piece()]
    expect(groupFormLetters(items).flatMap(g => g.members)).toHaveLength(4)
  })
})

it("counts each sender once, organizations apart from people", () => {
  expect(
    countSenders([
      { authorUid: "a", authorRole: "user" },
      { authorUid: "a", authorRole: "user" },
      { authorUid: "b" },
      { authorUid: "c", authorRole: "organization" }
    ])
  ).toEqual({ people: 2, organizations: 1 })
})
