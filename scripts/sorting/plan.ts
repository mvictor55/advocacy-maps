import { writeFileSync } from "fs"
import { join } from "path"
import {
  addProposals,
  byNumber,
  isProposal,
  kindOfBill,
  OTHER_PART,
  placesOfAll,
  readVersions,
  savedProposals,
  ThreadBill
} from "../../functions/src/shared"
import { readLists } from "../../functions/src/shared/sortedBills/lists"
import { readPublic } from "../public-firestore"

/**
 * Which proposals of a session there are to sort by hand, for batches.py:
 *
 *   yarn plan-sorting [session] [Firebase project]
 *
 * One line a proposal: the bill whose text is read, the others with the same
 * text, the issue it is under now, and the earlier proposals it replaced or had
 * attached. Bills about one person, and those that cover many subjects, are left
 * out: they have no sub-issue. It reads the bills through Firestore's public REST
 * API and writes `plan.json` beside the session's batches.
 */
async function main() {
  const [court = "194", project = "digital-testimony-dev"] =
    process.argv.slice(2)
  const session = Number(court)
  const read = await readPublic(project, `generalCourts/${court}/bills`, [
    "content.Title",
    "content.LegislationTypeName",
    "history"
  ])
  type Line = { Action?: string; Date?: string; Branch?: string }
  const listed = new Set(readLists(session).map(({ id }) => id))
  const bills = new Map(
    read
      .filter(
        ({ id, data }) =>
          listed.has(id) ||
          isProposal(
            data.content?.LegislationTypeName ?? "",
            data.content?.Title ?? ""
          )
      )
      .map(({ id, data }): [string, ThreadBill] => {
        const history: Line[] = data.history ?? []
        return [
          id,
          {
            id,
            title: String(data.content?.Title ?? "").trim(),
            actions: history.map(line => line.Action ?? ""),
            dates: history.map(line => line.Date ?? null),
            branches: history.map(line => line.Branch ?? "")
          }
        ]
      })
  )
  await addProposals(session, bills.values())
  const versions = readVersions(bills)
  const { together } = await savedProposals(session)
  const plan = []
  for (const id of [...bills.keys()].sort(byNumber)) {
    if (versions.leadOf(id) !== id) continue
    const own = together.get(id) ?? [id]
    const kinds = await Promise.all(own.map(id => kindOfBill(session, { id })))
    if (kinds.some(Boolean)) continue
    const now = await placesOfAll(
      session,
      own.map(id => ({ id, title: "" }))
    )
    plan.push({
      bill: id,
      bills: own,
      title: bills.get(id)!.title,
      issue: now[0]?.issue ?? null,
      now: now.map(({ part }) => (part === OTHER_PART ? "other" : part)),
      before: versions.earlierOf(id)
    })
  }
  writeFileSync(
    join(__dirname, court, "plan.json"),
    `[\n${plan.map(each => `  ${JSON.stringify(each)}`).join(",\n")}\n]\n`
  )
  const after = plan.filter(({ before }) => before.length > 0).length
  console.log(
    `${plan.length} proposals to sort, ${after} of them replacements or with others attached`
  )
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
