import type { TFunction } from "next-i18next"
import billStatus from "../../public/locales/en/billStatus.json"
import common from "../../public/locales/en/common.json"
import issues from "../../public/locales/en/issues.json"
import {
  catalogIssueHead,
  proposalHead,
  subIssueHead,
  writtenIssueHead
} from "./head"
import type { BillFate } from "./fates"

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

/** The bill a proposal's page goes by, and where it stands. */
const now = (id: string, over: Partial<BillFate> = {}) => ({
  proposal: { id, title: "Ponds and their keepers" },
  fate: { id, stage: "hearing" as const, end: null, went: [], ...over }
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
  const name = "Ponds and their keepers"

  it("names it, and where the bill that has it now stands", () => {
    expect(
      proposalHead(
        name,
        { court: 194, now: now("S3141", { stage: "passedOne" }) },
        t
      )
    ).toEqual({
      title: name,
      description:
        "Ponds and their keepers, a proposal of the 2025–2026 session. Where S.3141 stands: Passed one chamber.",
      image: LOGO
    })
  })

  it("says how a committee set it aside", () => {
    expect(
      proposalHead(name, { court: 194, now: now("S867", { end: "study" }) }, t)
        .description
    ).toBe(
      "Ponds and their keepers, a proposal of the 2025–2026 session. Where S.867 stands: Sent to study."
    )
  })

  it("says a proposal of a session long over was never decided", () => {
    expect(
      proposalHead(name, { court: 193, now: now("H12") }, t).description
    ).toBe(
      "Ponds and their keepers, a proposal of the 2023–2024 session. Where H.12 stands: Heard in committee, never decided."
    )
  })
})
