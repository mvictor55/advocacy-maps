import { NextApiRequest, NextApiResponse } from "next"
import { flags } from "components/featureFlags"
import { officeOf } from "components/myOffice/server"

/**
 * GET: whose office the signed-in account may open. The page asks before it
 * shows anything: 401 signed out, 403 for any account but a legislator's
 * approved one.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!flags().myOffice) return res.status(404).end()
  if (req.method !== "GET") return res.status(405).end()
  const { status, ...rest } = await officeOf(req)
  res.setHeader("Cache-Control", "private, no-store")
  return res.status(status).json(rest)
}
