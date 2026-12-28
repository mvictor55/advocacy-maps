import type { Auth, Database } from "../types"

/* A small in-memory stand-in for the parts of Firestore and Auth these
   functions use, for their tests. */

type Data = { [field: string]: any }

const merged = (old: Data | undefined, data: Data, merge?: boolean) =>
  Object.fromEntries(
    Object.entries(merge ? { ...old, ...data } : data).map(([k, v]) => [
      k,
      // As Firestore returns them.
      v instanceof Date ? { toMillis: () => v.getTime() } : v
    ])
  )

export function fakeAdmin(docs: { [path: string]: Data } = {}) {
  const store = new Map(Object.entries(docs))
  const users = new Map<string, Data>()
  let next = 0

  const doc = (path: string) => ({
    path,
    get: async () => ({
      exists: store.has(path),
      data: () => store.get(path)
    }),
    set: async (data: Data, options?: { merge?: boolean }) => {
      store.set(path, merged(store.get(path), data, options?.merge))
    },
    delete: async () => {
      store.delete(path)
    }
  })
  type Ref = ReturnType<typeof doc>
  // Applied as they are called: enough for one caller at a time.
  const writer = {
    get: (ref: Ref) => ref.get(),
    set: (ref: Ref, data: Data) => void ref.set(data),
    create: (ref: Ref, data: Data) => void ref.set(data),
    delete: (ref: Ref) => void ref.delete()
  }
  const db = {
    doc,
    collection: (path: string) => ({
      doc: () => doc(`${path}/${next++}`),
      // The published testimony setRole looks through.
      select: () => ({ get: async () => ({ docs: [] }) })
    }),
    runTransaction: (run: (tx: typeof writer) => Promise<unknown>) =>
      run(writer),
    bulkWriter: () => ({ close: async () => {} })
  }
  const auth = {
    getUser: async (uid: string) => ({ uid, ...users.get(uid) }),
    setCustomUserClaims: async (uid: string, customClaims: Data) => {
      users.set(uid, { ...users.get(uid), customClaims })
    }
  }
  return {
    db: db as unknown as Database,
    auth: auth as unknown as Auth,
    get: (path: string) => store.get(path),
    emails: () =>
      [...store.entries()]
        .filter(([path]) => path.startsWith("emails/"))
        .map(([, data]) => data),
    addUser: (uid: string, user: Data) => users.set(uid, user),
    role: (uid: string) => users.get(uid)?.customClaims?.role
  }
}
