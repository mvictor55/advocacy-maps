import { query } from "../getStarted/hearings"
import {
  countSenders,
  groupFormLetters,
  SenderCount
} from "../testimony/formLetters"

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
  /** Its search found more than it could give, so there is more testimony than
   * was read. */
  short?: boolean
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
  /** Set where others sent the same letter (testimony/formLetters.ts). */
  letter?: LetterMark
}

/** Marks an entry as one sending of a form letter. */
export type LetterMark = {
  /** The same on all the letter's entries in a list. */
  id: number
  /** The author, numbered within the list: one author has two entries where
   * they filed the letter on two bills with other punctuation, say. */
  sender: number
  organization: boolean
  /** More may have sent it than were read. */
  atLeast: boolean
}

/** Everyone who sent a form letter. */
export type LetterSent = {
  entries: Omit<TestimonyView, "excerpt" | "letter">[]
  sentBy: SenderCount
  atLeast: boolean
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
 * with a different position is a different entry, even with the same text. The
 * entries that are one letter several authors sent are marked so, for
 * `foldLetters`.
 */
export function rollUp(records: TestimonyRecord[]): TestimonyView[] {
  const entries = new Map<
    string,
    { view: TestimonyView; record: TestimonyRecord }
  >()
  const oldestFirst = [...records].sort(
    (a, b) => a.publishedAt - b.publishedAt || a.id.localeCompare(b.id)
  )
  for (const record of oldestFirst) {
    const key = [
      record.authorUid,
      record.position,
      plain(record.content).toLowerCase()
    ].join("\n")
    const bills = entries.get(key)?.view.bills
    if (bills) {
      if (!bills.includes(record.billId)) bills.push(record.billId)
    } else {
      entries.set(key, {
        record,
        view: {
          id: record.id,
          author: record.authorDisplayName,
          position: record.position,
          bills: [record.billId],
          publishedAt: record.publishedAt,
          excerpt: excerptOf(record.content)
        }
      })
    }
  }

  const authors = [...new Set(records.map(r => r.authorUid))]
  const atLeast = records.some(r => r.short)
  groupFormLetters(
    [...entries.values()].map(({ view, record }) => ({
      view,
      ...record,
      fullName: record.authorDisplayName
    }))
  )
    .filter(letter => letter.members.length > 1)
    .forEach(({ members }, id) => {
      for (const { view, authorUid, authorRole } of members)
        view.letter = {
          id,
          sender: authors.indexOf(authorUid),
          organization: authorRole === "organization",
          atLeast
        }
    })
  return [...entries.values()]
    .map(({ view }) => view)
    .sort((a, b) => b.publishedAt - a.publishedAt)
}

/** Everyone who sent the letters these entries are of; null where none is. */
export function sendersOf(entries: TestimonyView[]): LetterSent | null {
  const sent = entries.filter(e => e.letter)
  return sent.length === 0
    ? null
    : {
        entries: sent.map(({ excerpt, letter, ...entry }) => entry),
        sentBy: countSenders(
          sent.map(({ letter }) => ({
            authorUid: String(letter!.sender),
            authorRole: letter!.organization ? "organization" : undefined
          }))
        ),
        atLeast: sent.some(e => e.letter!.atLeast)
      }
}

/** Entries with each form letter once, where its latest sending was, and
 * everyone who sent it. */
export function foldLetters(
  entries: TestimonyView[]
): { entry: TestimonyView; sent: LetterSent | null }[] {
  const seen = new Set<number>()
  return entries.flatMap(entry => {
    if (!entry.letter) return [{ entry, sent: null }]
    const { id } = entry.letter
    if (seen.has(id)) return []
    seen.add(id)
    const sent = sendersOf(entries.filter(e => e.letter?.id === id))
    return [{ entry, sent }]
  })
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
  return results.flatMap(({ found, hits = [] }) =>
    hits.map(({ document }) =>
      found > hits.length ? { ...document, short: true } : document
    )
  )
}
