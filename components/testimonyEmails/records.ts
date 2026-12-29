import { collection, onSnapshot, query, where } from "firebase/firestore"
import { httpsCallable } from "firebase/functions"
import { useEffect, useState } from "react"
import { useAuth } from "components/auth"
import { firestore, functions } from "components/firebase"
import type { Letter } from "functions/src/testimonyEmails/letter"
import type { EmailKind } from "functions/src/testimonyEmails/plan"
import type { TestimonyEmail } from "functions/src/testimonyEmails/types"

/** One email's record, as its author reads it. */
export type EmailRecord = Pick<
  TestimonyEmail,
  "kind" | "version" | "status" | "reason" | "updated"
> & { id: string; letter: Pick<Letter, "to"> }

/** The signed-in author's emails on one piece of testimony, as they stand and
 * as they change. Undefined while they are read. */
export function useEmailRecords(testimonyId?: string) {
  const uid = useAuth().user?.uid
  const [found, setFound] = useState<{
    testimonyId: string
    records: EmailRecord[]
  }>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!uid || !testimonyId) return
    setFailed(false)
    // A reader can read only their own records, so the query names them.
    return onSnapshot(
      query(
        collection(firestore, "testimonyEmails"),
        where("uid", "==", uid),
        where("testimonyId", "==", testimonyId)
      ),
      snap =>
        setFound({
          testimonyId,
          records: snap.docs.map(d => ({
            id: d.id,
            ...(d.data() as Omit<EmailRecord, "id">)
          }))
        }),
      () => setFailed(true)
    )
  }, [uid, testimonyId])
  return {
    failed,
    records:
      !testimonyId || !uid
        ? []
        : found?.testimonyId === testimonyId
        ? found.records
        : undefined
  }
}

type Approved = {
  court: number
  billId: string
  approved: { kind: EmailKind; letter: Letter; cosignTotal: boolean }[]
}

/** Hands MAPLE the emails their author approved. */
export const approveTestimonyEmails = (approved: Approved) =>
  httpsCallable<Approved, void>(functions, "approveTestimonyEmails")(approved)
