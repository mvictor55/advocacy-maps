import { onDocumentWritten } from "firebase-functions/v2/firestore"
import { groupBy, isEqual, maxBy, pick } from "lodash"
import { DocUpdate } from "../common"
import { db, FieldValue } from "../firebase"
import { carriesOver } from "./cosign"
import { Testimony } from "./types"

/** The figures cosigned testimony carries about its cosigns. */
export const cosignTallyFields = [
  "cosignCount",
  "cosignSenateDistrictCount",
  "cosignHouseDistrictCount",
  "lastCosignedAt",
  "earlierCosigns"
] as const

/** What the tally reads from each cosign. */
const cosignFields = [
  "senatorDistrict",
  "representativeDistrict",
  "firstPublishedAt",
  "position",
  "cosignOfVersion"
] as const

type Cosign = Pick<Testimony, (typeof cosignFields)[number]>

/** Tallies a testimony's cosigns: how many, from how many distinct Senate and
 * House districts, and when the latest was first filed. A cosigner with no
 * district on file counts toward the total only. With no cosigns there is no
 * `lastCosignedAt`.
 *
 * Where the author has changed its position, only the cosigns since then are
 * tallied so, and the ones before are counted by the position they signed. */
export function cosignTally(
  all: Cosign[],
  testimony: Pick<Testimony, "cosignsFromVersion"> = {}
) {
  const cosigns = all.filter(c => carriesOver(c, testimony))
  const distinct = (districts: (string | undefined)[]) =>
    new Set(districts.filter(Boolean)).size
  const lastCosignedAt = maxBy(cosigns, c =>
    c.firstPublishedAt?.toMillis()
  )?.firstPublishedAt
  const earlierCosigns = Object.values(
    groupBy(
      all.filter(c => !carriesOver(c, testimony)),
      c => c.position
    )
  )
    .map(same => ({
      position: same[0].position,
      version: Math.max(...same.map(c => c.cosignOfVersion ?? 1)),
      count: same.length
    }))
    .sort((a, b) => b.version - a.version)
  return {
    cosignCount: cosigns.length,
    cosignSenateDistrictCount: distinct(cosigns.map(c => c.senatorDistrict)),
    cosignHouseDistrictCount: distinct(
      cosigns.map(c => c.representativeDistrict)
    ),
    ...(lastCosignedAt && { lastCosignedAt }),
    ...(earlierCosigns.length > 0 && { earlierCosigns })
  }
}

/** Counts a testimony's cosigns and writes the tally on it. */
const recount = (authorUid: string, testimonyId: string) =>
  db.runTransaction(async t => {
    const parentRef = db.doc(
      `/users/${authorUid}/publishedTestimony/${testimonyId}`
    )
    // A deleted parent takes its cosigns with it, so there is nothing to
    // count, and reading them would cost every cosign the cascade deletes.
    const parentSnap = await t.get(parentRef)
    if (!parentSnap.exists) return
    const cosigns = await t.get(
      db
        .collectionGroup("publishedTestimony")
        .where("cosignOfId", "==", testimonyId)
        .select(...cosignFields)
    )

    const parent = parentSnap.data() as Testimony
    const tally = cosignTally(
      cosigns.docs.map(d => d.data() as Cosign),
      parent
    )
    if (isEqual(pick(parent, cosignTallyFields), tally)) return

    const update: DocUpdate<Testimony> = {
      ...tally,
      lastCosignedAt: tally.lastCosignedAt ?? FieldValue.delete(),
      earlierCosigns: tally.earlierCosigns ?? FieldValue.delete()
    }
    t.update(parentRef, update)
  })

/** Keeps the tally on cosigned testimony. It recounts from the cosigns on
 * every write that changes what a cosign contributes, and when the author of
 * cosigned testimony changes its position, so a retried or reordered event
 * lands on the same figures. */
export const updateCosignTally = onDocumentWritten(
  {
    document: "/users/{uid}/publishedTestimony/{testimonyId}",
    timeoutSeconds: 30,
    retry: true
  },
  async event => {
    const change = event.data
    if (!change) return
    const before = change.before.data() as Testimony | undefined
    const after = change.after.data() as Testimony | undefined
    if (
      before &&
      after &&
      before.cosignsFromVersion !== after.cosignsFromVersion
    )
      await recount(event.params.uid, event.params.testimonyId)

    const cosign = after ?? before
    if (!cosign?.cosignOfId || !cosign.cosignOfAuthorUid) return
    // An edit to the note leaves the tally as it was.
    if (
      before &&
      after &&
      isEqual(pick(before, cosignFields), pick(after, cosignFields))
    )
      return

    await recount(cosign.cosignOfAuthorUid, cosign.cosignOfId)
  }
)
