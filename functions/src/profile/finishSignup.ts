import { onCall } from "firebase-functions/v2/https"
import type { CallableRequest } from "firebase-functions/v2/https"
import { db, auth } from "../firebase"
import { z } from "zod"
import { checkRequestZod, checkAuth } from "../common"
import { setRole } from "../auth"
import { checkLegislatorSignup } from "../legislatorClaims/checkSignup"
import { signupProfile } from "./signupProfile"

const CreateProfileRequest = z.object({
  requestedRole: z.enum([
    "user",
    "organization",
    "pendingUpgrade",
    "pendingLegislator"
  ])
})

export const finishSignupV2 = onCall(async (request: CallableRequest) => {
  const uid = checkAuth(request, false)

  const { requestedRole } = checkRequestZod(CreateProfileRequest, request.data)

  const newProfile = signupProfile(requestedRole, request.data)

  // Only an admin can approve organizations, after they've signed up initially
  // There's a nextjs api route: PATCH /users/<uid> {"role": <role>}
  if (requestedRole === "organization") {
    await setRole({ role: "organization", auth, db, uid, newProfile })
  } else if (requestedRole === "pendingLegislator") {
    // The account's own address, not the one the browser sent.
    const email = await checkLegislatorSignup(
      { db, auth },
      { uid, memberId: newProfile.memberId }
    )
    await setRole({
      role: "pendingLegislator",
      auth,
      db,
      uid,
      newProfile: { ...newProfile, email }
    })
  } else {
    await setRole({ role: "user", auth, db, uid, newProfile })
  }
})
