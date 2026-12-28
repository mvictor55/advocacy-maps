import { doc, getDoc } from "firebase/firestore"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { Bill, getBill } from "../db/bills"
import { firestore } from "../firebase"
import { Internal } from "../links"
import { query } from "../getStarted/hearings"
import { issueHref } from "./catalog"
import {
  HeardAt,
  hostCommittee,
  issueOfBill,
  ThreadPointer,
  threadOfBill
} from "./threadOfBill"

const Card = styled.p`
  margin: 0.75rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-md);

  a {
    font-weight: 700;
  }
`

/** The committee that held a hearing, from the hearing's own record; none
 * for a hearing of another session than the bill's. */
async function committeeOf(court: number, eventId: number) {
  const snap = await getDoc(doc(firestore, "events", `hearing-${eventId}`))
  if (!snap.exists()) return undefined
  return hostCommittee(court, snap.data()?.content?.HearingHost)
}

/** The hearings of a session with a bill on their agenda, as the hearings
 * search has them, earliest first; none where it can't be asked. */
async function heardAt(court: number, billId: string): Promise<HeardAt[]> {
  // A bill's id as MAPLE writes it, as the thread's own address requires.
  if (!/^[A-Za-z]+\d+$/.test(billId)) return []
  const [result] = await query<{ eventId: number; committeeCode?: string }>([
    {
      collection: "hearings",
      q: "*",
      filter_by: `court:=${court} && billNumbers:=${billId}`,
      sort_by: "startsAt:asc",
      per_page: 10,
      include_fields: "eventId,committeeCode"
    }
  ]).catch(() => [undefined])
  return (result?.hits ?? []).map(({ document }) => ({
    eventId: document.eventId,
    committeeCode: document.committeeCode ?? null
  }))
}

/** The thread a bill is part of, or null where it has none. */
export const readThread = (bill: Bill): Promise<ThreadPointer | null> =>
  threadOfBill(bill.court, bill, {
    bill: id => getBill(bill.court, id),
    committeeOf: eventId => committeeOf(bill.court, eventId),
    heardAt: id => heardAt(bill.court, id)
  })

/**
 * The thread a bill is part of, read in the browser after the page has
 * loaded, so the bill's page waits on nothing. The thread is null until it
 * is read, and where the bill has none or it can't be read; `read` says
 * which, true once the reading is over. Nothing is read while `enabled` is
 * false.
 */
export function useThreadRead(
  bill: Bill,
  enabled: boolean
): { thread: ThreadPointer | null; read: boolean } {
  const [state, setState] = useState<{
    thread: ThreadPointer | null
    read: boolean
  }>({ thread: null, read: false })
  useEffect(() => {
    if (!enabled) return
    let current = true
    setState(was => (was.read ? { thread: null, read: false } : was))
    readThread(bill)
      // A thread that can't be read is a link that isn't shown.
      .catch(() => null)
      .then(thread => current && setState({ thread, read: true }))
    return () => {
      current = false
    }
  }, [bill, enabled])
  return state
}

/**
 * On a bill's page: the way back up to its issue and the thread it is part
 * of. The bill number a reader lands on is often one of several the proposal
 * has had; the thread's page follows it across all of them. A bill no
 * committee has heard has no thread yet, and shows the issue of the committee
 * that has it.
 *
 * A page that shows the thread elsewhere too reads it once
 * (useThreadRead) and passes it in; otherwise it is read here. A bill with
 * neither an issue nor a thread shows nothing.
 */
export function PartOfThread({
  bill,
  thread: given
}: {
  bill: Bill
  /** The bill's thread as the page has read it; null while it has none. */
  thread?: ThreadPointer | null
}) {
  const { t } = useTranslation(["common", "issues"])
  const own = useThreadRead(bill, given === undefined)
  const thread = given === undefined ? own.thread : given
  const issue = issueOfBill(bill, thread)
  if (!issue) return null
  return (
    <Card>
      {t("bill.thread.issue")}{" "}
      <Internal href={issueHref(bill.court, issue)}>
        {t(`catalog.issues.${issue}`, { ns: "issues" })}
      </Internal>
      {thread && (
        <>
          <br />
          {t("bill.thread.lead")}{" "}
          <Internal href={thread.href}>{t("bill.thread.link")}</Internal>
        </>
      )}
    </Card>
  )
}
