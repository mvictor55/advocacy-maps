import { chunk } from "lodash"
import { database, RestDocument, Value } from "../issues/histories"

/**
 * Documents read with only the fields asked for, through Firestore's REST
 * API as the issue pages do (issues/histories.ts): a bill's document carries
 * its full text, and a committee's page lists over a thousand of them.
 */

/** Documents to a request. */
const BATCH = 200

/** A field's value as the SDK would give it. */
export function plain(value: Value | undefined): unknown {
  if (value === undefined) return undefined
  if (value.mapValue)
    return Object.fromEntries(
      Object.entries(value.mapValue.fields ?? {}).map(([name, field]) => [
        name,
        plain(field)
      ])
    )
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(plain)
  if (value.integerValue !== undefined) return Number(value.integerValue)
  return value.stringValue ?? value.timestampValue ?? value.booleanValue ?? null
}

const toRecord = <T>(doc: RestDocument) => ({
  id: doc.name.split("/").pop()!,
  ...(plain({ mapValue: { fields: doc.fields } }) as T)
})

async function ask<T>(address: string, body: object, what: string) {
  const res = await fetch(address, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw Error(`Reading ${what}: ${res.status}`)
  return (await res.json()) as T[]
}

/** Documents by their paths, in no particular order. One MAPLE does not have
 * is left out. */
export async function readDocs<T>(paths: string[], fieldPaths: string[]) {
  const { url, path: root } = database()
  const answers = await Promise.all(
    chunk(Array.from(new Set(paths)), BATCH).map(batch =>
      ask<{ found?: RestDocument }>(
        `${url}:batchGet`,
        {
          documents: batch.map(path => `${root}/${path}`),
          mask: { fieldPaths }
        },
        "documents"
      )
    )
  )
  return answers
    .flat()
    .flatMap(({ found }) => (found ? [toRecord<T>(found)] : []))
}

/** The documents of one collection under `parent`, narrowed and ordered as
 * asked. */
export async function queryDocs<T>(
  parent: string,
  collectionId: string,
  fieldPaths: string[],
  rest: object = {}
) {
  const answers = await ask<{ document?: RestDocument }>(
    `${database().url}/${parent}:runQuery`,
    {
      structuredQuery: {
        from: [{ collectionId }],
        select: { fields: fieldPaths.map(fieldPath => ({ fieldPath })) },
        ...rest
      }
    },
    collectionId
  )
  return answers.flatMap(({ document }) =>
    document ? [toRecord<T>(document)] : []
  )
}
