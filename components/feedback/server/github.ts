import type { OpenIssue } from "../types"
import { PUBLIC_REPO, Ticket } from "./ticket"

/**
 * The team's private inbox on GitHub, and the public list of open issues.
 *
 *   FEEDBACK_GITHUB_REPO   the private repository, "owner/name"
 *   FEEDBACK_GITHUB_TOKEN  a fine-grained token that can write issues in that
 *                          repository and nothing else
 */
const API = "https://api.github.com"
const TIMEOUT_MS = 10_000

export function inbox() {
  const repo = process.env.FEEDBACK_GITHUB_REPO ?? ""
  const token = process.env.FEEDBACK_GITHUB_TOKEN ?? ""
  return token && /^[\w.-]+\/[\w.-]+$/.test(repo) ? { repo, token } : null
}

const headers = (token?: string) => ({
  accept: "application/vnd.github+json",
  "content-type": "application/json",
  "user-agent": "maple-feedback",
  "x-github-api-version": "2022-11-28",
  ...(token ? { authorization: `Bearer ${token}` } : {})
})

/**
 * Files the ticket and returns its number. Refuses to file in a public
 * repository, since tickets hold people's email addresses.
 */
export async function fileTicket(ticket: Ticket): Promise<number> {
  const to = inbox()
  if (!to) throw new Error("the feedback inbox is not set up")
  await assertPrivate(to)
  const r = await fetch(`${API}/repos/${to.repo}/issues`, {
    method: "POST",
    headers: headers(to.token),
    body: JSON.stringify(ticket),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  if (!r.ok) throw new Error(`filing feedback failed: GitHub ${r.status}`)
  return (await r.json()).number
}

const PRIVATE_FOR_MS = 10 * 60_000
let checked: { repo: string; at: number } | undefined
async function assertPrivate({ repo, token }: { repo: string; token: string }) {
  if (checked?.repo === repo && Date.now() - checked.at < PRIVATE_FOR_MS) return
  const r = await fetch(`${API}/repos/${repo}`, {
    headers: headers(token),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  if (!r.ok) throw new Error(`the feedback inbox: GitHub ${r.status}`)
  if ((await r.json()).private !== true)
    throw new Error("the feedback inbox is a public repository; not filing")
  checked = { repo, at: Date.now() }
}

const LIST_FOR_MS = 10 * 60_000
const PAGES = 4
let listed: { at: number; issues: OpenIssue[] } | undefined

/** MAPLE's open public issues, newest first, up to 400. Read at most every ten
 * minutes; an empty list, never an error, when GitHub can't be reached. */
export async function openIssues(): Promise<OpenIssue[]> {
  if (listed && Date.now() - listed.at < LIST_FOR_MS) return listed.issues
  try {
    const issues: OpenIssue[] = []
    for (let page = 1; page <= PAGES; page++) {
      const r = await fetch(
        `${API}/repos/${PUBLIC_REPO}/issues?state=open&per_page=100&page=${page}`,
        {
          headers: headers(inbox()?.token),
          signal: AbortSignal.timeout(TIMEOUT_MS)
        }
      )
      if (!r.ok) throw new Error(`GitHub ${r.status}`)
      const rows: { number: number; title: string; pull_request?: unknown }[] =
        await r.json()
      // GitHub lists pull requests as issues too.
      for (const { number, title, pull_request } of rows)
        if (!pull_request) issues.push({ number, title: title.slice(0, 300) })
      if (rows.length < 100) break
    }
    listed = { at: Date.now(), issues }
    return issues
  } catch (err) {
    console.error("open issues could not be read", err)
    return listed?.issues ?? []
  }
}

/** For tests. */
export const forget = () => {
  checked = undefined
  listed = undefined
}
