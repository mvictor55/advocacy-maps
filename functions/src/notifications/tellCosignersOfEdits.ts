import { onDocumentWritten } from "firebase-functions/v2/firestore"
import { chunk } from "lodash"
import { createdUnlessExists } from "../common"
import { billCosignsEnabled } from "../environment"
import { db, DocumentData, Timestamp } from "../firebase"
import { nameOf } from "../shared"
import { carriesOver } from "../testimony/cosign"
import { Testimony } from "../testimony/types"
import { CosignedEditNotificationFields } from "./types"

/**
 * Tells the people who cosigned testimony on a bill when its author publishes
 * an edit: one notice each for each edit, in their notifications, which the
 * email digests report to those who get them (deliverNotifications.ts).
 *
 * - An edit that keeps the testimony's position keeps its cosigns, and tells
 *   the people whose cosigns count toward it.
 * - One that changes sides starts its tally again, and tells everyone who
 *   ever cosigned it, since any of them may agree with it as it now reads.
 * - Someone who has already cosigned the new version is not told of it.
 *
 * Each notice is written under the testimony and the version it is about, so
 * an edit told once is not told again however often this runs. It runs only
 * where cosigning testimony on a bill is switched on (environment.ts).
 */
export const tellCosignersOfEdits = onDocumentWritten(
  {
    document: "/users/{uid}/publishedTestimony/{testimonyId}",
    timeoutSeconds: 120,
    retry: true
  },
  async event => {
    const { before, after } = event.data ?? {}
    if (!before?.exists || !after?.exists) return
    await tellCosigners(
      event.params.testimonyId,
      before.data() ?? {},
      after.data() ?? {}
    )
  }
)

/** How many notices are written at a time. */
const AT_ONCE = 50

export async function tellCosigners(
  testimonyId: string,
  before: DocumentData,
  after: DocumentData
) {
  if (!billCosignsEnabled()) return
  // Most writes are of a tally or an embedding, not a new version.
  if (!(after.version > before.version)) return
  // Only testimony on a bill itself, and not a cosign.
  if (after.ballotQuestionId || after.conferenceId || after.cosignOfId) return

  const changedSides = before.position !== after.position
  const cosigns = await db
    .collectionGroup("publishedTestimony")
    .where("cosignOfId", "==", testimonyId)
    .select("authorUid", "cosignOfVersion", "position")
    .get()
  const told = cosigns.docs
    .map(doc => doc.data() as Cosign)
    .filter(
      cosign =>
        (cosign.cosignOfVersion ?? 0) < after.version &&
        (changedSides || carriesOver(cosign, before))
    )

  const id = `cosignedEdit-${testimonyId}-${after.version}`
  for (const group of chunk(told, AT_ONCE))
    await Promise.all(
      group.map(cosign =>
        createdUnlessExists(
          db
            .doc(`users/${cosign.authorUid}/userNotificationFeed/${id}`)
            .create(noticeOf(cosign, testimonyId, after as Testimony))
        )
      )
    )
  if (told.length > 0)
    console.log(
      `${testimonyId} is at version ${after.version}; told ${told.length} who cosigned it`
    )
}

type Cosign = Pick<Testimony, "authorUid" | "cosignOfVersion" | "position">

const noticeOf = (
  cosign: Cosign,
  testimonyId: string,
  testimony: Testimony
): CosignedEditNotificationFields => {
  const now = Timestamp.now()
  return {
    uid: cosign.authorUid,
    notification: {
      type: "cosignedEdit",
      header: testimony.billTitle ?? "",
      billId: testimony.billId,
      court: String(testimony.court),
      subheader: nameOf(testimony),
      authorUid: testimony.authorUid,
      userRole: testimony.authorRole ?? "user",
      testimonyId,
      version: testimony.version,
      position: testimony.position,
      signedVersion: cosign.cosignOfVersion ?? null,
      signedPosition: cosign.position,
      carriesOver: carriesOver(cosign, testimony),
      timestamp: now,
      delivered: false
    },
    createdAt: now
  }
}
