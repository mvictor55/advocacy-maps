import type { FeatureFlags } from "components/featureFlags"
import { officeHref, officePlace, officeTabs } from "./places"

const switches = (askMaple: boolean, legislatorBrief: boolean) =>
  ({ askMaple, legislatorBrief, myOffice: true } as FeatureFlags)

it("shows a tab only where its tool is switched on", () => {
  expect(officeTabs(switches(true, true))).toEqual([
    "research",
    "past-bills",
    "ask-maple"
  ])
  expect(officeTabs(switches(true, false))).toEqual(["past-bills", "ask-maple"])
  expect(officeTabs(switches(false, false))).toEqual(["past-bills"])
  expect(officeTabs({} as FeatureFlags)).toEqual([])
})

it("gives each tab, brief and conversation an address of its own", () => {
  expect(officeHref()).toBe("/my-office")
  expect(officeHref("research", 194, "H3121")).toBe(
    "/my-office/research/194/H3121"
  )
  expect(officePlace(["research"])).toEqual({ tab: "research", bill: null })
  expect(officePlace(["research", "194", "H3121"])).toEqual({
    tab: "research",
    bill: { court: 194, id: "H3121" }
  })
  expect(officePlace(["past-bills"])).toEqual({ tab: "past-bills" })
  expect(officePlace(["ask-maple"])).toEqual({
    tab: "ask-maple",
    thread: "new"
  })
  const id = "11111111-1111-4111-8111-111111111111"
  expect(officePlace(["ask-maple", id])).toEqual({
    tab: "ask-maple",
    thread: id
  })
})

it.each([
  [["elsewhere"]],
  [["research", "194"]],
  [["research", "194", "../x"]],
  [["research", "194", "H1", "x"]],
  [["past-bills", "194"]],
  [["ask-maple", "../api"]],
  [["ask-maple", "new", "x"]]
])("has nothing at %j", segments => {
  expect(officePlace(segments)).toBeNull()
})
