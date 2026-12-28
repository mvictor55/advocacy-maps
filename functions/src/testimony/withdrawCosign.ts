import { onCall } from "firebase-functions/v2/https"
import type { CallableRequest } from "firebase-functions/v2/https"
import { Record } from "runtypes"
import { checkAuth, checkRequest, Id } from "../common"
import { billCosignsEnabled } from "../environment"
import { withdrawalRefusal } from "./cosign"
import { performDeleteTestimony } from "./deleteTestimony"

const WithdrawCosignRequest = Record({
  /** The cosign's own id, not that of the testimony it cosigns. */
  publicationId: Id
})

/**
 * Lets a person take back their own cosign of testimony on a bill. The cosign
 * is deleted the way any testimony is: the bill's totals drop it, the tally on
 * the testimony it cosigned is recounted (`updateCosignTally`), and what was
 * filed stays in the author's `archivedTestimony`. They may then cosign or
 * testify on the bill again.
 *
 * It only ever looks among the caller's own publications, so another person's
 * cosign, like one already withdrawn, answers `deleted: false`.
 */
export const withdrawCosignHandler = async (request: CallableRequest) => {
  const uid = checkAuth(request)
  const { publicationId } = checkRequest(WithdrawCosignRequest, request.data)
  return performDeleteTestimony(uid, publicationId, {
    refusal: publication =>
      withdrawalRefusal(publication, billCosignsEnabled()),
    withCosignDraft: true
  })
}

export const withdrawCosign = onCall(withdrawCosignHandler)
