import { chunk } from "lodash"
import { omnibusEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import type { CarriedItem } from "../notifications/types"
import { byNumber, nextSessionDay, proposalPath, readVersions } from "../shared"
import {
  asInside,
  Carrier,
  Check,
  InsideProposal,
  DAYS_TO_SIGN,
  isChecked,
  Omnibus,
  OMNIBUS,
  readCarrier,
  Share,
  sharesOf
} from "../shared/omnibus"
import {
  CarriedNews,
  CarriedNewsItem,
  carriedNews,
  CarrierEvent,
  correction,
  eventsOf,
  isNews,
  newsOf,
  refOfMatch,
  shareSays
} from "./carriedNews"
import { BATCH, followersOf, Subscription } from "./followers"
import { readWithLater } from "./readBills"

const inMassachusetts = (now: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now)

/** A proposal in a carrier, and what there is to tell of it today. */
type Told = {
  /** Its bills, by number: none for one with no bill of its own. */
  bills: string[]
  /** What its page goes by where it has no bill of its own. */
  key: string | null
  /** Its sub-issues, for one with no bill of its own. */
  subIssues: readonly number[]
  event: CarrierEvent
  item: Omit<CarriedNewsItem, "through">
}

/**
 * Tells the followers of a proposal, and of each sub-issue it is associated
 * with, when a bill that carries it beside others is posted, passes a chamber,
 * is agreed on by both, or becomes law: how much of the proposal is there, what
 * differs, and where the final version leaves it out.
 *
 * - **One alert for each thing that happens to a bill**, with every proposal in
 *   it that the reader follows one way or another. So nobody hears the same
 *   news twice.
 * - It doesn't wait for a person to check a match. It says that none has, with a
 *   link to report a mistake. **If a person rules a match out later, everyone
 *   who got the alert gets a correction.**
 * - It goes by the bills on file that carry proposals
 *   (shared/omnibus/194/carriers.ts), and not by the current session: the
 *   Governor can sign a bill after the next one begins.
 *
 * It runs once a day, after the followers of proposals and sub-issues are
 * brought up to date (updateSubIssueFollowers.ts), and only where the
 * server-side switches are on (environment.ts). Off, it reads and writes
 * nothing.
 */
export async function tellCarriedFollowers(
  sessions: readonly Omnibus[] = OMNIBUS,
  now = Date.now()
) {
  if (!omnibusEnabled()) {
    console.log("OMNIBUS is not on for this project; nothing to do")
    return
  }
  for (const session of sessions) {
    for (const carrier of session.carriers) {
      const told = await tellOf(session, carrier, now)
      if (told > 0) console.log(`Told ${told} followers of ${carrier.name}`)
    }
    for (const check of session.checks)
      if (!check.holds) await correct(session, check)
  }
}

async function tellOf(session: Omnibus, carrier: Carrier, now: number) {
  const { court } = session
  const { versions, final } = carrier
  const ids = [
    ...(final ? [final.bill] : []),
    ...versions.map(({ bill }) => bill)
  ]
  const over = (at: number) => {
    const next = nextSessionDay(court)
    return next !== null && inMassachusetts(at) >= next
  }
  const events = eventsOf(
    carrier,
    readCarrier(
      carrier,
      await readWithLater(court, ids),
      over(now),
      over(now - DAYS_TO_SIGN * 86_400_000)
    )
  )
  const proposals = await proposalsIn(
    session,
    carrier,
    events,
    inMassachusetts(now)
  )
  if (proposals.length === 0) return 0

  /** What each reader is owed: the proposals, by the event. */
  const owed = new Map<string, Map<CarrierEvent, Map<Told, string | null>>>()
  for (const prefix of [`thread-${court}-`, `sub-issue-${court}-`])
    for (const { record } of await followersOf(prefix))
      for (const proposal of proposals) {
        if (!covers(record, proposal)) continue
        const mine = owed.get(record.uid) ?? new Map()
        const at = mine.get(proposal.event) ?? new Map()
        // Those who follow the proposal come first, and it is told as that.
        if (!at.has(proposal))
          at.set(proposal, record.subIssueLookup?.name ?? null)
        owed.set(record.uid, mine.set(proposal.event, at))
      }

  const idOf = ({ id }: Pick<CarrierEvent, "id">) =>
    `carried-${court}-${carrier.key}-${id}`
  const write = [...owed].flatMap(([uid, mine]) =>
    [...mine].map(([event, items]) => ({
      uid,
      id: idOf(event),
      // One that the final version leaves out was told of when both chambers
      // agreed on it, and isn't again when that becomes law.
      before: event.id === "law" ? idOf({ id: "agreed" }) : null,
      news: (toldBefore: boolean): CarriedNews | null => {
        const left = [...items].filter(
          ([{ item }]) => !(toldBefore && item.isOut)
        )
        return left.length > 0
          ? carriedNews(
              court,
              carrier,
              event,
              left.map(([{ item }, through]) => ({ ...item, through }))
            )
          : null
      }
    }))
  )
  return send(write)
}

/** Whether what someone follows is a proposal, or a sub-issue it is associated
 * with: a sub-issue's record has the number of every bill under it. */
function covers(
  { billIds = [], threadLookup, subIssueLookup }: Subscription,
  { bills, key, subIssues }: Told
) {
  if (bills.some(id => billIds.includes(id))) return true
  if (threadLookup) return key !== null && threadLookup.billId === key
  return (
    subIssueLookup !== undefined &&
    subIssues.includes(subIssueLookup.subIssueId)
  )
}

/** The proposals in a carrier that there is news of today. */
async function proposalsIn(
  { court, carried, checks, inside }: Omnibus,
  carrier: Carrier,
  events: CarrierEvent[],
  today: string
): Promise<Told[]> {
  if (!events.some(event => isNews(event, today))) return []
  const ids = new Set(
    [...carrier.versions, ...(carrier.final ? [carrier.final] : [])].map(
      ({ bill }) => bill
    )
  )
  const own = carried.filter(({ version }) => ids.has(version))
  const bills = await readWithLater(court, [
    ...new Set(own.map(({ bill }) => bill))
  ])
  const versions = readVersions(bills)
  const groups = new Map<string, string[]>()
  for (const { bill } of own) {
    const lead = versions.leadOf(bill)
    if (!groups.has(lead))
      groups.set(lead, [...versions.numbersOf(bill)].sort(byNumber))
  }

  const told = (
    shares: Share[],
    of: Pick<Told, "bills" | "key" | "subIssues">,
    { name, path }: Pick<CarriedItem, "name" | "path">,
    read?: InsideProposal
  ): Told[] => {
    const event = newsOf(events, shares, carrier, today)
    if (!event) return []
    const { share, ...says } = shareSays(carrier, event, shares, read)
    // A check of a proposal with no bill of its own goes by its page's key.
    const match = { ...share, bill: share.bill ?? read?.key ?? null }
    return [
      {
        ...of,
        event,
        item: {
          name,
          path,
          ...says,
          found: read ? "read" : "compared",
          checked: isChecked([match], checks),
          bill: read ? null : of.bills[0],
          part: share.found / share.of,
          ref: refOfMatch(court, match.bill ?? "", share.version)
        }
      }
    ]
  }

  const isOut = ({ bill, version }: Pick<Check, "bill" | "version">) =>
    checks.some(
      check => !check.holds && check.bill === bill && check.version === version
    )
  const pages = inside.filter(
    ({ carrier: key, page }) => key === carrier.key && page
  )
  return [
    ...[...groups].flatMap(([lead, numbers]) => {
      // A bill that turned up for a proposal with a page joins that page.
      const page = pages.find(one => one.own.some(id => numbers.includes(id)))
      return told(
        sharesOf(carrier, carried, numbers),
        {
          bills: numbers,
          key: page?.key ?? null,
          subIssues: page?.subIssues ?? []
        },
        {
          name:
            page?.name ??
            (bills.get(versions.furthest(numbers))?.title || lead),
          path: proposalPath(court, page?.key ?? lead)
        }
      )
    }),
    ...pages
      .filter(one => one.own.length === 0)
      .flatMap(one =>
        told(
          asInside(carrier, one).filter(
            ({ version }) => !isOut({ bill: one.key, version })
          ),
          { bills: [], key: one.key, subIssues: one.subIssues },
          { name: one.name, path: proposalPath(court, one.key) },
          one
        )
      )
  ]
}

type Owed = {
  uid: string
  /** The notice's place in the reader's feed, which names it: one that is there
   * already isn't written again. */
  id: string
  /** An earlier notice that said some of the same. */
  before: string | null
  news: (toldBefore: boolean) => CarriedNews | null
}

/** Puts each notice in its reader's feed, once. */
async function send(owed: readonly Owed[]) {
  let told = 0
  for (const group of chunk(owed, BATCH)) {
    const at = (uid: string, id: string) =>
      db.doc(`users/${uid}/userNotificationFeed/${id}`)
    const [there, before] = await Promise.all([
      db.getAll(...group.map(({ uid, id }) => at(uid, id))),
      db.getAll(...group.map(({ uid, id, before }) => at(uid, before ?? id)))
    ])
    const batch = db.batch()
    group.forEach(({ uid, before: earlier, news }, i) => {
      if (there[i].exists) return
      const notification = news(earlier !== null && before[i].exists)
      if (!notification) return
      batch.create(there[i].ref, {
        uid,
        notification: {
          ...notification,
          timestamp: Timestamp.now(),
          delivered: false
        },
        createdAt: Timestamp.now()
      })
      told++
    })
    await batch.commit()
  }
  return told
}

/** Tells everyone who got an alert of a match that a person has ruled it out
 * since. Alerts are kept for 60 days (notifications/cleanupNotifications.ts). */
async function correct({ court, carriers, inside }: Omnibus, check: Check) {
  const carrier = carriers.find(({ versions, final }) =>
    [...versions, ...(final ? [final] : [])].some(
      ({ bill }) => bill === check.version
    )
  )
  if (!carrier) return
  const ref = refOfMatch(court, check.bill, check.version)
  const got = await db
    .collectionGroup("userNotificationFeed")
    .where("notification.refs", "array-contains", ref)
    .get()
  if (got.docs.length === 0) return
  const page = inside.find(({ key }) => key === check.bill)
  const name =
    page?.name ||
    (await readWithLater(court, [check.bill])).get(check.bill)?.title ||
    check.bill
  const readers = new Set(got.docs.map(doc => String(doc.get("uid"))))
  const told = await send(
    [...readers].map(uid => ({
      uid,
      id: `carried-wrong-${court}-${check.bill}-${check.version}`,
      before: null,
      news: () =>
        correction(
          court,
          carrier,
          check,
          page ? null : check.bill,
          { name, path: proposalPath(court, check.bill) },
          ref
        )
    }))
  )
  if (told > 0) console.log(`Corrected ${ref} for ${told} followers`)
}
