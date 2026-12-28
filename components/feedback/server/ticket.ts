import type { Draft, Submission } from "../types"

/**
 * Turns a submission into the ticket filed in the team's private inbox.
 *
 * The ticket is in two parts. The first is the write-up, which a teammate can
 * post to the public repository through the link at the end. The second, the
 * person's email, own words and chat, stays in the inbox: the link leaves it out.
 */

export const PUBLIC_REPO = "codeforboston/maple"

export type Ticket = { title: string; body: string; labels: string[] }

/** Joins two characters without showing, so GitHub doesn't act on them. */
const JOINER = "\u2060"

/** Characters that don't show: control codes, direction marks, zero-width and
 * tag characters. Text hidden with them would reach an AI agent reading the
 * ticket but not the person who approves it. */
const HIDDEN =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff\ufff9-\ufffb]|[\u{e0000}-\u{e0fff}]/gu

/** Someone's words as plain text in Markdown: no HTML or comments, no images,
 * nobody mentioned and no issue linked. */
export const plain = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(HIDDEN, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/!\[/g, `!${JOINER}[`)
    .replace(/@(?=\w)/g, `@${JOINER}`)
    .replace(/#(?=\d)/g, `#${JOINER}`)
    .trim()

const oneLine = (text: string) => plain(text).replace(/\s+/g, " ")

/** For a title or code marks, which GitHub shows as they are typed. */
const bare = (text: string) =>
  text.replace(HIDDEN, "").replace(/\s+/g, " ").trim()
const code = (text: string) =>
  `\`${bare(text).replace(/[|`]/g, "/") || "not known"}\``

const quote = (text: string) =>
  plain(text)
    .split("\n")
    .map(line => `> ${line}`.trimEnd())
    .join("\n")

/** Safe in a table cell. */
const cell = (text: string) =>
  oneLine(text).replace(/[|`]/g, "/") || "not known"

const section = (heading: string, text: string) =>
  text.trim() ? [`**${heading}**`, plain(text), ""] : []

/** The write-up under the headings of MAPLE's own issue templates. */
export function draftSections(draft: Draft): string {
  const lines =
    draft.kind === "bug"
      ? [
          ...section("What happened", draft.happened),
          ...section("What they expected", draft.expected),
          ...(draft.steps.length
            ? [
                "**Steps**",
                ...draft.steps.map((s, i) => `${i + 1}. ${oneLine(s)}`),
                ""
              ]
            : [])
        ]
      : [
          ...section("The idea", draft.proposal),
          ...section("Who it would help", draft.helps),
          ...section("Why", draft.why)
        ]
  return lines.join("\n").trim()
}

const firstLine = (text: string) => {
  const line = bare(text)
  return line.length > 80 ? `${line.slice(0, 77).trimEnd()}...` : line
}

const PREFIX = { bug: "Bug", idea: "Idea", other: "Feedback" } as const

/** GitHub turns away addresses much past 8,000 characters. */
const MAX_LINK = 7500

/** A link that opens a filled-in public issue for a teammate to read and post. */
export function publicIssueLink(
  title: string,
  body: string,
  kind: Submission["kind"]
): string {
  const link = (text: string) => {
    const params = new URLSearchParams({ title, body: text })
    if (kind !== "other")
      params.set("labels", kind === "bug" ? "bug" : "new-feature")
    return `https://github.com/${PUBLIC_REPO}/issues/new?${params}`
  }
  let text = body
  while (link(text).length > MAX_LINK && text.length > 200)
    text = `${text.slice(0, Math.floor(text.length * 0.8)).trimEnd()}...`
  return link(text)
}

export function buildTicket(
  s: Submission,
  { browser, site }: { browser: string; site: string }
): Ticket {
  const heading = s.draft ? bare(s.draft.title) : firstLine(s.message)
  const summary = s.draft ? draftSections(s.draft) : quote(s.message)
  const page = code(s.context.path)
  const seen = [
    `Page: ${page}`,
    ...(s.kind === "bug"
      ? [
          `Browser: ${code(browser)}`,
          `Window: ${cell(s.context.window)}, screen: ${cell(s.context.screen)}`
        ]
      : [])
  ].join("\n")
  const publicBody = [
    summary,
    "",
    seen,
    "",
    "_Sent through the feedback form on the MAPLE site._"
  ].join("\n")

  const body = [
    s.draft
      ? "_Written up by the feedback chat. The person read it and said it was right._"
      : "_In the person's own words._",
    "",
    summary,
    "",
    ...(s.sameAs
      ? [
          `**They said this is the same as** https://github.com/${PUBLIC_REPO}/issues/${s.sameAs}`,
          ""
        ]
      : []),
    "| | |",
    "|---|---|",
    `| Page | ${page} |`,
    `| Site | ${cell(site)} |`,
    `| Browser | ${cell(browser)} |`,
    `| Window | ${cell(s.context.window)} |`,
    `| Screen | ${cell(s.context.screen)} |`,
    `| Signed in | ${s.context.signedIn ? "yes" : "no"} |`,
    "",
    "### Keep in this inbox",
    "",
    `Reply to: ${s.email ? code(s.email) : "no email given"}`,
    ...(s.email && s.wantsPreview
      ? ["They'd like a preview link if the team builds a sketch."]
      : []),
    "",
    ...(s.draft ? ["Their first message:", "", quote(s.message), ""] : []),
    ...(s.transcript.length > 1
      ? [
          "<details><summary>The chat</summary>",
          "",
          ...s.transcript.flatMap(t => [
            t.role === "user" ? "**Person**" : "**Chat**",
            "",
            quote(t.text),
            ""
          ]),
          "</details>",
          ""
        ]
      : []),
    "### Next",
    "",
    `- [Open a public ticket from this](${publicIssueLink(
      heading,
      publicBody,
      s.kind
    )}). It opens filled in, without anything under "Keep in this inbox". Read it for names and personal details before you post it.`,
    ...(s.kind === "other"
      ? []
      : [
          '- Add the label `try it` to have an AI agent build a sketch with a preview link. Read the ticket first: the agent gets everything above "Keep in this inbox".'
        ])
  ].join("\n")

  return {
    title: `[${PREFIX[s.kind]}] ${heading}`.slice(0, 200),
    body,
    labels: [
      s.kind === "other" ? "feedback" : s.kind,
      ...(s.sameAs ? ["already open"] : []),
      ...(s.email && s.wantsPreview ? ["wants preview"] : [])
    ]
  }
}
