/** A small stand-in for Firestore: documents by path, and the few ways the
 * followers' jobs read and write them. For the tests alone:
 *
 *   jest.mock("../firebase", () => require("./firestore.fixture").firebase)
 */
export const store = new Map<string, any>()

/** When a document was made, for those where it matters. */
export const made = new Map<string, string>()

const pick = (data: any, path: string) =>
  path.split(".").reduce((at, key) => at?.[key], data)
const ref = (path: string) => ({ path, id: path.split("/").pop() })
const snap = (path: string) => ({
  id: path.split("/").pop(),
  ref: ref(path),
  exists: store.has(path),
  createTime: { toMillis: () => Date.parse(made.get(path) ?? "2025-01-02") },
  data: () => store.get(path),
  get: (field: string) => pick(store.get(path), field)
})
const query = (paths: () => string[]) => {
  const q: any = {
    where: (field: string, op: string, value: any) =>
      query(() =>
        paths().filter(path => {
          const own = pick(store.get(path), field)
          if (op === "in") return value.includes(own)
          if (op === "array-contains") return !!own?.includes(value)
          return op === ">=" ? own >= value : own < value
        })
      ),
    select: () => q,
    get: async () => ({ docs: paths().map(snap) })
  }
  return q
}
const keys = () => [...store.keys()]
let added = 0

export const firebase = {
  Timestamp: { now: () => "now" },
  db: {
    doc: ref,
    // The last argument can be which fields to read.
    getAll: async (...refs: { path?: string }[]) =>
      refs.flatMap(r => (r.path ? [snap(r.path)] : [])),
    collectionGroup: (name: string) =>
      query(() => keys().filter(k => k.split("/").at(-2) === name)),
    collection: (path: string) => ({
      ...query(() =>
        keys().filter(k => k.split("/").slice(0, -1).join("/") === path)
      ),
      doc: (id?: string) => ref(`${path}/${id ?? `new${added++}`}`)
    }),
    batch: () => {
      const writes: (() => void)[] = []
      const set = (r: any, data: any) =>
        writes.push(() => store.set(r.path, data))
      return {
        set,
        create: set,
        update: (r: any, data: any) =>
          writes.push(() => {
            if (!store.has(r.path)) throw new Error("NOT_FOUND")
            store.set(r.path, { ...store.get(r.path), ...data })
          }),
        delete: (r: any) => writes.push(() => store.delete(r.path)),
        commit: async () => writes.forEach(write => write())
      }
    }
  }
}

/** Where someone's records of what they follow are. */
export const subs = (uid: string) => `users/${uid}/activeTopicSubscriptions`

/** The notices someone got. */
export const feed = (uid: string) =>
  [...store.entries()]
    .filter(([path]) => path.startsWith(`users/${uid}/userNotificationFeed/`))
    .map(([, doc]) => doc.notification)

export const followBill = (uid: string, court: number, billId: string) =>
  store.set(`${subs(uid)}/bill-${court}-${billId}`, {
    topicName: `bill-${court}-${billId}`,
    uid,
    billLookup: { billId, court },
    type: "bill"
  })
