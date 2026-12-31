/** A field as Firestore's REST API writes it; only the kinds read here. */
type Value = {
  stringValue?: string
  integerValue?: string
  booleanValue?: boolean
  mapValue?: { fields?: Record<string, Value> }
  arrayValue?: { values?: Value[] }
}

/** A document's id and its fields, as they are in the database. */
export type PublicDocument = { id: string; data: Record<string, any> }

const plain = (value: Value): any =>
  value.mapValue
    ? fields(value.mapValue.fields)
    : value.arrayValue
    ? (value.arrayValue.values ?? []).map(plain)
    : value.integerValue
    ? Number(value.integerValue)
    : value.booleanValue ?? value.stringValue ?? null
const fields = (of: Record<string, Value> = {}): Record<string, any> =>
  Object.fromEntries(
    Object.entries(of).map(([name, value]) => [name, plain(value)])
  )

/** The most documents to a request. */
const PAGE = 300

/**
 * Every document of a public collection, such as generalCourts/195/bills, with
 * some of its fields. It goes through Firestore's REST API, which answers
 * without a sign-in, so a script that uses it can write nothing.
 */
export async function readPublic(
  project: string,
  collection: string,
  only: string[]
): Promise<PublicDocument[]> {
  const root = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
  const read: PublicDocument[] = []
  for (let token = ""; ; ) {
    const query = new URLSearchParams({ pageSize: String(PAGE) })
    if (token) query.set("pageToken", token)
    only.forEach(path => query.append("mask.fieldPaths", path))
    const res = await fetch(`${root}/${collection}?${query}`)
    if (!res.ok) throw Error(`Reading ${collection}: ${res.status}`)
    const page = (await res.json()) as {
      documents?: { name: string; fields?: Record<string, Value> }[]
      nextPageToken?: string
    }
    for (const doc of page.documents ?? [])
      read.push({ id: doc.name.split("/").pop()!, data: fields(doc.fields) })
    if (!page.nextPageToken) return read
    token = page.nextPageToken
  }
}
