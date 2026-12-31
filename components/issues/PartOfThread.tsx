import { doc, getDoc } from "firebase/firestore"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { Bill, getBill } from "../db/bills"
import { firestore } from "../firebase"
import { Internal } from "../links"
import { query } from "../getStarted/hearings"
import {
  goesBySubIssues,
  Place,
  placesInProposal,
  subIssueOf
} from "../../functions/src/shared"
import { hasProposal } from "./hasProposal"
import { issueHref, partHref, proposalHref } from "./address"
import { readWithLater } from "./histories"
import { versionsOf } from "./proposals"
import {
  committeeIssueOf,
  HeardAt,
  hostCommittee,
  ThreadPointer,
  threadOfBill
} from "./threadOfBill"
import { usePartName } from "./usePartName"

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

/** Every sub-issue of a bill's proposal, which has those of all its bills and of
 * the versions before it; none for a bill of a session without them. */
async function readPlaces({ court, id, content }: Bill): Promise<Place[]> {
  if (!goesBySubIssues(court)) return []
  const bills = await readWithLater(court, [id])
  const versions = versionsOf(bills, [])
  return placesInProposal(
    court,
    versions,
    versions.leadOf(id),
    of => bills.get(of)?.title ?? (of === id ? content?.Title ?? "" : "")
  )
}

/** The same, read in the browser after the page has loaded; none until they are
 * known, and where they can't be read. */
function usePlaces(bill: Bill): Place[] {
  const [places, setPlaces] = useState<Place[]>([])
  useEffect(() => {
    let current = true
    setPlaces([])
    readPlaces(bill)
      .catch(() => [])
      .then(found => current && setPlaces(found))
    return () => {
      current = false
    }
  }, [bill])
  return places
}

/** Whether a bill has a proposal's page; false until it is known. An order, a
 * report and an amendment have none. */
export function useHasProposal(bill: Bill, enabled = true) {
  const [has, setHas] = useState(false)
  useEffect(() => {
    let current = true
    setHas(false)
    if (enabled) hasProposal(bill).then(found => current && setHas(found))
    return () => {
      current = false
    }
  }, [bill, enabled])
  return has
}

/**
 * On a bill's page: its issues, and the proposal it is of. The bill a reader
 * lands on is often one of several with the same text, or was replaced since;
 * the proposal's page has them all.
 *
 * Its issues are its committee's, by the record, and those of its sub-issues,
 * which AI picks, and the page says which is which.
 *
 * A page that shows where the bill was heard elsewhere too reads it once
 * (useThreadRead) and passes it in; otherwise it is read here. A bill with
 * neither an issue nor a proposal shows nothing.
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
  const places = usePlaces(bill)
  const partName = usePartName()
  const proposal = useHasProposal(bill)
  const byCommittee = committeeIssueOf(bill, thread)
  const checked = places.length > 0 && places.every(place => place.checked)
  if (!byCommittee && places.length === 0) return null
  return (
    <Card>
      {byCommittee && (
        <>
          {t("bill.thread.committee")}{" "}
          <Internal href={issueHref(bill.court, byCommittee)}>
            {t(`catalog.issues.${byCommittee}`, { ns: "issues" })}
          </Internal>
          <br />
        </>
      )}
      {places.length > 0 && (
        <>
          {t(
            checked
              ? "bill.thread.sub_issues_checked"
              : "bill.thread.sub_issues",
            { count: places.length }
          )}{" "}
          {places.map(({ issue, part, checked: one }, i) => (
            <span key={`${issue} ${part}`}>
              {i > 0 && ", "}
              <Internal href={partHref(bill.court, issue, part)}>
                {partName(issue, part, subIssueOf(part)?.name)}
              </Internal>
              {issue !== byCommittee &&
                ` (${t(`catalog.issues.${issue}`, { ns: "issues" })})`}
              {one &&
                !checked &&
                ` ${t("record.checked_one", { ns: "issues" })}`}
            </span>
          ))}
          <br />
        </>
      )}
      {proposal && (
        <>
          {t("bill.thread.lead")}{" "}
          <Internal href={proposalHref(bill.court, bill.id)}>
            {t("bill.thread.link")}
          </Internal>
        </>
      )}
    </Card>
  )
}
