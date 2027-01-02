import { existsSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"

const ROOT =
  "projects/digital-testimony-dev/databases/(default)/documents/generalCourts"

export type BillText = { id: string; title: string; type: string; text: string }

/** Runs a job over a list, a few at a time. */
async function each<T>(
  list: T[],
  many: number,
  job: (one: T) => Promise<void>
) {
  const left = [...list]
  await Promise.all(
    Array.from({ length: many }, async () => {
      for (let one = left.shift(); one !== undefined; one = left.shift())
        await job(one)
    })
  )
}

/** Every bill of a session with its text, through Firestore's public REST
 * API. The numbers run to a few thousand in each chamber; a page starts at each
 * hundred of the ids, which are in the order of text. */
async function readAll(court: number): Promise<BillText[]> {
  const bills: BillText[] = []
  const ids = (from: number, to: number) =>
    ["H", "S"].flatMap(chamber =>
      Array.from({ length: to - from }, (_, i) => `${chamber}${i + from}`)
    )
  const of = (op: string, id: string) => ({
    fieldFilter: {
      field: { fieldPath: "__name__" },
      op,
      value: { referenceValue: `${ROOT}/${court}/bills/${id}` }
    }
  })
  const fields = ["Title", "LegislationTypeName", "DocumentText"]
  const query = async (filters: object[]) => {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/${ROOT}/${court}:runQuery`,
      {
        method: "POST",
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "bills" }],
            select: {
              fields: fields.map(field => ({ fieldPath: `content.${field}` }))
            },
            where: { compositeFilter: { op: "AND", filters } }
          }
        })
      }
    )
    if (!res.ok) throw Error(`Reading bills: ${res.status}`)
    for (const { document } of (await res.json()) as any[]) {
      if (!document) continue
      const content = document.fields?.content?.mapValue?.fields ?? {}
      const [title, type, text] = fields.map(
        field => (content[field]?.stringValue as string | undefined) ?? ""
      )
      bills.push({ id: document.name.split("/").pop(), title, type, text })
    }
  }
  await each(ids(1, 10), 12, id => query([of("EQUAL", id)]))
  await each(ids(10, 100), 12, id =>
    query([of("GREATER_THAN_OR_EQUAL", id), of("LESS_THAN", `${id}\uf8ff`)])
  )
  return bills
}

/** The same, kept in a folder so that a second run doesn't read them again. */
export async function readBills(
  folder: string,
  court: number
): Promise<BillText[]> {
  const path = join(folder, `bills-${court}.json`)
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"))
  const bills = await readAll(court)
  writeFileSync(path, JSON.stringify(bills))
  return bills
}
