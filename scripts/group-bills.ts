import { readFileSync, writeFileSync } from "fs"
import { join } from "path"
import { readLists } from "../functions/src/shared/sortedBills/lists"
import {
  closeTexts,
  groupBills,
  isProposal,
  peopleIn,
  readApart,
  readsAsOnePerson,
  ToGroup,
  writeSaved
} from "../functions/src/shared/proposals"

/**
 * Compares the text of every bill of a session with every other's, and saves
 * which are one proposal (functions/src/shared/proposals):
 *
 *     yarn group-bills [session] [Firebase project]
 *
 * It reads the bills through Firestore's public REST API, and writes nothing
 * but 194/together.ts. Run it again after a change to 194/apart.txt.
 */

const [court = "194", project = "digital-testimony-dev"] = process.argv.slice(2)
const folder = join(
  __dirname,
  `../functions/src/shared/proposals/${Number(court)}`
)

type Read = {
  name: string
  fields?: {
    city?: { stringValue?: string }
    content?: {
      mapValue?: {
        fields?: Partial<
          Record<
            "Title" | "DocumentText" | "LegislationTypeName",
            { stringValue?: string }
          >
        >
      }
    }
  }
}

const PAGE = 150
/** The session's bills are read in this many runs at once, each from one
 * number to the next. */
const RUNS = ["H1", "H2", "H3", "H4", "H5", "S1", "S2", "S3", "T"]

async function readRun(from: string, to: string): Promise<Read[]> {
  const path = `projects/${project}/databases/(default)/documents/generalCourts/${court}`
  const ref = (id: string) => ({ referenceValue: `${path}/bills/${id}` })
  const read: Read[] = []
  for (let last = from, before = true; ; before = false) {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/${path}:runQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "bills" }],
            select: {
              fields: [
                "city",
                "content.Title",
                "content.DocumentText",
                "content.LegislationTypeName"
              ].map(fieldPath => ({ fieldPath }))
            },
            orderBy: [{ field: { fieldPath: "__name__" } }],
            startAt: { values: [ref(last)], before },
            endAt: { values: [ref(to)], before: true },
            limit: PAGE
          }
        })
      }
    )
    if (!res.ok) throw Error(`Reading bills: ${res.status}`)
    const page = ((await res.json()) as { document?: Read }[]).flatMap(
      ({ document }) => document ?? []
    )
    read.push(...page)
    if (page.length < PAGE) return read
    last = page[page.length - 1].name.split("/").pop()!
  }
}

async function main() {
  // Somebody took each of these for a bill.
  const listed = new Set(readLists(Number(court)).map(({ id }) => id))
  const read = await Promise.all(
    RUNS.slice(1).map((to, i) => readRun(RUNS[i], to))
  )
  const bills = read.flat().flatMap(doc => {
    const field = (name: "Title" | "DocumentText" | "LegislationTypeName") =>
      doc.fields?.content?.mapValue?.fields?.[name]?.stringValue ?? ""
    const title = field("Title")
    const id = doc.name.split("/").pop()!
    if (!listed.has(id) && !isProposal(field("LegislationTypeName"), title))
      return []
    const people = peopleIn(title)
    const bill: ToGroup = {
      id,
      town: doc.fields?.city?.stringValue ?? null,
      people,
      unnamed: people.length === 0 && readsAsOnePerson(title)
    }
    return [{ ...bill, text: field("DocumentText") }]
  })
  console.log(`${bills.length} bills read from ${project}`)

  const pairs = closeTexts(bills)
  const lines = readFileSync(join(folder, "apart.txt"), "utf8").split("\n")
  const apart = lines.flatMap(line => {
    const read = readApart(line)
    return read ? [read.bills] : []
  })
  const proposals = groupBills(bills, pairs, apart)
  writeFileSync(join(folder, "together.ts"), writeSaved(proposals, lines))
  const more = proposals.filter(({ length }) => length > 1)
  console.log(
    `${proposals.length} proposals, ${more.length} of them with more than ` +
      `one bill; the most is ${Math.max(...more.map(p => p.length))}`
  )

  // For a person: bills about somebody the title does not name.
  const known = new Set(bills.map(({ id }) => id))
  for (const id of apart.flat())
    if (!known.has(id)) console.log(`No bill ${id}`)
  const matched = new Set(pairs.flatMap(([a, b]) => [a, b]))
  for (const { id, unnamed } of bills)
    if (unnamed && matched.has(id))
      console.log(
        `${id} matches another bill and is kept apart: it is about one ` +
          "person, and MAPLE can't read the name from its title"
      )
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
