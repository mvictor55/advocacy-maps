import { onSchedule } from "firebase-functions/v2/scheduler"
import { isEqual } from "lodash"
import { proposalsEnabled } from "../environment"
import { db } from "../firebase"
import { currentGeneralCourt } from "../shared"
import {
  Apart,
  apartOf,
  Check,
  closeTexts,
  groupBills,
  hasSavedProposals,
  isProposal,
  peopleIn,
  readsAsOnePerson,
  StoredApart,
  ToGroup
} from "../shared/proposals"

/**
 * Finds which bills of a session are one proposal, once a day, and keeps it on
 * each bill (`proposal`): the numbers of all the bills whose text is at least
 * 95% the same, itself among them (shared/proposals). A bill by itself has
 * none.
 *
 * Every text is compared again each day, which takes under a minute, since one
 * new bill can bring together two that were apart. Two bills that AI or a person
 * told apart (shared/proposals/decided.ts) stay apart, and each has the other in
 * `apart`. Only what changed is written. The scraper and the other jobs write their own fields alone, so
 * they leave this one as it is.
 *
 * The 2025-2026 session is not among them: its proposals were worked out once
 * and saved in shared/proposals/194.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */

export type StoredText = ToGroup & {
  text: string
  /** What the bill has now. */
  proposal: string[] | null
  /** The bills told apart from it, as it has them now. */
  apart?: StoredApart[] | null
}

/** What the job keeps on a bill; null for a bill with neither. */
type Kept = { proposal: string[] | null; apart: StoredApart[] | null }

/** The bills whose proposal, or whose bills told apart from it, are not what is
 * on them, with what they are. */
export function changedProposals(
  bills: readonly StoredText[],
  toldApart: readonly Apart[] = []
): Map<string, Kept> {
  const proposals = new Map<string, string[]>()
  const pairs = toldApart.map(({ bills }) => bills)
  for (const own of groupBills(bills, closeTexts(bills), pairs))
    if (own.length > 1) for (const id of own) proposals.set(id, own)
  const others = new Map<string, StoredApart[]>()
  for (const { bills: pair, ...told } of toldApart)
    for (const [id, bill] of [pair, [pair[1], pair[0]]])
      others.set(id, [...(others.get(id) ?? []), { ...told, bill }])
  return new Map(
    bills.flatMap(({ id, proposal, apart }) => {
      const now: Kept = {
        proposal: proposals.get(id) ?? null,
        apart: others.get(id) ?? null
      }
      return isEqual(now, { proposal, apart: apart ?? null })
        ? []
        : [[id, now] as const]
    })
  )
}

/** AI's answers about the bills the text put together (llm/same_proposal.py). */
const readChecks = async (court: number): Promise<Check[]> => {
  const found = await db
    .collection(`generalCourts/${court}/proposalChecks`)
    .get()
  return found.docs.map(doc => doc.data() as Check)
}

/** Bills read at once, each with its whole text. */
const PAGE = 500

async function readTexts(court: number): Promise<StoredText[]> {
  const bills: StoredText[] = []
  const all = db
    .collection(`generalCourts/${court}/bills`)
    .orderBy("__name__")
    .select(
      "city",
      "content.Title",
      "content.DocumentText",
      "content.LegislationTypeName",
      "proposal",
      "apart"
    )
    .limit(PAGE)
  for (let page = await all.get(); ; ) {
    for (const doc of page.docs) {
      const title = String(doc.get("content.Title") ?? "")
      const type = String(doc.get("content.LegislationTypeName") ?? "")
      if (!isProposal(type, title)) continue
      const people = peopleIn(title)
      bills.push({
        id: doc.id,
        town: doc.get("city") ?? null,
        people,
        unnamed: people.length === 0 && readsAsOnePerson(title),
        text: String(doc.get("content.DocumentText") ?? ""),
        proposal: doc.get("proposal") ?? null,
        apart: doc.get("apart") ?? null
      })
    }
    if (page.size < PAGE) return bills
    page = await all.startAfter(page.docs[page.size - 1]).get()
  }
}

export async function updateSessionProposals(court = currentGeneralCourt) {
  if (!proposalsEnabled()) {
    console.log("PROPOSALS is not on for this project; nothing to do")
    return
  }
  if (hasSavedProposals(court)) {
    console.log(`The proposals of session ${court} are saved with the code`)
    return
  }
  const [bills, checks] = await Promise.all([
    readTexts(court),
    readChecks(court)
  ])
  const changed = changedProposals(bills, apartOf(court, checks))
  const writer = db.bulkWriter()
  const failed: string[] = []
  writer.onWriteError(error => {
    if (error.failedAttempts < 5) return true
    failed.push(error.documentRef.path)
    return false
  })
  for (const [id, kept] of changed)
    writer
      // An update, so that a bill deleted meanwhile is not made again.
      .update(db.doc(`generalCourts/${court}/bills/${id}`), kept)
      // Counted above, and reported once the rest are written.
      .catch(() => undefined)
  await writer.close()
  if (failed.length > 0)
    throw Error(
      `Could not write the proposals of ${failed.length} bills: ${failed
        .slice(0, 10)
        .join(", ")}`
    )
  console.log(
    `Compared ${bills.length} bills of session ${court}; the proposals of ` +
      `${changed.size} changed`
  )
}

export const updateProposals = onSchedule(
  {
    // 5:43 AM every day, before the jobs that read a bill's proposal.
    schedule: "43 5 * * *",
    timeZone: "America/New_York",
    memory: "2GiB",
    timeoutSeconds: 540
  },
  () => updateSessionProposals()
)
