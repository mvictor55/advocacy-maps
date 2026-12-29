import type { NextApiRequest } from "next"
import { signedInToken } from "components/chat/server"
import { database } from "components/issues/histories"

/** What the server says of whoever asks for My office. */
export type OfficeAnswer =
  | { status: 200; memberCode: string }
  | { status: 401 | 403 | 502 }

type ProfileDocument = {
  fields?: Record<string, { stringValue?: string } | undefined>
}

/**
 * Whether the request is from a legislator's approved account, and whose. Both
 * have to say so: the account's role, which only MAPLE's server gives and signs
 * into the token, and its profile, which names the legislator and which the
 * account can't change (firestore.rules). The profile is read as the account
 * itself, so this needs no key to the database.
 */
export async function officeOf(req: NextApiRequest): Promise<OfficeAnswer> {
  const token = await signedInToken(req)
  if (!token) return { status: 401 }
  if (token.role !== "legislator") return { status: 403 }
  const res = await fetch(`${database().url}/profiles/${token.uid}`, {
    headers: { authorization: req.headers.authorization! }
  }).catch(() => null)
  if (!res || (!res.ok && res.status !== 404)) return { status: 502 }
  const { fields } = (res.ok ? await res.json() : {}) as ProfileDocument
  const memberCode = fields?.memberId?.stringValue
  return fields?.role?.stringValue === "legislator" && memberCode
    ? { status: 200, memberCode }
    : { status: 403 }
}
