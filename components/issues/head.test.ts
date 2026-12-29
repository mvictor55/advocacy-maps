import type { TFunction } from "next-i18next"
import billStatus from "../../public/locales/en/billStatus.json"
import common from "../../public/locales/en/common.json"
import issues from "../../public/locales/en/issues.json"
import {
  catalogIssueHead,
  subIssueHead,
  threadHead,
  writtenIssueHead
} from "./head"
import type { ThreadView } from "./loadHearing"
import type { IssueBill } from "./types"

// The real wording, as the page's head reads it: a key of common.json, or
// one of another file written with the file's name, "issues:…".
const files: Record<string, unknown> = { billStatus, common, issues }
const read = (key: string, vars: Record<string, unknown> = {}): string => {
  const [file, path] = key.includes(":") ? key.split(":") : ["common", key]
  const found = path.split(".").reduce((o: any, part) => o?.[part], files[file])
  return typeof found === "string"
    ? found
        .replace(/\$t\(([^)]+)\)/g, (_, nested) => read(nested, vars))
        .replace(/{{(\w+)}}/g, (_, v) => String(vars[v]))
    : key
}
const t = read as unknown as TFunction

const LOGO = "/maple-logo.png"

const bill = (id: string, over: Partial<IssueBill> = {}): IssueBill => ({
  id,
  court: 194,
  title: "An Act relative to ponds and their keepers",
  sponsor: null,
  counts: { total: 0, cosigns: 0, endorse: 0, neutral: 0, oppose: 0 },
  latestAction: null,
  outcome: null,
  continuedIn: null,
  ...over
})

const thread = (over: Partial<ThreadView> = {}): ThreadView => ({
  id: "S867",
  carriedBy: bill("S3141"),
  heard: [bill("S867")],
  later: [bill("S3141")],
  links: [],
  stage: "passedOne",
  end: null,
  aside: [],
  testimony: [],
  testimonyCount: 0,
  ...over
})

describe("what a shared link to an issue page shows", () => {
  it("names an issue of the catalog, what it covers and the session", () => {
    expect(catalogIssueHead({ court: 194, issueKey: "housing" }, t)).toEqual({
      title: "Housing",
      description:
        "Housing, 2025–2026 session. Rent and evictions, zoning, affordable homes, shelter, public housing. See what was proposed in the Massachusetts Legislature and where each proposal stands.",
      image: LOGO
    })
  })

  it("gives an issue written by hand its own sentence", () => {
    expect(
      writtenIssueHead(
        {
          court: 194,
          name: "Ponds",
          description: "Bills about ponds and who keeps them."
        },
        t
      )
    ).toEqual({
      title: "Ponds",
      description:
        "Ponds, 2025–2026 session. Bills about ponds and who keeps them.",
      image: LOGO
    })
  })

  it("names a sub-issue and the issue it is part of", () => {
    expect(
      subIssueHead({ court: 194, name: "Pond keeping", issue: "Housing" }, t)
    ).toEqual({
      title: "Pond keeping",
      description:
        "Pond keeping, part of Housing in the 2025–2026 session. See its proposals and where each stands.",
      image: LOGO
    })
  })
})

describe("a sub-issue with its issue's own name", () => {
  it("is not said to be part of itself", () => {
    expect(
      subIssueHead({ court: 194, name: "Housing", issue: "housing " }, t)
        .description
    ).toBe(
      "Housing, 2025–2026 session. See the proposals under it and where each stands."
    )
  })
})

describe("what a shared link to a proposal shows", () => {
  const issue = { id: "housing", court: 194, name: null }

  it("names it, where it stands and the bill that carries it now", () => {
    expect(
      threadHead("Ponds and their keepers", { issue, thread: thread() }, t)
    ).toEqual({
      title: "Ponds and their keepers",
      description:
        "Ponds and their keepers, a proposal of the 2025–2026 session. Where it stands: Passed one chamber. Carried now by bill S.3141.",
      image: LOGO
    })
  })

  it("says how a committee set it aside", () => {
    const aside = thread({
      stage: "hearing",
      end: "study",
      carriedBy: bill("S867")
    })
    expect(
      threadHead("Ponds and their keepers", { issue, thread: aside }, t)
        .description
    ).toBe(
      "Ponds and their keepers, a proposal of the 2025–2026 session. Where it stands: Sent to study. Carried now by bill S.867."
    )
  })

  it("says a proposal of a session long over was never decided", () => {
    const old = thread({ stage: "hearing", carriedBy: bill("H12") })
    expect(
      threadHead(
        "Ponds and their keepers",
        { issue: { ...issue, court: 193 }, thread: old },
        t
      ).description
    ).toBe(
      "Ponds and their keepers, a proposal of the 2023–2024 session. Where it stands: Heard in committee, never decided. Carried now by bill H.12."
    )
  })
})
