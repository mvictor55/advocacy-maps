import { onCall } from "firebase-functions/v2/https"
import type { CallableRequest } from "firebase-functions/v2/https"
import { z } from "zod"
import { checkAuth, checkRequestZod } from "../common"
import { auth, db } from "../firebase"
import { answerClaimLink, readClaimLink, requestClaim } from "./service"

const deps = () => ({ db, auth, now: new Date() })

const Token = z.string().min(1).max(200)

/** Called by a pending legislator account once its email is verified. */
export const requestLegislatorClaim = onCall(
  async (request: CallableRequest) => {
    const uid = checkAuth(request)
    const { resend } = checkRequestZod(
      z.object({ resend: z.boolean().optional() }),
      request.data ?? {}
    )
    return requestClaim(deps(), uid, { resend })
  }
)

/* The two below need no sign-in: whoever answers for the legislator's office
   has the link from the legislator's own inbox, and may have no account. */

export const readLegislatorClaimLink = onCall(
  async (request: CallableRequest) => {
    const { token } = checkRequestZod(z.object({ token: Token }), request.data)
    return readClaimLink(deps(), token)
  }
)

export const answerLegislatorClaimLink = onCall(
  async (request: CallableRequest) => {
    const { token, approve } = checkRequestZod(
      z.object({ token: Token, approve: z.boolean() }),
      request.data
    )
    return answerClaimLink(deps(), token, approve)
  }
)
