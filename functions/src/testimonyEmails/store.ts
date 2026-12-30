import { nameOf } from "../shared/names"
import type { Hearing } from "../events/types"
import { db } from "../firebase"
import type { Testimony } from "../testimony/types"
import { BillPosition } from "../testimony/types"
import {
  authorName,
  noticeOf,
  PlanHearing,
  PlanInput,
  PlanMember
} from "./plan"
import { NotSentReason, TestimonyEmail } from "./types"

/** The hearings with these ids, as the plan reads them. */
export async function readHearings(ids: string[]): Promise<PlanHearing[]> {
  if (!ids.length) return []
  const docs = await db.getAll(...ids.map(id => db.doc(`/events/${id}`)))
  return docs
    .filter(d => d.exists)
    .map(d => {
      const { content, startsAt, notice } = d.data() as Hearing
      return {
        id: d.id,
        startsAt: startsAt.toMillis(),
        status: content.Status,
        committee: content.Name ?? undefined,
        committeeCode: content.HearingHost?.CommitteeCode ?? undefined,
        notice: noticeOf({ notice, content })
      }
    })
}

async function readMember(
  court: number,
  id: string | undefined,
  recordedDistrict: string | undefined
): Promise<PlanMember | undefined> {
  if (!id) return undefined
  const snap = await db.doc(`/generalCourts/${court}/members/${id}`).get()
  const content = snap.data()?.content
  if (!content?.Name) return undefined
  return {
    memberCode: id,
    name: content.Name,
    district: content.District ?? recordedDistrict ?? "",
    email: content.EmailAddress?.trim() || undefined
  }
}

/** The emails there are on one piece of testimony. */
export async function emailsOf(testimonyId: string) {
  const snap = await db
    .collection("/testimonyEmails")
    .where("testimonyId", "==", testimonyId)
    .get()
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as TestimonyEmail) }))
}

/** Records that a waiting email won't be sent. One handed to the mail service
 * in the meantime stays as it is. */
export const markNotSent = (id: string, reason: NotSentReason) =>
  db.runTransaction(async t => {
    const ref = db.doc(`/testimonyEmails/${id}`)
    const now = (await t.get(ref)).data() as TestimonyEmail | undefined
    if (now?.status === "waiting") t.update(ref, { status: "notSent", reason })
  })

/** Why a waiting email mustn't go, by the testimony as it is published now:
 * its author approved it for the words it was written from. */
export const whyNotNow = (
  { version }: Pick<TestimonyEmail, "version">,
  published: Pick<Testimony, "version"> | undefined
): NotSentReason | undefined =>
  !published
    ? "withdrawn"
    : published.version !== version
    ? "edited"
    : undefined

/** Whether these people have an email. One that still waits is not sent once
 * the testimony is edited, so it doesn't make the next an update. */
export const hasGone = ({ status }: Pick<TestimonyEmail, "status">) =>
  status === "queued" || status === "sent"

/** What the plan needs about published testimony on a bill, or undefined
 * where there is no such bill, or it is not testimony on a bill alone. */
export async function readPlanInput(
  pub: Testimony,
  email: string,
  now: number
): Promise<PlanInput | undefined> {
  if (pub.ballotQuestionId || pub.conferenceId) return undefined
  if (!BillPosition.guard(pub.position)) return undefined
  const [billSnap, representative, senator, earlier, parentSnap] =
    await Promise.all([
      db.doc(`/generalCourts/${pub.court}/bills/${pub.billId}`).get(),
      readMember(pub.court, pub.representativeId, pub.representativeDistrict),
      readMember(pub.court, pub.senatorId, pub.senatorDistrict),
      emailsOf(pub.id),
      pub.cosignOfId && pub.cosignOfAuthorUid
        ? db
            .doc(
              `/users/${pub.cosignOfAuthorUid}/publishedTestimony/${pub.cosignOfId}`
            )
            .get()
        : undefined
    ])
  const bill = billSnap.data()
  const parent = parentSnap?.data() as Testimony | undefined
  if (!bill || (pub.cosignOfId && !parent)) return undefined
  return {
    now,
    authorUid: pub.authorUid,
    author: authorName(pub.fullName),
    email,
    bill: {
      court: pub.court,
      id: pub.billId,
      title: bill.content.Title,
      committeeCode: bill.currentCommittee?.id
    },
    position: pub.position,
    content: pub.content,
    hasAttachment: !!pub.attachmentId,
    ...(parent && {
      cosign: { author: nameOf(parent), content: parent.content }
    }),
    representative,
    senator,
    hearings: await readHearings(bill.hearingIds ?? []),
    earlier: {
      legislators: earlier.some(e => e.kind === "legislators" && hasGone(e)),
      committee: earlier.some(e => e.kind === "committee" && hasGone(e))
    }
  }
}
