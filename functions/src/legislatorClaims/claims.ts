import { setRole } from "../auth/setRole"
import { currentGeneralCourt } from "../shared"
import type { Auth, Database } from "../types"
import type { ClaimedVia } from "./types"

/* The database and auth are passed in, so the website's API routes can use
   these with their own admin app. */
type Admin = { db: Database; auth: Auth }

const claimPath = (memberId: string) => `/legislatorClaims/${memberId}`

/** The current session's record of a legislator, or undefined. */
export async function legislatorOf(db: Database, memberId: string) {
  const content = (
    await db
      .doc(`/generalCourts/${currentGeneralCourt}/members/${memberId}`)
      .get()
  ).data()?.content
  return content?.Name
    ? {
        name: content.Name as string,
        email: (content.EmailAddress ?? "").trim() as string
      }
    : undefined
}

/** Gives `uid` the legislator's page, unless another account has it. Safe to
 * repeat: an account that already has it keeps it. */
export async function recordClaim(
  db: Database,
  claim: {
    memberId: string
    uid: string
    court: number
    via: ClaimedVia
    requestedBy?: string
  }
): Promise<"claimed" | "taken"> {
  const { memberId, requestedBy, ...rest } = claim
  const ref = db.doc(claimPath(memberId))
  return db.runTransaction(async tx => {
    const existing = await tx.get(ref)
    if (existing.exists) {
      return existing.data()?.uid === claim.uid ? "claimed" : "taken"
    }
    tx.set(ref, {
      ...rest,
      ...(requestedBy ? { requestedBy } : {}),
      claimedAt: new Date()
    })
    return "claimed"
  })
}

/** Makes the account the legislator's: the profile takes the legislator's name
 * and becomes public, and the account can post as them. Call only once the
 * claim is recorded. */
export async function becomeLegislator(
  { db, auth }: Admin,
  { uid, memberId, name }: { uid: string; memberId: string; name: string }
) {
  // The name first, since setRole puts the profile's name on its testimony.
  await db.doc(`/profiles/${uid}`).set({ fullName: name }, { merge: true })
  await setRole({ role: "legislator", auth, db, uid, newProfile: { memberId } })
}

/** Turns a pending or approved legislator account back into an ordinary,
 * private one, and frees the page if the account had it. The account gets its
 * own name back in place of the legislator's, on its testimony too.
 * `keepRequest` leaves the emailed link's record, so its page can still say
 * how it was answered. */
export async function removeLegislator(
  { db, auth }: Admin,
  uid: string,
  { keepRequest = false }: { keepRequest?: boolean } = {}
) {
  const profile = db.doc(`/profiles/${uid}`)
  const memberId: string | undefined = (await profile.get()).data()?.memberId
  let ownName: string | undefined
  if (memberId) {
    const ref = db.doc(claimPath(memberId))
    ownName = await db.runTransaction(async tx => {
      const claim = (await tx.get(ref)).data()
      if (claim?.uid !== uid) return undefined
      tx.delete(ref)
      return (claim?.requestedBy as string | undefined) ?? "Anonymous"
    })
  }
  if (!keepRequest) await db.doc(`/legislatorClaimRequests/${uid}`).delete()
  await profile.set(
    {
      memberId: null,
      public: false,
      ...(ownName ? { fullName: ownName } : {})
    },
    { merge: true }
  )
  await setRole({ role: "user", auth, db, uid })
}
