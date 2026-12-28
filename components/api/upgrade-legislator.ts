import { auth } from "../firebase"

/** Sets the account's role. Unlike mapleClient, which logs a failure and
 * carries on, this throws the reason, so the admin page can show it. */
async function setRole(userId: string, role: "legislator" | "user") {
  const token = await auth.currentUser?.getIdToken(true)
  const response = await fetch(`/api/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ role })
  })
  if (response.ok) return
  const { error } = await response.json().catch(() => ({ error: undefined }))
  throw new Error(
    typeof error === "string" ? error : "The account couldn't be changed."
  )
}

/**
 * Approves a pending legislator account by hand, for an office MAPLE can't
 * email a link to. Requires the logged-in user to be an admin.
 */
export const acceptLegislatorRequest = (userId: string) =>
  setRole(userId, "legislator")

/**
 * Turns down a pending legislator account, or takes a legislator's page back
 * from an approved one, making it an ordinary account. Requires the logged-in
 * user to be an admin.
 */
export const removeLegislatorAccount = (userId: string) =>
  setRole(userId, "user")
