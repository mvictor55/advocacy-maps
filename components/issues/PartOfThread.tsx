import { doc, getDoc } from "firebase/firestore"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { Bill, getBill } from "../db/bills"
import { firestore } from "../firebase"
import { Internal } from "../links"
import { isIssue } from "../getStarted/issues"
import { issueHref, issueOfCommittee } from "./catalog"
import { hostCommittee, ThreadPointer, threadOfBill } from "./threadOfBill"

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

/**
 * On a bill's page: the way back up to its issue and the thread it is part
 * of. The bill number a reader lands on is often one of several the proposal
 * has had; the thread's page follows it across all of them. A bill no
 * committee has heard has no thread yet, and shows the issue of the committee
 * that has it.
 *
 * The thread is read in the browser after the page has loaded, so the bill's
 * page waits on nothing. A bill with neither shows nothing.
 */
export function PartOfThread({ bill }: { bill: Bill }) {
  const { t } = useTranslation(["common", "issues"])
  const [thread, setThread] = useState<ThreadPointer | null>(null)
  useEffect(() => {
    let current = true
    setThread(null)
    threadOfBill(bill.court, bill, {
      bill: id => getBill(bill.court, id),
      committeeOf: eventId => committeeOf(bill.court, eventId)
    })
      .then(found => current && setThread(found))
      // A thread that can't be read is a link that isn't shown.
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [bill])
  const issue = thread?.issueKey ?? issueOfCommittee(bill.currentCommittee?.id)
  if (!issue || !isIssue(issue)) return null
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
