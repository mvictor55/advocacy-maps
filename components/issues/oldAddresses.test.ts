/** @jest-environment node */
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match"
import { prepareDestination } from "next/dist/shared/lib/router/utils/prepare-destination"

// Read as Next reads it: a project for the site's sign-in pages comes first.
process.env.FIREBASE_AUTH_DOMAIN ??= "example.com"
const config = require("../../next.config.js")

type Redirect = { source: string; destination: string; permanent: boolean }

/** Where the site sends an address; null where it opens as it is. */
async function sentTo(address: string) {
  const { pathname, searchParams } = new URL(address, "https://example.com")
  const redirects: Redirect[] = await (typeof config === "function"
    ? config()
    : config
  ).redirects()
  for (const { source, destination } of redirects) {
    const params = getPathMatch(source, { strict: true })(pathname)
    if (!params) continue
    const { newUrl, parsedDestination } = prepareDestination({
      appendParamsToQuery: false,
      destination,
      params,
      query: Object.fromEntries(searchParams)
    })
    const query = new URLSearchParams(
      parsedDestination.query as Record<string, string>
    )
    if (newUrl.includes("?")) return newUrl
    return `${newUrl}${query.size > 0 ? `?${query}` : ""}`
  }
  return null
}

describe("the addresses proposals had under a sub-issue", () => {
  it("lead to the proposal's own", async () => {
    for (const [old, now] of [
      ["/issues/194/jobs/1000058/H1744", "/issues/194/proposals/H1744"],
      ["/issues/194/housing/other/S1022", "/issues/194/proposals/S1022"],
      ["/issues/194/housing/unsorted/H1", "/issues/194/proposals/H1"],
      // From before sub-issues, under a hearing.
      ["/issues/194/community-health/5162/S867", "/issues/194/proposals/S867"],
      ["/issues/194/jobs/1000058/h1744", "/issues/194/proposals/h1744"],
      ["/issues/194/veterans/4/HD123", "/issues/194/proposals/HD123"]
    ])
      expect([old, await sentTo(old)]).toEqual([old, now])
  })

  it("lead to its comparison with the two bills", async () => {
    expect(
      await sentTo("/issues/194/housing/5419/S1022/compare?from=S1022&to=S2720")
    ).toBe("/issues/194/proposals/S1022/compare?from=S1022&to=S2720")
  })

  it("lead from one with no bill in it to the session's issues", async () => {
    expect(await sentTo("/issues/194/proposals")).toBe("/issues?session=194")
  })

  it("lead from an omnibus proposal's, which was under an issue", async () => {
    expect(
      await sentTo("/issues/194/housing/bigger-bills/economic-development")
    ).toBe("/issues/194/omnibus/economic-development")
  })

  it("take no other page with them", async () => {
    for (const open of [
      "/issues/194/proposals/H1744",
      "/issues/194/proposals/H4746/compare",
      "/issues/194/housing",
      "/issues/194/housing/5419",
      "/issues/194/omnibus/economic-development",
      "/issues/194/proposals/senior-tax-break"
    ])
      expect([open, await sentTo(open)]).toEqual([open, null])
  })
})
