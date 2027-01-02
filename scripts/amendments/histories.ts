import { existsSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import type { HistoryLine } from "../../functions/src/shared/amendments/history"

const ROOT =
  "projects/digital-testimony-dev/databases/(default)/documents/generalCourts"

/**
 * The history of every bill of a session, from MAPLE's test database through
 * Firestore's public REST API. It is kept in the folder, so that a second run
 * doesn't read it again.
 */
export async function readHistories(
  court: number,
  folder: string
): Promise<Map<string, HistoryLine[]>> {
  const path = join(folder, `histories-${court}.json`)
  if (existsSync(path)) return new Map(JSON.parse(readFileSync(path, "utf8")))
  const found = new Map<string, HistoryLine[]>()
  const of = (op: string, id: string) => ({
    fieldFilter: {
      field: { fieldPath: "__name__" },
      op,
      value: { referenceValue: `${ROOT}/${court}/bills/${id}` }
    }
  })
  const left = ["H", "S"].flatMap(chamber =>
    Array.from({ length: 99 }, (_, i) => `${chamber}${i + 1}`)
  )
  const read = async (id: string) => {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/${ROOT}/${court}:runQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "bills" }],
            select: { fields: [{ fieldPath: "history" }] },
            where: {
              compositeFilter: {
                op: "AND",
                filters:
                  id.length === 2
                    ? [of("EQUAL", id)]
                    : [
                        of("GREATER_THAN_OR_EQUAL", id),
                        of("LESS_THAN", `${id}\uf8ff`)
                      ]
              }
            }
          }
        })
      }
    )
    if (!res.ok) throw Error(`Reading histories: ${res.status}`)
    for (const { document } of (await res.json()) as any[]) {
      if (!document) continue
      const lines = document.fields?.history?.arrayValue?.values ?? []
      found.set(
        document.name.split("/").pop(),
        lines.map(({ mapValue: { fields } }: any) => ({
          Date: fields.Date?.stringValue ?? null,
          Branch: fields.Branch?.stringValue ?? "",
          Action: fields.Action?.stringValue ?? ""
        }))
      )
    }
  }
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      for (let id = left.shift(); id; id = left.shift()) await read(id)
    })
  )
  writeFileSync(path, JSON.stringify([...found]))
  return found
}
