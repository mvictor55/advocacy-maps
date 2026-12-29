import { chunk } from "lodash"
import { biggerBillsEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import { groupName, groupPath, nextSessionDay } from "../shared"
import {
  BIGGER_BILLS,
  BiggerBill,
  DAYS_TO_SIGN,
  endingOf
} from "../shared/biggerBills"
import { BiggerNotice, biggerNotices } from "./biggerNews"
import { BATCH, followersOf } from "./followers"
import { readWithLater } from "./readBills"

const inMassachusetts = (now: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now)

/**
 * Tells the followers of a proposal, once each, that a person has confirmed
 * it is in a bigger bill, and how that bill ended. It runs once a day, after
 * the followers of proposals are brought up to date
 * (updateProposalFollowers.ts). A match nobody has checked is never told of.
 *
 * Unlike that job it goes by the bigger bills on file and not by the current
 * session: a bill can die on the day the next one begins.
 *
 * It runs only where the server-side switches are on (environment.ts). Off,
 * it reads and writes nothing.
 */
export async function tellBiggerBillFollowers(
  bigger: readonly BiggerBill[] = BIGGER_BILLS,
  now = Date.now()
) {
  if (!biggerBillsEnabled()) {
    console.log("BIGGER_BILLS is not on for this project; nothing to do")
    return
  }
  const today = inMassachusetts(now)
  for (const bill of bigger) {
    const { court, name, versions, final, matches } = bill
    // Nothing is read for a bill with nothing confirmed.
    if (!matches.some(m => m.places.some(place => place.checked?.holds)))
      continue
    const ids = [...(final ? [final] : []), ...versions.map(v => v.bill)]
    const read = await readWithLater(court, ids)
    const next = nextSessionDay(court)
    const ending = endingOf(
      [...ids, ...read.keys()].flatMap(id => {
        const { actions, lastDate } = read.get(id) ?? {}
        return actions
          ? [[id, { actions, lastDate: lastDate ?? undefined }]]
          : []
      }),
      next !== null && today >= next,
      next !== null && inMassachusetts(now - DAYS_TO_SIGN * 86_400_000) >= next
    )
    const notices = biggerNotices(bill, ending, today)
    if (notices.length === 0) continue
    const told = await tell(court, notices)
    console.log(`Told ${told} followers of proposals in the ${name}`)
  }
}

async function tell(court: number, notices: BiggerNotice[]) {
  const followers = await followersOf(`thread-${court}-`)
  const owed = new Map<string, () => object>()
  for (const { record } of followers)
    for (const { match, id, news } of notices) {
      if (!record.billIds?.includes(match.proposal)) continue
      // One notice each, however many ways they follow the proposal.
      owed.set(`users/${record.uid}/userNotificationFeed/${id}`, () => ({
        uid: record.uid,
        notification: {
          type: "biggerBill",
          ...news,
          header: groupName(record),
          bodyText: "",
          court: String(court),
          path: `${groupPath(record)}#bigger`,
          timestamp: Timestamp.now(),
          delivered: false
        },
        createdAt: Timestamp.now()
      }))
    }
  let told = 0
  for (const group of chunk([...owed], BATCH)) {
    const found = await db.getAll(...group.map(([path]) => db.doc(path)))
    const batch = db.batch()
    found.forEach((doc, i) => {
      if (doc.exists) return
      batch.create(doc.ref, group[i][1]())
      told++
    })
    await batch.commit()
  }
  return told
}
