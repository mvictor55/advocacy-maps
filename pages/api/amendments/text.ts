import { NextApiRequest, NextApiResponse } from "next"
import { z } from "zod"
import { loadAmendmentList } from "components/amendments/load"
import {
  officialUrl,
  readFacts,
  readPage
} from "functions/src/shared/amendments"

const Query = z.object({
  court: z.coerce.number().int().min(180).max(300),
  bill: z.string().regex(/^[HS]\d{1,5}$/),
  branch: z.enum(["House", "Senate"]),
  number: z.string().regex(/^(?:[A-Z]{1,2}|\d{1,5}(?:\.\d{1,3})*)$/)
})

/**
 * GET ?court=194&bill=S3178&branch=Senate&number=67: the full text of an
 * amendment, read from its page on the Legislature's website. It answers only
 * for an amendment on MAPLE's list. Where the text can't be had it says so, and
 * the page links to the Legislature's.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const query = Query.safeParse(req.query)
  if (!query.success) return res.status(400).end()
  const { court, number, ...key } = query.data
  const lines = await loadAmendmentList(court, key)
  if (!lines?.some(line => readFacts(line).number === number))
    return res.status(404).end()
  const html = await fetch(officialUrl(query.data), {
    signal: AbortSignal.timeout(8000)
  })
    .then(page => (page.ok ? page.text() : null))
    .catch(() => null)
  const paragraphs = html ? readPage(html)?.paragraphs ?? [] : []
  if (paragraphs.length === 0) return res.status(502).end()
  // It can still be rewritten while the bill is debated.
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=3600, stale-while-revalidate=604800"
  )
  return res.status(200).json({ paragraphs })
}
