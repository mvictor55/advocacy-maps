import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { formatBillId } from "components/formatting"
import { movedWithIssue, readPart, threadHref } from "components/issues/address"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { ComparePageProps, loadCompareAt } from "components/issues/loadCompare"
import { TextCompare } from "components/issues/TextCompare"
import { createPage } from "../../../../../../components/page"

const billId = z.string().regex(/^[A-Za-z]+\d+$/)
/** The proposal the comparison is of, which the address's path names. */
const Path = z.object({
  court: z.coerce.number(),
  id: z.string(),
  /** The part of the issue the proposal is in. */
  hearing: z.string(),
  thread: billId
})
/** The two bills to compare, which follow the path: ?from=S1&to=S2. */
const Pair = z.object({ from: billId, to: billId })

export default createPage<ComparePageProps>({
  titleI18nKey: "titles.issue",
  head: ({ from, to }) => ({
    title: `${formatBillId(from.id)} / ${formatBillId(to.id)}`
  }),
  Page: props => (
    <>
      <IssueBetaBanner />
      <TextCompare {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // Two bills' texts don't change once filed; the CDN holds the comparison
  // for five minutes all the same, as it does the thread's page.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const path = Path.safeParse(ctx.query)
  if (!path.success) return { notFound: true }
  const { court, id, hearing, thread } = path.data
  const closed = movedWithIssue(court, id, ctx.resolvedUrl)
  if (closed) return { redirect: { destination: closed, permanent: false } }
  const part = readPart(hearing)
  if (part === undefined) return { notFound: true }
  // An address cut short, with one bill or neither, still says which
  // proposal it is of: its page lists the texts there are to compare.
  const pair = Pair.safeParse(ctx.query)
  if (!pair.success)
    return {
      redirect: {
        destination: threadHref(court, id, part, thread),
        permanent: false
      }
    }
  const { from, to } = pair.data

  const [page, translations] = await Promise.all([
    loadCompareAt(court, id, hearing, thread, from, to),
    serverSideTranslations(locale, [
      "auth",
      "common",
      "footer",
      "homepage",
      "issues"
    ])
  ])
  if (!page) return { notFound: true }
  return { props: { ...page, ...translations } }
}
