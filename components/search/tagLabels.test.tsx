import { renderHook } from "@testing-library/react"
import search from "../../public/locales/en/search.json"
import { plainTags, useTagLabels } from "./tagLabels"

const mockFlags = { livePagePolish: true }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

/** The wording in search.json, by a key such as "tag_labels.court". */
const t = ((key: string) =>
  key
    .split(".")
    .reduce<unknown>(
      (at, part) => (at as Record<string, unknown> | undefined)?.[part],
      search
    ) ?? key) as never

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t })
}))

type Items = Parameters<ReturnType<typeof plainTags>>[0]

/** What InstantSearch hands a renaming beside the filters. */
const metadata = { results: undefined }

/** A filter as InstantSearch lists it: named after its field, with the
 * field's raw values. */
const filter = (attribute: string, ...values: string[]): Items[number] => ({
  indexName: "bills",
  indexId: "bills",
  attribute,
  label: attribute,
  refinements: values.map(value => ({
    attribute,
    type: "disjunctive" as const,
    value,
    label: value
  })),
  refine: jest.fn()
})

/** What a tag reads as on the page: its name, then each value. */
const read = (items: Items) =>
  items.map(item =>
    [item.label && `${item.label}:`, ...item.refinements.map(r => r.label)]
      .filter(Boolean)
      .join(" ")
  )

describe("plainTags", () => {
  it("names a session by its years", () => {
    expect(read(plainTags(t)([filter("court", "194", "193")]))).toEqual([
      "Session: 2025–2026 2023–2024"
    ])
  })

  it("keeps the number of a session whose years are not on record", () => {
    expect(read(plainTags(t)([filter("court", "150")]))).toEqual([
      "Session: 150"
    ])
  })

  it("says whether a hearing has a video in one phrase", () => {
    expect(read(plainTags(t)([filter("hasVideo", "true")]))).toEqual([
      "Has video"
    ])
    expect(read(plainTags(t)([filter("hasVideo", "false")]))).toEqual([
      "No video"
    ])
  })

  it("names the other filters in plain words", () => {
    expect(
      read(
        plainTags(t)([
          filter("currentCommittee", "Joint Committee on Housing"),
          filter("committeeName", "Joint Committee on Housing"),
          filter("primarySponsor", "Ada Example"),
          filter("authorDisplayName", "Ben Example"),
          filter("chairNames", "Cy Example"),
          filter("billId", "H1234"),
          filter("topics.lvl0", "Commerce"),
          filter("topics.lvl1", "Consumer protection")
        ])
      )
    ).toEqual([
      "Committee: Joint Committee on Housing",
      "Committee: Joint Committee on Housing",
      "Primary sponsor: Ada Example",
      "Author: Ben Example",
      "Chair: Cy Example",
      "Bill: H.1234",
      "Topic: Commerce",
      "Topic: Consumer protection"
    ])
  })

  it("leaves a filter it has no name for, and what a tag removes", () => {
    const other = filter("somethingNew", "Housing")
    const [kept] = plainTags(t)([other])
    expect(kept).toBe(other)

    const [session] = plainTags(t)([filter("court", "194")])
    expect(session.refinements[0]).toMatchObject({
      attribute: "court",
      value: "194"
    })
  })
})

describe("useTagLabels", () => {
  const items = [filter("court", "194"), filter("hasVideo", "true")]

  it("writes the tags in plain words where livePagePolish is on", () => {
    mockFlags.livePagePolish = true
    const { result } = renderHook(() => useTagLabels())
    expect(read(result.current!(items, metadata))).toEqual([
      "Session: 2025–2026",
      "Has video"
    ])
  })

  it("leaves the tags as they are where it is off", () => {
    mockFlags.livePagePolish = false
    const { result } = renderHook(() => useTagLabels())
    expect(result.current).toBeUndefined()

    const own = jest.fn((given: Items) => given)
    const { result: withOwn } = renderHook(() => useTagLabels(own))
    expect(withOwn.current).toBe(own)
  })

  it("renames after the page's own renaming", () => {
    mockFlags.livePagePolish = true
    const own = (given: Items) =>
      given.map(item =>
        item.attribute === "somethingNew" ? { ...item, label: "Tags" } : item
      )
    const { result } = renderHook(() => useTagLabels(own))
    expect(
      read(
        result.current!(
          [filter("somethingNew", "Housing"), filter("court", "194")],
          metadata
        )
      )
    ).toEqual(["Tags: Housing", "Session: 2025–2026"])
  })

  it("hands InstantSearch the same function from one render to the next", () => {
    mockFlags.livePagePolish = true
    const { result, rerender } = renderHook(() => useTagLabels())
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })
})
