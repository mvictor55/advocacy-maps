import { NextApiRequest, NextApiResponse } from "next"
import { z } from "zod"
import { loadAmendmentList } from "components/amendments/load"

const Query = z.object({
  court: z.coerce.number().int().min(180).max(300),
  bill: z.string().regex(/^[HS]\d{1,5}$/),
  branch: z.enum(["House", "Senate"])
})

/** GET ?court=194&bill=S3178&branch=Senate: the amendments filed to a bill in
 * one chamber, a line for each (functions/src/shared/amendments/facts.ts). */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const query = Query.safeParse(req.query)
  if (!query.success) return res.status(400).end()
  const { court, ...key } = query.data
  const lines = await loadAmendmentList(court, key)
  if (!lines) return res.status(404).end()
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=600, stale-while-revalidate=86400"
  )
  return res.status(200).json({ lines })
}
