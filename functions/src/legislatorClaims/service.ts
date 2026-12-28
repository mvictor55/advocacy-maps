import { createHash, randomBytes, timingSafeEqual } from "crypto"
import { fail } from "../common"
import { resolveRecipients } from "../email/recipients"
import { isProduction } from "../environment"
import { currentGeneralCourt } from "../shared"
import type { Auth, Database } from "../types"
import {
  becomeLegislator,
  legislatorOf,
  recordClaim,
  removeLegislator
} from "./claims"
import type { LegislatorEmail } from "../legislatorMail/types"
import { buildAnswerEmail, buildClaimEmail, LINK_DAYS } from "./message"
import { isSameEmail, isStateHouseEmail } from "./stateHouseEmail"
import type { ClaimStatus, LegislatorClaimRequest } from "./types"

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
/** How long before the link can be emailed again, and how often in all, so an
 * account can't fill a legislator's inbox. */
export const RESEND_AFTER = 10 * MINUTE
export const MAX_SENDS = 5

type Deps = { db: Database; auth: Auth; now: Date }

const requestPath = (uid: string) => `/legislatorClaimRequests/${uid}`

const hash = (secret: string) =>
  createHash("sha256").update(secret).digest("hex")

const matches = (secret: string, secretHash: string) => {
  const a = Buffer.from(hash(secret))
  const b = Buffer.from(secretHash)
  return a.length === b.length && timingSafeEqual(a, b)
}

const siteUrl = () =>
  isProduction() ? "https://mapletestimony.org" : "https://maple-dev.vercel.app"

/** The document that has the email extension send `email`. Outside production
 * it goes to the test address, whoever it was for. */
const emailDocument = (email: LegislatorEmail, address: string, now: Date) => {
  const { to, subjectPrefix } = resolveRecipients([address])
  if (!to.length) throw fail("unavailable", "No address to send the email to")
  return {
    ...email,
    to,
    message: {
      ...email.message,
      subject: subjectPrefix + email.message.subject
    },
    createdAt: now
  }
}

/** Moves a pending legislator account's claim along: gives it the page if it
 * verified the legislator's own address, or else emails that address a link.
 * Safe to call on every visit: a link is only emailed again on `resend`, or
 * once the last one has expired. */
export async function requestClaim(
  { db, auth, now }: Deps,
  uid: string,
  { resend = false }: { resend?: boolean } = {}
): Promise<{ status: ClaimStatus }> {
  const [user, profileSnap] = await Promise.all([
    auth.getUser(uid),
    db.doc(`/profiles/${uid}`).get()
  ])
  const profile = profileSnap.data()
  if (profile?.role === "legislator") return { status: "claimed" }
  if (profile?.role !== "pendingLegislator" || !profile.memberId) {
    throw fail("permission-denied", "This is not a legislator account")
  }
  if (!user.email || !isStateHouseEmail(user.email)) {
    throw fail("permission-denied", "A State House email address is required")
  }
  if (!user.emailVerified) {
    throw fail("failed-precondition", "Verify your email address first")
  }

  const memberId: string = profile.memberId
  const member = await legislatorOf(db, memberId)
  if (!member) return { status: "needsAdmin" }

  if (isSameEmail(member.email, user.email)) {
    const status = await recordClaim(db, {
      memberId,
      uid,
      court: currentGeneralCourt,
      via: "officialEmail",
      requestedBy: profile.fullName
    })
    if (status === "claimed") {
      await becomeLegislator({ db, auth }, { uid, memberId, name: member.name })
    }
    return { status }
  }

  const claim = (await db.doc(`/legislatorClaims/${memberId}`).get()).data()
  if (claim && claim.uid !== uid) return { status: "taken" }
  // Only ever a State House address: the link hands over the page.
  if (!isStateHouseEmail(member.email)) return { status: "needsAdmin" }

  const officialEmail = member.email!
  const secret = randomBytes(32).toString("base64url")
  const requesterName: string = profile.fullName ?? user.email
  const email = buildClaimEmail({
    legislator: member.name,
    requesterName,
    requesterEmail: user.email,
    // After the #, so the secret never reaches a server log or analytics.
    url: `${siteUrl()}/legislator-claim#${uid}.${secret}`
  })
  const request = db.doc(requestPath(uid))
  // In a transaction, so two tabs opened at once don't email two links, the
  // first of which would no longer work.
  return db.runTransaction(async (tx): Promise<{ status: ClaimStatus }> => {
    const last = (await tx.get(request)).data() as
      | LegislatorClaimRequest
      | undefined
    const sameMember = last?.memberId === memberId
    const sends = sameMember ? last.sends : 0
    if (last && sameMember) {
      const isOpen = last.expiresAt.toMillis() > now.getTime()
      if (isOpen && !resend) return { status: "linkSent" }
      if (now.getTime() - last.sentAt.toMillis() < RESEND_AFTER) {
        throw fail("resource-exhausted", "The link was emailed very recently")
      }
      if (sends >= MAX_SENDS) return { status: "needsAdmin" }
    }
    tx.set(request, {
      memberId,
      court: currentGeneralCourt,
      requesterName,
      requesterEmail: user.email,
      secretHash: hash(secret),
      sentAt: now,
      expiresAt: new Date(now.getTime() + LINK_DAYS * DAY),
      sends: sends + 1
    })
    tx.create(
      db.collection("emails").doc(),
      emailDocument(email, officialEmail, now)
    )
    return { status: "linkSent" }
  })
}

