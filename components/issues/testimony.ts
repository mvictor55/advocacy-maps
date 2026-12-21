import { query } from "../getStarted/hearings"

/**
 * Testimony gathered across the bill numbers of a thread. Testimony is filed
 * on one bill, and the legislature counts it there; a thread shows what was
 * filed on any of its numbers in one list. The same text filed by one author
 * on several numbers is shown once, with every number it was filed on.
 * Positions are not added up across numbers: a position is on one bill's
 * text, and a thread's numbers can differ.
 */

/** Published testimony as the search index has it. */
export type TestimonyRecord = {
  id: string
  billId: string
  position: string
  content: string
  authorUid: string
  authorDisplayName: string
  authorRole?: string
  /** In milliseconds. */
  publishedAt: number
}

/** Testimony as a thread lists it. */
export type TestimonyView = {
  /** The published testimony's id, for its page; the earliest filing's where
   * the text was filed more than once. */
  id: string
  author: string
  /** "endorse", "neutral" or "oppose". */
  position: string
  /** The bills it was filed on, in the order filed. */
  bills: string[]
  /** When it was first filed, in milliseconds. */
  publishedAt: number
  excerpt: string
}

const FIELDS =
  "id,billId,position,content,authorUid,authorDisplayName,authorRole,publishedAt"

/** As many bill ids as one search filters on. */
const IDS_PER_SEARCH = 100
/** As many results as the search gives at once. */
const PER_PAGE = 250
const EXCERPT_LENGTH = 280

const plain = (content: string) =>
  content
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()

/** The opening of a piece of testimony, cut at a word. */
export const excerptOf = (content: string) => {
  const text = plain(content)
  if (text.length <= EXCERPT_LENGTH) return text
  const cut = text.slice(0, EXCERPT_LENGTH)
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`
}

/**
 * Testimony as a thread lists it: one entry for each text an author filed,
 * naming every bill it was filed on, the most recently filed first. A filing
 * with a different position is a different entry, even with the same text.
 */
export function rollUp(records: TestimonyRecord[]): TestimonyView[] {
  const entries = new Map<string, TestimonyView>()
  const oldestFirst = [...records].sort(
    (a, b) => a.publishedAt - b.publishedAt || a.id.localeCompare(b.id)
  )
  for (const record of oldestFirst) {
    const key = [
      record.authorUid,
      record.position,
      plain(record.content).toLowerCase()
    ].join("\n")
    const entry = entries.get(key)
    if (entry) {
      if (!entry.bills.includes(record.billId)) entry.bills.push(record.billId)
    } else {
      entries.set(key, {
        id: record.id,
        author: record.authorDisplayName,
        position: record.position,
        bills: [record.billId],
        publishedAt: record.publishedAt,
        excerpt: excerptOf(record.content)
      })
    }
  }
  return [...entries.values()].sort((a, b) => b.publishedAt - a.publishedAt)
}

/** The published testimony on any of a session's bills named, from the
 * testimony search index. */
export async function listTestimony(
  court: number,
  billIds: string[]
): Promise<TestimonyRecord[]> {
  if (billIds.length === 0) return []
  const searches = []
  for (let i = 0; i < billIds.length; i += IDS_PER_SEARCH) {
    searches.push({
      collection: "publishedTestimony",
      q: "*",
      filter_by: `court:=${court} && billId:=[${billIds
        .slice(i, i + IDS_PER_SEARCH)
        .join(",")}]`,
      sort_by: "publishedAt:desc",
      per_page: PER_PAGE,
      include_fields: FIELDS
    })
  }
  const results = await query<TestimonyRecord>(searches)
  return results.flatMap(result => (result.hits ?? []).map(h => h.document))
}
