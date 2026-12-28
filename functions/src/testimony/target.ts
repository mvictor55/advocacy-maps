import { DocumentData, DocumentReference } from "@google-cloud/firestore"
import { db } from "../firebase"
import { oneTarget, Testimony } from "./types"
import {
  billCounts,
  conferenceCounts,
  cosignCounts,
  updateTestimonyCounts
} from "./updateTestimonyCounts"

/** What a testimony counts toward: its bill, a ballot question on it, or a
 * committee of conference on it. */
export type TestimonyTarget = {
  kind: "bill" | "ballotQuestion" | "conference"
  ref: DocumentReference
}

type TargetIds = Pick<
  Testimony,
  "court" | "billId" | "ballotQuestionId" | "conferenceId"
>

export function targetOf({
  court,
  billId,
  ballotQuestionId,
  conferenceId
}: TargetIds): TestimonyTarget {
  const one = oneTarget({ ballotQuestionId, conferenceId })
  if (one !== true) throw new Error(one)
  if (ballotQuestionId)
    return {
      kind: "ballotQuestion",
      ref: db.doc(`/ballotQuestions/${ballotQuestionId}`)
    }
  if (conferenceId)
    return {
      kind: "conference",
      ref: db.doc(`/generalCourts/${court}/conferences/${conferenceId}`)
    }
  return {
    kind: "bill",
    ref: db.doc(`/generalCourts/${court}/bills/${billId}`)
  }
}

type Counted = Pick<Testimony, "position" | "cosignOfId">

/** The count fields to write on the target, from its current document. A bill
 * counts cosigns apart from testimony; a conference counts them together. */
export const targetCountsUpdate = (
  target: TestimonyTarget,
  data: DocumentData = {},
  currentPublication?: Counted,
  newPublication?: Counted
): Record<string, number> => {
  if (target.kind === "conference")
    return updateTestimonyCounts(
      conferenceCounts,
      data,
      currentPublication,
      newPublication
    )
  // A publication stays what it was filed as: a cosign, or one's own words.
  const cosign = !!(newPublication ?? currentPublication)?.cosignOfId
  return target.kind === "bill" && cosign
    ? updateTestimonyCounts(
        cosignCounts,
        data,
        currentPublication,
        newPublication
      )
    : updateTestimonyCounts(
        billCounts,
        data,
        currentPublication,
        newPublication
      )
}
