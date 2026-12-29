import { renderHook, waitFor } from "@testing-library/react"
import { currentGeneralCourt } from "functions/src/shared"
import { signInUser2 } from "../../../tests/integration/common"
import { terminateFirebase, testDb } from "../../../tests/testUtils"
import { useDraftTestimonyListing } from "./useDraftTestimonyListing"

afterAll(terminateFirebase)

// Other tests leave drafts on this account, for bills with random ids. "!" is
// in none of those and sorts before all of them, so only these two kinds of
// draft are on the page read here, and neither is mistaken for one of theirs.
const REAL = "!H2001"
const published = (i: number) => `!A${100 + i}`

describe("useDraftTestimonyListing", () => {
  it("leaves out drafts that are published as they stand", async () => {
    const { uid } = await signInUser2()
    const drafts = testDb.collection(`users/${uid}/draftTestimony`)
    const draft = {
      court: currentGeneralCourt,
      content: "fake testimony",
      position: "endorse"
    }
    const added = await Promise.all([
      drafts.add({ ...draft, billId: REAL }),
      // Publishing marks the draft with the version it became. More of these
      // than a page holds come first.
      ...Array.from({ length: 12 }, (_, i) =>
        drafts.add({ ...draft, billId: published(i), publishedVersion: 1 })
      )
    ])

    const { result } = renderHook(() => useDraftTestimonyListing({ uid }))
    await waitFor(() => expect(result.current.items.result).toBeDefined(), {
      timeout: 5000
    })

    const billIds = result.current.items.result!.map(d => d.billId)
    expect(billIds).toContain(REAL)
    expect(billIds.filter(id => id.startsWith("!A"))).toEqual([])
    await Promise.all(added.map(ref => ref.delete()))
  })
})
