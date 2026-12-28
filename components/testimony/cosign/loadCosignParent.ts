import { doc, getDoc } from "firebase/firestore"
import type { Testimony } from "components/db"
import { firestore } from "components/firebase"

/** Reads the published testimony a cosign names, if it is still there. */
export async function loadCosignParent(
  authorUid: string,
  id: string
): Promise<Testimony | undefined> {
  const snap = await getDoc(
    doc(firestore, `users/${authorUid}/publishedTestimony/${id}`)
  )
  return snap.exists() ? (snap.data() as Testimony) : undefined
}
