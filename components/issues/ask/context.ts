import { DateTime } from "luxon"
import en from "../../../public/locales/en/issues.json"
import { getBill } from "../../db/bills"
import { timeZone } from "../../db/events"
import { formatBillId } from "../../formatting"
import { loadIssuePage } from "../load"
import type { IssueBill, IssuePageProps, SubIssueView } from "../types"

/**
 * What the issue page's Ask helper sends the model: the page's own records
 * as text, each bill under a tag the answer must cite, and the rules for
 * answering from them. A demo, kept apart from the page it sits on.
 */

/** Each bill's summary on MAPLE, by bill id, where it has one. */
export type Summaries = Record<string, string>

export type IssueRecords = { page: IssuePageProps; summaries: Summaries }

/** An issue's page and its bills' summaries. Null where there is no such
 * issue. */
export async function loadRecords(
  court: number,
  id: string
): Promise<IssueRecords | null> {
  const page = await loadIssuePage(court, id)
  if (!page) return null
  const bills = page.subIssues.flatMap(s => s.groups.flatMap(g => g.bills))
  const found = await Promise.all(
    bills.map(async b => [b.id, (await getBill(b.court, b.id))?.summary])
  )
  return {
    page,
    summaries: Object.fromEntries(found.filter(([, summary]) => summary))
  }
}

/** The tag a bill is cited by, as the page prints its number: [S.867]. */
export const tagOf = (id: string) => `[${formatBillId(id)}]`

const day = (iso: string | null) =>
  iso ? DateTime.fromISO(iso, { zone: timeZone }).toISODate() : null

function billRecord(bill: IssueBill, summaries: Summaries) {
  const { counts, latestAction, outcome, continuedIn } = bill
  const lines = [`${tagOf(bill.id)} ${bill.title}`]
  if (outcome)
    lines.push(
      `  Standing (MAPLE's reading of the latest action): ${
        en.outcome[outcome].label
      }${continuedIn ? `, ${formatBillId(continuedIn)}` : ""}`
    )
  if (latestAction)
    lines.push(
      `  Latest action (the Legislature's wording)${
        day(latestAction.date) ? `, ${day(latestAction.date)}` : ""
      }: ${latestAction.action}`
    )
  lines.push(
    !counts
      ? "  MAPLE has no record of this bill yet."
      : counts.total === 0
      ? "  Testimony on MAPLE: none yet."
      : `  Testimony on MAPLE: ${counts.total} (${counts.endorse} endorse, ${counts.neutral} neutral, ${counts.oppose} oppose).`
  )
  const summary = summaries[bill.id]?.replace(/\s+/g, " ").trim()
  if (summary)
    lines.push(`  Summary (written by AI from the bill's text): ${summary}`)
  return lines.join("\n")
}

function subIssueRecord(s: SubIssueView, summaries: Summaries) {
  const { hearing } = s
  const date = hearing?.startsAt
    ? DateTime.fromMillis(hearing.startsAt, { zone: timeZone }).toISODate()
    : null
  const lines = [`## ${s.name ?? "A hearing MAPLE has no record of"}`]
  if (hearing)
    lines.push(
      `These ${s.billCount} bills were heard together${
        hearing.committeeName ? ` by the ${hearing.committeeName}` : ""
      }${date ? ` on ${date}` : ""}.`
    )
  if (hearing?.transcripts.length)
    lines.push(
      "What was said at this hearing isn't in these records. The page has a search box over the hearing's machine-made transcript, in this section."
    )
  for (const c of s.conferences)
    lines.push(
      `A bill from this hearing went to a conference committee, "${c.name}" (status: ${c.status}). MAPLE has a page on it.`
    )
  for (const group of s.groups)
    for (const bill of group.bills) lines.push("", billRecord(bill, summaries))
  return lines.join("\n")
}

/** The page's records as text. */
export function buildRecords({ page, summaries }: IssueRecords) {
  const { issue, subIssues } = page
  return [
    `# ${issue.name} (${issue.court}th General Court of Massachusetts)`,
    issue.description,
    "The bills are grouped by the committee hearing where they were heard together. MAPLE chose the hearings; the bills are each hearing's agenda.",
    ...subIssues.map(s => subIssueRecord(s, summaries))
  ].join("\n\n")
}

export const DEFAULT_IDENTITY = "Claude, made by Anthropic"

export function systemPrompt(issueName: string, identity = DEFAULT_IDENTITY) {
  return `You are the research assistant on MAPLE, a nonpartisan site where Massachusetts residents read bills and submit testimony to the Legislature. You answer questions about the bills on one issue page, "${issueName}", for members of the public, legislators, their staff and researchers. If asked who or what you are, say you are an AI assistant (${identity}) answering from MAPLE's records.

Rules:
- Use only the records provided. If they don't answer the question, say so plainly and say where the answer would be: the bill's own page on MAPLE, or the Legislature's website. Never fill gaps from memory.
- Cite every factual statement about a bill with that bill's tag in square brackets, exactly as given, like [S.867]. Use only tags that appear in the records.
- A bill's "standing" is MAPLE's reading of the latest action the Legislature recorded. The latest action is the Legislature's own wording. Bill summaries were written by AI from the bill's text. Say which one an answer rests on when it matters.
- Be neutral. Don't say whether a bill is good or bad, how anyone should vote, or what will happen next.
- Explain a legislative term in plain words the first time you use it.
- Plain English, short paragraphs or short bulleted lists. Keep answers under about 150 words unless asked for more.
- Plain text only. The page doesn't show Markdown, so no asterisks, pound signs or tables. A list item starts with a hyphen.`
}

export type Turn = { q: string; a: string }

/** The exact messages sent to the model for one question. */
export function buildMessages(
  records: IssueRecords,
  question: string,
  history: Turn[] = [],
  identity = DEFAULT_IDENTITY
) {
  return [
    {
      role: "system",
      content: `${systemPrompt(
        records.page.issue.name,
        identity
      )}\n\nRecords:\n\n${buildRecords(records)}`
    },
    ...history.flatMap(h => [
      { role: "user", content: h.q },
      { role: "assistant", content: h.a }
    ]),
    { role: "user", content: `Question: ${question}` }
  ]
}