export type ClaimLink = {
  legislator: string
  memberId: string
  court: number
  requesterName: string
  requesterEmail: string
  state: "open" | "expired" | "approved" | "declined"
}

/** The request a link belongs to, for whoever holds the link. */
async function openLink({ db, now }: Deps, token: string) {
  const dot = token.lastIndexOf(".")
  const uid = token.slice(0, dot)
  const secret = token.slice(dot + 1)
  const snap =
    dot > 0 && /^[A-Za-z0-9]+$/.test(uid)
      ? await db.doc(requestPath(uid)).get()
      : undefined
  const request = snap?.data() as LegislatorClaimRequest | undefined
  if (!request || !matches(secret, request.secretHash)) {
    throw fail("not-found", "This link isn't valid")
  }
  const state: ClaimLink["state"] =
    request.answer ??
    (request.expiresAt.toMillis() > now.getTime() ? "open" : "expired")
  return { uid, request, state }
}

/** What the link's page shows before anyone answers. Opening the link changes
 * nothing, since mail scanners open links too. */
export async function readClaimLink(
  deps: Deps,
  token: string
): Promise<ClaimLink> {
  const { request, state } = await openLink(deps, token)
  const member = await legislatorOf(deps.db, request.memberId)
  const { memberId, court, requesterName, requesterEmail } = request
  return {
    legislator: member?.name ?? memberId,
    memberId,
    court,
    requesterName,
    requesterEmail,
    state
  }
}

/** The office's answer. Approving again after it was approved finishes what
 * a failed first try left undone; otherwise an answer is final. */
export async function answerClaimLink(
  deps: Deps,
  token: string,
  approve: boolean
): Promise<{ state: "approved" | "declined" | "taken" }> {
  const { db, auth, now } = deps
  const { uid, request, state } = await openLink(deps, token)
  if (state === "expired") {
    throw fail("deadline-exceeded", "This link has expired")
  }
  if (state === "declined" || (state === "approved" && !approve)) {
    throw fail("failed-precondition", "This link was already answered")
  }

  const [user, profile] = await Promise.all([
    auth.getUser(uid),
    db
      .doc(`/profiles/${uid}`)
      .get()
      .then(s => s.data())
  ])
  if (profile?.role === "legislator") return { state: "approved" }
  if (
    profile?.role !== "pendingLegislator" ||
    profile.memberId !== request.memberId
  ) {
    throw fail("failed-precondition", "This request was withdrawn")
  }

  const member = await legislatorOf(db, request.memberId)
  const legislator = member?.name ?? request.memberId
  const answered = (answer: "approved" | "declined") =>
    db.doc(requestPath(uid)).set({ answer, answeredAt: now }, { merge: true })
  const tellRequester = async (approved: boolean) => {
    if (!user.email) return
    const email = buildAnswerEmail({
      legislator,
      requesterName: request.requesterName,
      approved,
      url: approved
        ? `${siteUrl()}/legislators/${request.court}/${request.memberId}`
        : `${siteUrl()}/edit-profile`
    })
    await db
      .collection("emails")
      .doc()
      .set(emailDocument(email, user.email, now))
  }

  if (!approve) {
    await answered("declined")
    await removeLegislator({ db, auth }, uid, { keepRequest: true })
    await tellRequester(false)
    return { state: "declined" }
  }

  if (!user.emailVerified || !isStateHouseEmail(user.email)) {
    throw fail("failed-precondition", "The account's address isn't verified")
  }
  const status = await recordClaim(db, {
    memberId: request.memberId,
    uid,
    court: request.court,
    via: "emailedLink",
    requestedBy: request.requesterName
  })
  if (status === "taken") return { state: "taken" }
  await answered("approved")
  await becomeLegislator(
    { db, auth },
    {
      uid,
      memberId: request.memberId,
      name: member?.name ?? request.requesterName
    }
  )
  await tellRequester(true)
  return { state: "approved" }
}
