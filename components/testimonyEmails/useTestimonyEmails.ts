import { useMemo, useState } from "react"
import { useAsync } from "react-async-hook"
import { useAuth } from "components/auth"
import { getBill, getMember, Testimony, useProfile } from "components/db"
import { loadDoc } from "components/db/common"
import { loadCosignParent } from "components/testimony/cosign/loadCosignParent"
import { nameOf } from "functions/src/shared/names"
import {
  authorName,
  EmailKind,
  EmailPlan,
  noticeOf,
  PlanHearing,
  PlanMember,
  planTestimonyEmails
} from "functions/src/testimonyEmails/plan"
import type { BillPosition } from "functions/src/testimony/types"
import { approveTestimonyEmails, useEmailRecords } from "./records"
import { useSending } from "./sending"

/** Every event a hearing's document can hold, as the plan reads it. */
async function readHearing(id: string): Promise<PlanHearing | undefined> {
  const data = await loadDoc(`events/${id}`)
  if (!data?.content || !data.startsAt) return undefined
  return {
    id,
    startsAt: data.startsAt.toMillis(),
    status: data.content.Status,
    committee: data.content.Name ?? undefined,
    committeeCode: data.content.HearingHost?.CommitteeCode ?? undefined,
    notice: noticeOf({ notice: data.notice, content: data.content })
  }
}

async function readBill(court: number, id: string) {
  const bill = await getBill(court, id)
  if (!bill) return undefined
  const hearings = await Promise.all((bill.hearingIds ?? []).map(readHearing))
  return {
    title: bill.content.Title,
    committeeCode: bill.currentCommittee?.id,
    hearings: hearings.filter((h): h is PlanHearing => !!h)
  }
}

type Held = { id?: string; district?: string }

async function readMember(
  court: number,
  { id, district }: Held
): Promise<PlanMember | undefined> {
  const content = await getMember(court, id)
  if (!id || !content?.Name) return undefined
  return {
    memberCode: id,
    name: content.Name,
    district: content.District ?? district ?? "",
    email: content.EmailAddress?.trim() || undefined
  }
}

/** The testimony the emails are written from. */
export type Emailed = {
  court: number
  billId: string
  position?: BillPosition
  content: string
  hasAttachment?: boolean
  /** The testimony a co-sign signs. */
  cosigns?: { id: string; authorUid: string }
  /** Testimony published before. */
  publication?: Pick<
    Testimony,
    | "id"
    | "version"
    | "fullName"
    | "representativeId"
    | "representativeDistrict"
    | "senatorId"
    | "senatorDistrict"
  >
  /** What is written here is what is published, not a change to it. */
  published?: boolean
}

export type TestimonyEmails = ReturnType<typeof useTestimonyEmails>

/** Which emails MAPLE can send for testimony on a bill, whether each is on,
 * and the way to approve those that are. Reads nothing while `emailed` is
 * unset or MAPLE sends no testimony here. */
