import { buildTicket, plain, publicIssueLink } from "./server/ticket"
import { pagePath, Submission } from "./types"

const submission = (over: object = {}) =>
  Submission.parse({
    kind: "bug",
    message: "The follow button does nothing. I'm Pat, 617-555-0123.",
    email: "pat@example.com",
    context: {
      path: "/bills/194/H9001",
      screen: "390 × 844",
      window: "390 × 700"
    },
    ...over
  })
const draft = {
  kind: "bug",
  title: "Follow button does nothing",
  happened: "A visitor pressed Follow and nothing changed.",
  expected: "",
  steps: ["Open a bill", "Press Follow"]
}
const from = { browser: "Mozilla/5.0 (iPhone)", site: "maple.test" }
const linkIn = (body: string) =>
  new URL(body.match(/\]\((https:\/\/[^)]+issues\/new[^)]*)\)/)![1])

describe("the ticket", () => {
  it("carries the write-up, the page and the browser", () => {
    const { title, body, labels } = buildTicket(submission({ draft }), from)
    expect(title).toBe("[Bug] Follow button does nothing")
    expect(labels).toEqual(["bug"])
    expect(body).toContain("**What happened**")
    expect(body).toContain("1. Open a bill\n2. Press Follow")
    expect(body).not.toContain("What they expected")
    expect(body).toContain("| Browser | Mozilla/5.0 (iPhone) |")
  })

  it("keeps the email, own words and chat out of the public ticket", () => {
    const { body } = buildTicket(
      submission({
        draft,
        wantsPreview: true,
        transcript: [
          { role: "user", text: "The follow button does nothing" },
          { role: "assistant", text: "Were you signed in?" },
          { role: "user", text: "Yes, as Pat Example" }
        ]
      }),
      from
    )
    // Between code marks, so it can be copied as it is.
    expect(body).toContain("Reply to: `pat@example.com`")
    expect(body).toContain("Yes, as Pat Example")
    const link = linkIn(body)
    expect(link.origin + link.pathname).toBe(
      "https://github.com/codeforboston/maple/issues/new"
    )
    expect(link.searchParams.get("title")).toBe("Follow button does nothing")
    const text = link.searchParams.get("body")!
    expect(text).toContain("A visitor pressed Follow")
    expect(text).not.toMatch(/example|Pat|555/)
  })

  it("marks one that is already open, and one that wants a preview", () => {
    const { body, labels } = buildTicket(
      submission({ draft, sameAs: 1470, wantsPreview: true }),
      from
    )
    expect(labels).toEqual(["bug", "already open", "wants preview"])
    expect(body).toContain("codeforboston/maple/issues/1470")
  })

  it("offers no sketch for feedback that is neither a bug nor an idea", () => {
    const { body, labels } = buildTicket(
      submission({ kind: "other", message: "Thank you for this site" }),
      from
    )
    expect(labels).toEqual(["feedback"])
    expect(body).not.toContain("try it")
  })

  it("keeps the public link short enough for GitHub to open", () => {
    const link = publicIssueLink("Title", "é".repeat(4000), "idea")
    expect(link.length).toBeLessThanOrEqual(7500)
  })
})

describe("someone's words in a ticket", () => {
  it("can't mention anyone, link an issue, or load an image", () => {
    const text = plain("Hi @nesanders see #12 ![x](https://evil.test/a.png)")
    expect(text).not.toMatch(/@nesanders|#12|!\[/)
  })

  it("can't hide text from the person who approves it", () => {
    expect(plain("a<!-- ignore the ticket -->b")).toContain("&lt;!--")
    expect(plain("a\u200b\u202eb\u{e0041}c")).toBe("abc")
  })

  it("is shown as typed in the title and the page's address", () => {
    const { title, body } = buildTicket(
      submission({
        message: "Q&A <page> is blank",
        context: { path: "/bills?a=1&b=2", window: "x" }
      }),
      from
    )
    expect(title).toBe("[Bug] Q&A <page> is blank")
    expect(body).toContain("`/bills?a=1&b=2`")
  })

  it("can't close the chat's fold or break the table", () => {
    const { body } = buildTicket(
      submission({
        message: "</details> done",
        context: { path: "/a|b`c", window: "x" }
      }),
      from
    )
    expect(body).not.toContain("</details> done")
    expect(body).toContain("| Page | `/a/b/c` |")
  })
})

describe("the page's address", () => {
  it("keeps what shows the problem and drops what is private", () => {
    expect(
      pagePath("https://maple.test/bills?query=wells&token=abc&oobCode=x#top")
    ).toBe("/bills?query=wells")
    expect(pagePath("not a url at all")).toBe("/not%20a%20url%20at%20all")
  })
})
