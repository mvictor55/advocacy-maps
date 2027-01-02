import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import {
  billUrl,
  feedUrl,
  historyUrl,
  officialUrl
} from "../../functions/src/shared/amendments/sources"
import { GOVERNORS } from "../../functions/src/shared/amendments/history"
import type { Branch } from "../../functions/src/shared/amendments/lists"

/**
 * Collects a session's amendments from the Legislature's site into a folder
 * outside the repository: one file for each, so that a second run asks only for
 * what it doesn't have. docs/amendments.md has the steps.
 */

const DATABASE =
  "projects/digital-testimony-dev/databases/(default)/documents/generalCourts"

/** How many requests are out at once. It is the Legislature's own site. */
const AT_ONCE = 4
const TRIES = 5

/** The yearly budgets: nearly half of all amendments, and done last. */
export const BUDGETS: Record<number, readonly string[]> = {
  194: ["H4000", "S3", "H5500", "S4"]
}
/** Done first, as the other steps need them. */
const FIRST: Record<number, readonly string[]> = {
  194: ["S3178", "H5562", "S2655", "H4601", "H5699"]
}

export type Listed = {
  number: string
  branch: Branch
  /** The separate document that the Governor's amendment is in. */
  document?: string
}
export type Action = { Date: string; Branch: string; Action: string }
/** What is kept of a bill. */
export type KeptBill = {
  bill: string
  title: string
  listed: Listed[]
  history: Action[]
}
/** What is kept of an amendment: the feed's answer, or why there is none, and
 * the website's page where the feed has no text. */
export type Kept = {
  feed: Record<string, any> | null
  feedError?: string
  page?: string | null
  asked: string
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** Asks until there is an answer. An address the site says it doesn't have
 * (4xx) is an answer. */
async function ask(url: string): Promise<{ status: number; body: string }> {
  for (let tried = 1; ; tried++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (res.status < 500 && res.status !== 429)
        return { status: res.status, body: await res.text() }
      if (tried === TRIES) throw Error(`${res.status} from ${url}`)
    } catch (error) {
      if (tried === TRIES) throw error
    }
    await wait(1500 * 2 ** tried)
  }
}

async function each<T>(list: T[], job: (one: T) => Promise<void>) {
  const left = [...list]
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let one = left.shift(); one !== undefined; one = left.shift())
        await job(one)
    })
  )
}

/** The bills that MAPLE's test database lists amendments for. */
async function billsWithAmendments(court: number): Promise<string[]> {
  const parents = new Set<string>()
  const from = (id: string, op: string) => ({
    fieldFilter: {
      field: { fieldPath: "__name__" },
      op,
      value: { referenceValue: `${DATABASE}/${court}/bills/${id}` }
    }
  })
  const starts = ["H", "S"].flatMap(chamber =>
    Array.from({ length: 99 }, (_, i) => `${chamber}${i + 1}`)
  )
  await each(starts, async id => {
    const filters =
      id.length === 2
        ? [from(id, "EQUAL")]
        : [from(id, "GREATER_THAN_OR_EQUAL"), from(`${id}\uf8ff`, "LESS_THAN")]
    const res = await fetch(
      `https://firestore.googleapis.com/v1/${DATABASE}/${court}:runQuery`,
      {
        method: "POST",
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "bills" }],
            select: { fields: [{ fieldPath: "content.Amendments" }] },
            where: { compositeFilter: { op: "AND", filters } }
          }
        })
      }
    )
    if (!res.ok) throw Error(`Reading bills: ${res.status}`)
    // A bill lists those of its later versions too, with theirs as parent.
    for (const { document } of (await res.json()) as any[])
      for (const { mapValue } of document?.fields?.content?.mapValue?.fields
        ?.Amendments?.arrayValue?.values ?? [])
        parents.add(mapValue.fields.ParentBillNumber.stringValue)
  })
  return [...parents]
}

export const fileOf = (
  folder: string,
  bill: string,
  { branch, number }: Listed
) => join(folder, bill, `${branch}-${number}.json`)

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"))

/** A bill's list of amendments and its history. */
async function keepBill(court: number, folder: string, bill: string) {
  const path = join(folder, bill, "bill.json")
  if (existsSync(path)) {
    const kept = read<KeptBill>(path)
    if (kept.listed.every(({ number, document }) => number || document))
      return kept
  }
  const [doc, history] = [
    await ask(billUrl(court, bill)),
    await ask(historyUrl(court, bill))
  ]
  if (doc.status !== 200 || history.status !== 200)
    throw Error(`${bill}: ${doc.status}, history ${history.status}`)
  const { Title, Amendments } = JSON.parse(doc.body)
  // The feed can list one twice.
  const listed = new Map<string, Listed>()
  for (const one of Amendments ?? []) {
    const { AmendmentNumber, ParentBillNumber, Branch, Details } = one
    if (ParentBillNumber === bill)
      listed.set(`${Branch} ${AmendmentNumber}`, {
        number: AmendmentNumber ?? GOVERNORS,
        branch: Branch,
        ...(AmendmentNumber ? {} : { document: Details.split("/").pop() })
      })
  }
  const kept: KeptBill = {
    bill,
    title: Title,
    listed: [...listed.values()],
    history: JSON.parse(history.body)
  }
  mkdirSync(join(folder, bill), { recursive: true })
  writeFileSync(path, JSON.stringify(kept))
  return kept
}

async function keepAmendment(
  court: number,
  folder: string,
  bill: string,
  one: Listed
) {
  const path = fileOf(folder, bill, one)
  if (one.document || existsSync(path)) return
  const at = { court, bill, ...one }
  const { status, body } = await ask(feedUrl(at))
  const feed = status === 200 ? JSON.parse(body) : null
  const kept: Kept = {
    feed,
    ...(feed ? {} : { feedError: `${status} ${body.slice(0, 200)}` }),
    asked: new Date().toISOString()
  }
  // The feed blanks withdrawn ones in the Senate. The website has them.
  if (!feed?.Text) {
    const page = await ask(officialUrl(at))
    kept.page = page.status === 200 ? page.body : null
  }
  writeFileSync(path, JSON.stringify(kept))
}

export async function fetchAmendments(court: number, folder: string) {
  const [first, last] = [FIRST[court] ?? [], BUDGETS[court] ?? []]
  const rank = (bill: string) =>
    first.includes(bill)
      ? first.indexOf(bill) - first.length
      : last.indexOf(bill) + 1
  const bills = (await billsWithAmendments(court)).sort(
    (a, b) => rank(a) - rank(b)
  )
  console.log(`${bills.length} bills have amendments`)
  const failed: string[] = []
  const attempt = async (name: string, job: () => Promise<unknown>) => {
    try {
      await job()
    } catch (error) {
      failed.push(`${name}: ${error}`)
    }
  }
  const kept: KeptBill[] = []
  await each(bills, bill =>
    attempt(bill, async () => {
      kept.push(await keepBill(court, folder, bill))
    })
  )
  const all = kept
    .sort((a, b) => rank(a.bill) - rank(b.bill))
    .flatMap(({ bill, listed }) => listed.map(one => ({ bill, one })))
  console.log(`${all.length} amendments`)
  let done = 0
  await each(all, async ({ bill, one }) => {
    await attempt(`${bill} ${one.branch} ${one.number}`, () =>
      keepAmendment(court, folder, bill, one)
    )
    if (++done % 250 === 0)
      console.log(`${done} (${bill}), ${failed.length} failed`)
  })
  console.log(`Done. ${failed.length} failed.`, failed.slice(0, 20))
}
