import { fail } from "../common"
import type { Auth, Database } from "../types"
import { legislatorOf } from "./claims"
import { isStateHouseEmail } from "./stateHouseEmail"

const simpleId = /^[A-Za-z0-9_-]+$/

/** Refuses a legislator sign-up unless the account is new or an ordinary
 * one, is registered with a State House address, and names a legislator of
 * the current session. Returns the account's address. */
export async function checkLegislatorSignup(
  { db, auth }: { db: Database; auth: Auth },
  { uid, memberId }: { uid: string; memberId?: string | null }
): Promise<string> {
  const user = await auth.getUser(uid)
  const role = user.customClaims?.role ?? "user"
  if (role !== "user" && role !== "pendingLegislator") {
    throw fail("permission-denied", "This account can't become a legislator's")
  }
  if (!user.email || !isStateHouseEmail(user.email)) {
    throw fail(
      "permission-denied",
      "Legislators and staff must sign up with a State House email address"
    )
  }
  if (
    typeof memberId !== "string" ||
    !simpleId.test(memberId) ||
    !(await legislatorOf(db, memberId))
  ) {
    throw fail("invalid-argument", "Choose a legislator from the list")
  }
  return user.email
}
