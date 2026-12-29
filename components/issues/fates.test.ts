import type { TFunction } from "next-i18next"
import words from "../../public/locales/en/issues.json"
import { fatesOf } from "./fates"

const fates = words.thread.fates as Record<string, string>
const t = ((key: string, values: Record<string, unknown> = {}) => {
  const name = key.replace("thread.fates.", "")
  const said =
    fates[name] ?? fates[`${name}_${values.count === 1 ? "one" : "other"}`]
  return said.replace(/{{(\w+)}}/g, (_, value) => String(values[value]))
}) as unknown as TFunction
const study = (...ids: string[]) =>
  ids.map(id => ({ id, end: "study" as const }))
const live = { carriedBy: "S1999", standing: "advanced", over: false } as const

describe("what became of a proposal's bill numbers", () => {
  it("says which went to study and which is alive", () => {
    expect(fatesOf(t, "en", { ...live, aside: study("H3121") })).toEqual([
      "H.3121 was sent to study.",
      "S.1999 is still alive."
    ])
    expect(
      fatesOf(t, "en", {
        ...live,
        aside: [...study("H1", "H2"), { id: "S3", end: "adverse" }]
      })
    ).toEqual([
      "H.1 and H.2 were sent to study.",
      "A committee recommended against S.3.",
      "S.1999 is still alive."
    ])
  })

  it("does not call a law or an ended session's bill alive", () => {
    const aside = study("H3121")
    expect(
      fatesOf(t, "en", { ...live, aside, standing: "law", over: true })[1]
    ).toBe("S.1999 became law.")
    expect(fatesOf(t, "en", { ...live, aside, over: true })[1]).toBe(
      "S.1999 went further."
    )
  })

  it("leaves to the status what happened to all of them alike", () => {
    expect(
      fatesOf(t, "en", {
        ...live,
        standing: "aside",
        aside: study("H2216", "S1420")
      })
    ).toEqual([])
    expect(fatesOf(t, "en", { ...live, aside: [] })).toEqual([])
  })

  it("names a few of many and counts the rest", () => {
    const aside = study("H1", "H2", "H3", "H4", "H5", "H6")
    expect(fatesOf(t, "en", { ...live, aside })[0]).toBe(
      "H.1, H.2, H.3, H.4, and 2 more were sent to study."
    )
  })
})
