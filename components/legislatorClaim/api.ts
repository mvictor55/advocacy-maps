import { functions } from "components/firebase"
import { httpsCallable } from "firebase/functions"
import type { ClaimLink } from "functions/src/legislatorClaims/service"
import type { ClaimStatus } from "functions/src/legislatorClaims/types"

export type { ClaimLink, ClaimStatus }

/** Moves the signed-in account's claim along and says where it stands. */
export const requestLegislatorClaim = httpsCallable<
  { resend?: boolean },
  { status: ClaimStatus }
>(functions, "requestLegislatorClaim")

/** What the emailed link is asking. Changes nothing. */
export const readLegislatorClaimLink = httpsCallable<
  { token: string },
  ClaimLink
>(functions, "readLegislatorClaimLink")

/** The office's answer to the emailed link. */
export const answerLegislatorClaimLink = httpsCallable<
  { token: string; approve: boolean },
  { state: "approved" | "declined" | "taken" }
>(functions, "answerLegislatorClaimLink")

export const errorCode = (err: unknown) => (err as { code?: string })?.code
