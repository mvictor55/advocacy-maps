import { isEqual } from "lodash"
import { onCall } from "firebase-functions/v2/https"
import type { CallableRequest } from "firebase-functions/v2/https"
import { Array, Boolean, Literal as L, Number, Record, Union } from "runtypes"
import {
  checkAuth,
  checkRequest,
  createdUnlessExists,
  fail,
  Id
} from "../common"
import { billCosignsEnabled, testimonyEmailsEnabled } from "../environment"
import { auth, db, Timestamp } from "../firebase"
import { Testimony } from "../testimony/types"
import { planTestimonyEmails } from "./plan"
import { readPlanInput } from "./store"
import { ApprovedLetter, TestimonyEmail } from "./types"

const ApproveRequest = Record({
  court: Number,
  billId: Id,
  /** The emails the author left on, as they read them. */
  approved: Array(
    Record({
      kind: Union(L("legislators"), L("committee")),
      letter: ApprovedLetter,
      /** The page told the author that the number of co-signers follows. */
      cosignTotal: Boolean
    })
  )
})

/** The refusals the website words for itself, sent as the error's details. */
export type EmailRefusal = { refusal: "off" | "changed" | "noTestimony" }

const refuse = (refusal: EmailRefusal["refusal"], message: string) =>
  fail("failed-precondition", message, { refusal } satisfies EmailRefusal)

/** Without the fields that are there but unset, which a request drops. */
const plain = (o: unknown) => JSON.parse(JSON.stringify(o))

export const cosignTotalId = (testimonyId: string) =>
  `testimony_${testimonyId}_cosigns`

/** Takes the emails an author approved for their published testimony on a
 * bill, to be sent by the job (send.ts). It writes each letter again from
 * what is published now and refuses one that isn't, word for word, what the
 * author read. A version's email has one id, so approving it twice changes
 * nothing. */
export async function approveEmails(
  uid: string,
  email: string,
  { court, billId, approved }: ReturnType<typeof ApproveRequest.check>,
  now = Date.now()
) {
  const pubs = await db
    .collection(`/users/${uid}/publishedTestimony`)
    .where("billId", "==", billId)
    .where("court", "==", court)
    .where("ballotQuestionId", "==", null)
    .where("conferenceId", "==", null)
    .limit(1)
    .get()
  if (pubs.empty)
    throw refuse("noTestimony", `No testimony by ${uid} on ${billId}`)
  const pub = Testimony.checkWithDefaults(pubs.docs[0].data())
  const input = await readPlanInput(pub, email, now, billCosignsEnabled())
  if (!input) throw refuse("noTestimony", `Nothing to email for ${pub.id}`)
  const plan = planTestimonyEmails(input)

  const writes = approved.map(({ kind, letter, cosignTotal }) => {
    const id = `testimony_${pub.id}_v${pub.version}_${kind}`
    const planned = plan[kind]
    return { id, kind, letter, cosignTotal, planned }
  })
  for (const w of writes) {
    // Approved before: the letter now planned would be the updated one.
    if ((await db.doc(`/testimonyEmails/${w.id}`).get()).exists) continue
    if (!w.planned.ready || !isEqual(plain(w.planned.letter), plain(w.letter)))
      throw refuse("changed", `The ${w.kind} email for ${pub.id} has changed`)
  }

  const approvedAt = Timestamp.fromMillis(now)
  for (const { id, kind, letter, cosignTotal, planned } of writes) {
    if (!planned.ready) continue
    const record: TestimonyEmail = {
      kind,
      uid,
      testimonyId: pub.id,
      version: pub.version,
      court,
      billId,
      approvedAt,
      updated: !!input.earlier?.[kind],
      author: input.author,
      letter: plain(letter),
      addresses: planned.addresses,
      memberCodes: "memberCodes" in planned ? planned.memberCodes : [],
      ...("notice" in planned && {
        hearingId: planned.notice.hearingId,
        ...(planned.notice.deadline && {
          deadline: Timestamp.fromMillis(planned.notice.deadline.at)
        })
      }),
      ...(planned.neededBy && {
        neededBy: Timestamp.fromMillis(planned.neededBy)
      }),
      status: "waiting"
    }
    const created = await createdUnlessExists(
      db.doc(`/testimonyEmails/${id}`).create(record)
    )
    const totalAt = "cosignTotalAt" in planned && planned.cosignTotalAt
    if (!created || !totalAt || !cosignTotal) continue
    // One for a piece of testimony, ever. An updated email approved before it
    // goes takes the place of the words it will carry.
    const totalRef = db.doc(`/testimonyEmails/${cosignTotalId(pub.id)}`)
    await db.runTransaction(async t => {
      const now = await t.get(totalRef)
      if (now.exists && now.data()?.status !== "waiting") return
      t.set(totalRef, { ...record, kind: "cosignTotal", updated: false })
    })
  }
}

export const approveTestimonyEmails = onCall(
  async (request: CallableRequest) => {
    const uid = checkAuth(request, true)
    const data = checkRequest(ApproveRequest, request.data)
    if (!testimonyEmailsEnabled())
      throw refuse("off", "MAPLE does not send testimony emails here")
    const user = await auth.getUser(uid)
    if (!user.emailVerified || !user.email)
      throw fail("permission-denied", "You must verify an email address")
    await approveEmails(uid, user.email, data)
  }
)
