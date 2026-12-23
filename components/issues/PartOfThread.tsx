import { doc, getDoc } from "firebase/firestore"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { Bill, getBill } from "../db/bills"
import { firestore } from "../firebase"
import { Internal } from "../links"
import { ThreadPointer, threadOfBill } from "./threadOfBill"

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

/** The committee that held a hearing, from the hearing's own record. */
async function committeeOf(eventId: number) {
  const snap = await getDoc(doc(firestore, "events", `hearing-${eventId}`))
  if (!snap.exists()) return undefined
  return (snap.data()?.content?.HearingHost?.CommitteeCode ?? null) as
    | string
    | null
}

/**
 * On a bill's page: the thread the bill is part of, where it has one. The
 * bill number a reader lands on is often one of several the proposal has
 * had; the thread's page follows it across all of them.
 *
 * Read in the browser after the page has loaded, so the bill's page waits
 * on nothing. A bill with no thread shows nothing.
 */
export function PartOfThread({ bill }: { bill: Bill }) {
  const { t } = useTranslation("common")
  const [thread, setThread] = useState<ThreadPointer | null>(null)
  useEffect(() => {
    let current = true
    setThread(null)
    threadOfBill(bill.court, bill, {
      bill: id => getBill(bill.court, id),
      committeeOf
    })
      .then(found => current && setThread(found))
      // A thread that can't be read is a link that isn't shown.
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [bill])
  if (!thread) return null
  return (
    <Card>
      {t("bill.thread.lead")}{" "}
      <Internal href={thread.href}>{t("bill.thread.link")}</Internal>
    </Card>
  )
}
