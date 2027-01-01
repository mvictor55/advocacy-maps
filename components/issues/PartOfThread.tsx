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
  kindOfProposal,
  placesInProposal,
  subIssueOf,
  withEarlier
} from "../../functions/src/shared"
import { hasProposal } from "./hasProposal"
import { proposalHref } from "./address"
import { readWithLater } from "./histories"
import { IssuePath } from "./IssuePath"
import { Label, LabelsExplained, labelsOf } from "./Labels"
import { versionsOf } from "./proposals"
import {
  committeeIssueOf,
  HeardAt,
  hostCommittee,
  ThreadPointer,
  threadOfBill
} from "./threadOfBill"
import { usePartName } from "./usePartName"

const Card = styled.div`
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
 * the versions before it, and its labels; none for a bill of a session without
 * sub-issues. */
type Sorting = { places: Place[]; labels: Label[] }
const NOTHING: Sorting = { places: [], labels: [] }

async function readSorting({ court, id, content }: Bill): Promise<Sorting> {
  if (!goesBySubIssues(court)) return NOTHING
  const bills = await readWithLater(court, [id])
  const versions = versionsOf(bills, [])
  const lead = versions.leadOf(id)
  const billOf = (of: string) =>
    bills.get(of) ?? (of === id ? { title: content?.Title ?? "" } : undefined)
  const own = versions.numbersOf(lead)
  const kind = await kindOfProposal(
    court,
    { own, earlier: withEarlier(versions, lead) },
    billOf
  )
  return {
    places: kind ? [] : await placesInProposal(court, versions, lead, billOf),
    labels: labelsOf(versions.isHomeRule(lead), kind === "one-person")
  }
}

/** The same, read in the browser after the page has loaded; none until they are
 * known, and where they can't be read. */
function useSorting(bill: Bill): Sorting {
  const [sorting, setSorting] = useState(NOTHING)
  useEffect(() => {
    let current = true
    setSorting(NOTHING)
    readSorting(bill)
      .catch(() => NOTHING)
      .then(found => current && setSorting(found))
    return () => {
      current = false
    }
  }, [bill])
  return sorting
}

/** Whether a bill has a proposal's page; undefined until it is known. An order,
 * a report and an amendment have none. */
export function useHasProposal(
  bill: Bill,
  enabled = true
): boolean | undefined {
  const [has, setHas] = useState<boolean>()
  useEffect(() => {
    let current = true
    setHas(undefined)
    if (enabled)
      hasProposal(bill)
        .catch(() => false)
        .then(found => current && setHas(found))
    return () => {
      current = false
    }
  }, [bill, enabled])
  return enabled && has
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
  const { places, labels } = useSorting(bill)
  const partName = usePartName()
  const proposal = useHasProposal(bill)
  const byCommittee = committeeIssueOf(bill, thread)
  if (!byCommittee && places.length === 0 && labels.length === 0) return null
  const issues = Array.from(
    new Set([
      ...(byCommittee ? [byCommittee] : []),
      ...places.map(({ issue }) => issue)
    ])
  )
  const nameOf = ({ part }: Place) => subIssueOf(part)?.name
  const checked = places.filter(place => place.checked)
  return (
    <Card>
      {issues.length > 0 && (
        <>
          {t("bill.thread.under")}
          {issues.map(issue => (
            <div key={issue}>
              <IssuePath
                court={bill.court}
                issue={issue}
                parts={places
                  .filter(place => place.issue === issue)
                  .map(place => ({ id: place.part, name: nameOf(place) }))}
              />
            </div>
          ))}
          {places.length === 0
            ? t("bill.thread.committee")
            : `${t(
                byCommittee
                  ? "bill.thread.committee_and_sub_issues"
                  : "bill.thread.sub_issues",
                { count: places.length }
              )}${
                checked.length > 0
                  ? ` ${
                      checked.length === places.length
                        ? t("bill.thread.checked", { count: places.length })
                        : t("record.why.checked_some", {
                            ns: "issues",
                            subIssues: checked
                              .map(place =>
                                partName(place.issue, place.part, nameOf(place))
                              )
                              .join("; ")
                          })
                    }`
                  : ""
              }`}
        </>
      )}
      {proposal && (
        <div>
          <Internal href={proposalHref(bill.court, bill.id)}>
            {t("bill.thread.link")}
          </Internal>
        </div>
      )}
      <LabelsExplained labels={labels} />
    </Card>
  )
}
