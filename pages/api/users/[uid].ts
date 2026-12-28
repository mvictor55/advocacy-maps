import { NextApiRequest, NextApiResponse } from "next"
import { z } from "zod"
import { auth, db } from "../../../components/server-api/init-firebase-admin"
import { ensureAdminAuthenticated } from "../../../components/server-api/middleware-fns"

// Import the setRole function directly to avoid pulling in other cloud function dependencies.
import { setRole } from "functions/src/auth/setRole"
import {
  becomeLegislator,
  legislatorOf,
  recordClaim,
  removeLegislator
} from "functions/src/legislatorClaims/claims"
import { currentGeneralCourt } from "functions/src/shared"

/**
 * Routes for changes to user
 * /users/[uid]
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  switch (req.method) {
    // Used to change the user's role, e.g. upgrade "pendingUpgrade"
    // to "organization"
    case "PATCH":
      return await patch(req, res)
    default:
      res.status(404).end()
  }
}

const QuerySchema = z.object({
  uid: z.string()
})

// TODO: match with the cloud function Role type
const ROLES = [
  "user", // Regular old
  "admin", // Can do anything, set in the db manually for now
  "pendingUpgrade", // Sign up as org, admin has to manually upgrade
  "organization", // An upgraded organization approved by an admin
  "legislator" // Approved to manage a legislator's page
] as const

const BodySchema = z.object({
  role: z.enum(ROLES)
})

async function patch(req: NextApiRequest, res: NextApiResponse) {
  const { query, body } = req
  // only admins can access this
  const token = await ensureAdminAuthenticated(req, res)
  if (!token) {
    return
  }

  const queryValidation = QuerySchema.safeParse(query)
  const bodyValidation = BodySchema.safeParse(body)

  if (!queryValidation.success) {
    return res.status(404).json({
      error: queryValidation.error
    })
  }
  if (!bodyValidation.success) {
    return res.status(400).json({
      error: bodyValidation.error
    })
  }
  const { uid } = queryValidation.data
  const { role } = bodyValidation.data

  // check if the user exists
  try {
    const user = await auth.getUser(uid)

    const profile = (await db.doc(`/profiles/${uid}`).get()).data()
    const current: string | undefined = profile?.role

    if (role === "legislator") {
      const refusal = await approveLegislator(uid, user.emailVerified, profile)
      if (refusal) return res.status(409).json({ error: refusal })
    } else if (current === "pendingLegislator" || current === "legislator") {
      // Turning down a request, or taking the page back from an account.
      await removeLegislator({ db, auth }, uid)
      if (role !== "user") await setRole({ uid, role, auth, db })
    } else {
      await setRole({ uid, role, auth, db })
    }

    return res.status(200).json({
      data: user
    })
  } catch (exception) {
    console.error(exception)
    return res.status(404).json({
      error: "User doesn't exist."
    })
  }
}

/** Gives the account the page it asked for. Returns why not, if it can't. */
async function approveLegislator(
  uid: string,
  emailVerified: boolean,
  profile: { [field: string]: any } | undefined
): Promise<string | undefined> {
  const memberId: string | undefined = profile?.memberId ?? undefined
  if (profile?.role !== "pendingLegislator" || !memberId) {
    return "This account hasn't asked for a legislator's page."
  }
  if (!emailVerified) {
    return "This account hasn't verified its email address yet."
  }
  const member = await legislatorOf(db, memberId)
  if (!member) return "That legislator isn't in the current session."
  const status = await recordClaim(db, {
    memberId,
    uid,
    court: currentGeneralCourt,
    via: "admin",
    requestedBy: profile.fullName
  })
  if (status === "taken") {
    return "Another account already manages this legislator's page. Remove it first."
  }
  await becomeLegislator({ db, auth }, { uid, memberId, name: member.name })
}
