import { chunk } from "lodash"
import { z } from "zod"
import { placeSession } from "../../functions/src/billIssues/placeSession"
import {
  FIRST_PLACED,
  readBills,
  readHearings
} from "../../functions/src/billIssues/updateBillIssues"
import {
  currentGeneralCourt,
  goesBySubIssues,
  ISSUES,
  OTHER_PART,
  PRIOR_COURT,
  sortedByNumber,
  subIssuesOf
} from "../../functions/src/shared"
import { readLists } from "../../functions/src/shared/sortedBills/lists"
import {
  SuggestedPlace,
  suggestPlaces
} from "../../functions/src/subIssues/suggestPlaces"
import { ArgsError, parseArgs } from "./args"
import { Context, Script } from "./types"

const keys = ISSUES.map(issue => issue.key)

const Args = z.object({
  issue: z.string().refine(key => (keys as string[]).includes(key), {
    message: `must be one of ${keys.join(", ")}`
  }),
  court: z.coerce.number().int().min(FIRST_PLACED).default(currentGeneralCourt)
})

const sponsorsOf = async (db: Context["db"], court: number, ids: string[]) => {
  const sponsors = new Map<string, string>()
  for (const group of chunk(ids, 100)) {
    const docs = await db.getAll(
      ...group.map(id => db.doc(`generalCourts/${court}/bills/${id}`)),
      { fieldMask: ["content.PrimarySponsor.Id"] }
    )
    docs.forEach((doc, i) => {
      const sponsor = doc.get("content.PrimarySponsor.Id")
      if (sponsor) sponsors.set(group[i], sponsor)
    })
  }
  return sponsors
}

/**
 * The list for whoever sorts an issue's bills: each bill nobody has sorted,
 * with a place to consider and the reason for it
 * (functions/src/subIssues/suggestPlaces.ts). It only suggests. A person reads
 * the bill and decides, by the rules in docs/sorting-rules.md.
 *
 * It reads, and never writes.
 *
 *   yarn firebase-admin run-script listUnsortedBills --env dev --issue housing
 *   yarn firebase-admin run-script listUnsortedBills --env dev --issue energy --court 195
 */
export const script: Script = async ({ args, db }) => {
  const { issue, court } = parseArgs(Args, args)
  if (!goesBySubIssues(court))
    throw new ArgsError([
      {
        code: "custom",
        path: ["issue"],
        message: `${issue} goes by its hearings in session ${court}, so it has no bills to sort`
      }
    ])

  const [bills, hearings] = await Promise.all([
    readBills(court),
    readHearings()
  ])
  const places = await placeSession(court, bills, hearings)
  const placed = new Map<string, number>()
  const { many, person } = await sortedByNumber(court)
  const unsorted = bills.filter(({ id }) => {
    if (many.has(id) || person.has(id)) return false
    const all = places.get(id) ?? []
    const [own] = all.filter(place => place.issue === issue)
    if (!own) return false
    if (own.part !== null) placed.set(id, own.part)
    // A bill with a sub-issue of another issue has been sorted.
    return all.every(({ part }) => part === null)
  })

  // Nothing came before the first session whose bills were sorted.
  const last =
    court > PRIOR_COURT
      ? readLists(PRIOR_COURT).flatMap(({ id, title, place }) =>
          place?.issue === issue ? [{ id, title, part: place.part }] : []
        )
      : []
  const [sponsors, before] = await Promise.all([
    sponsorsOf(
      db,
      court,
      unsorted.map(b => b.id)
    ),
    sponsorsOf(
      db,
      PRIOR_COURT,
      last.map(b => b.id)
    )
  ])
  const ids = new Set(bills.map(bill => bill.id))
  const suggested = suggestPlaces(
    unsorted.map(bill => ({ ...bill, sponsor: sponsors.get(bill.id) })),
    {
      last: last.map(bill => ({ ...bill, sponsor: before.get(bill.id) })),
      placed,
      // Bill numbers begin again each session, so only hearings of this one.
      hearings: hearings.filter(
        ({ host, bills }) =>
          host?.GeneralCourtNumber === court && bills.some(b => ids.has(b.id))
      )
    }
  )

  const names = new Map<number, string>(
    subIssuesOf(issue).map(({ id, name }) => [id, name])
  )
  const reason = ({ because }: SuggestedPlace) =>
    "hearing" in because
      ? `${because.there} of the ${because.of} bills sorted so far from hearing ${because.hearing} are there`
      : `last session's ${because.sponsorsBill} has the same sponsor, "${because.title}"`
  const other = [...placed.values()].filter(part => part === OTHER_PART).length

  console.log(
    `${issue}, session ${court}: ${placed.size} bills have a place ` +
      `(${other} of them under "Other"), ${unsorted.length} are not sorted yet`
  )
  if (unsorted.length === 0) return
  console.log("\nThe sub-issues, with the number to sort by:")
  names.forEach((name, id) => console.log(`  ${id} ${name}`))
  console.log("  other, where it fits none of them\n")
  for (const { id, title } of unsorted) {
    console.log(`${id} ${title}`)
    const places = suggested.get(id) ?? []
    for (const place of places)
      console.log(
        `  maybe ${place.part} ${names.get(place.part) ?? ""}: ${reason(place)}`
      )
    if (places.length === 0) console.log("  no suggestion")
  }
  console.log(
    `\nThese are only suggestions. Read each bill, then add a line for it to ` +
      `functions/src/shared/sortedBills/${court}/${issue}.txt and run ` +
      `yarn index-sorted-bills (docs/issue-pages.md says how)`
  )
}