export function useTestimonyEmails(emailed?: Emailed) {
  const sending = useSending()
  const { user } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const e = sending === "off" ? undefined : emailed
  const pub = e?.publication
  // What is published is signed as it was published. Anything else is signed
  // as the profile stands, which is what publishing records.
  const signed = e?.published && pub ? pub : undefined
  const rep: Held = signed
    ? { id: signed.representativeId, district: signed.representativeDistrict }
    : profile?.representative ?? {}
  const sen: Held = signed
    ? { id: signed.senatorId, district: signed.senatorDistrict }
    : profile?.senator ?? {}
  const author = signed ? signed.fullName : profile?.fullName

  const bill = useAsync(
    async (court?: number, id?: string) =>
      court && id ? readBill(court, id) : undefined,
    [e?.court, e?.billId]
  )
  const members = useAsync(
    async (court?: number, repId?: string, senId?: string) =>
      court
        ? Promise.all([
            readMember(court, { ...rep, id: repId }),
            readMember(court, { ...sen, id: senId })
          ])
        : undefined,
    [e?.court, rep.id, sen.id]
  )
  const parent = useAsync(
    async (uid?: string, id?: string) =>
      uid && id ? loadCosignParent(uid, id) : undefined,
    [e?.cosigns?.authorUid, e?.cosigns?.id]
  )
  // No records are written where nothing is sent.
  const { records, failed: recordsFailed } = useEmailRecords(
    sending === "on" ? pub?.id : undefined
  )

  const verified = !!user?.email && user.emailVerified
  const failed = bill.error || members.error || parent.error || recordsFailed
  const loading =
    bill.loading ||
    members.loading ||
    parent.loading ||
    (!signed && profileLoading) ||
    !records

  const plan: EmailPlan | undefined = useMemo(() => {
    if (!e?.position || !user?.email || !verified || loading || failed)
      return undefined
    if (!bill.result || (e.cosigns && !parent.result)) return undefined
    // One that still waits isn't sent once the testimony is edited, so it
    // doesn't make the next an update. The server says the same (`hasGone`).
    const hasGone = (kind: EmailKind) =>
      records!.some(
        r => r.kind === kind && (r.status === "queued" || r.status === "sent")
      )
    const { hearings, ...about } = bill.result
    return planTestimonyEmails({
      now: Date.now(),
      authorUid: user.uid,
      author: authorName(author),
      email: user.email,
      bill: { court: e.court, id: e.billId, ...about },
      position: e.position,
      content: e.content,
      hasAttachment: e.hasAttachment,
      ...(parent.result && {
        cosign: {
          author: nameOf(parent.result),
          content: parent.result.content
        }
      }),
      representative: members.result?.[0],
      senator: members.result?.[1],
      hearings,
      earlier: {
        legislators: hasGone("legislators"),
        committee: hasGone("committee")
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    e?.court,
    e?.billId,
    e?.position,
    e?.content,
    e?.hasAttachment,
    author,
    user,
    verified,
    loading,
    failed,
    bill.result,
    members.result,
    parent.result,
    records
  ])

  // On to begin with for testimony not yet published. Once it has been, its
  // author turns on what they want sent.
  const [picked, setPicked] = useState<Partial<Record<EmailKind, boolean>>>({})
  const version = pub?.version
  const asked = (kind: EmailKind) =>
    !!e?.published &&
    !!records?.some(r => r.kind === kind && r.version === version)
  const isOn = (kind: EmailKind) =>
    !!plan?.[kind].ready && !asked(kind) && (picked[kind] ?? !pub)
  const on = (["legislators", "committee"] as const).filter(isOn)

  const [refused, setRefused] = useState(false)
  const approve = async () => {
    if (sending !== "on" || !e || !on.length) return
    setRefused(false)
    try {
      await approveTestimonyEmails({
        court: e.court,
        billId: e.billId,
        approved: on.flatMap(kind => {
          const email = plan![kind]
          return email.ready ? [{ kind, letter: email.letter }] : []
        })
      })
      setPicked({})
    } catch (err) {
      // The testimony itself is published either way. What was read may have
      // changed since, so it is read again for the author to look at.
      console.error("Testimony emails were not taken", err)
      setRefused(true)
      setPicked({})
      void bill.execute(e.court, e.billId)
      void members.execute(e.court, rep.id, sen.id)
    }
  }

  return {
    sending,
    loading,
    failed: !!failed,
    unverified: !!user && !verified,
    plan,
    records: records ?? [],
    /** An email approved for what is published still waits, and publishing
     * this change to it means it isn't sent. */
    replacing:
      !!pub &&
      !e?.published &&
      !!records?.some(r => r.status === "waiting" && r.version === version),
    /** An email of this kind on what is published was approved. */
    asked,
    isOn,
    on,
    setOn: (kind: EmailKind, on: boolean) =>
      setPicked(p => ({ ...p, [kind]: on })),
    /** Approves the emails that are on, as they show. It never throws: the
     * testimony is published either way. */
    approve,
    refused
  }
}
