import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { movedWithIssue } from "components/issues/address"
import { threadHead } from "components/issues/head"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { loadThreadAt, ThreadPageProps } from "components/issues/loadThread"
import { ThreadPage, threadTitle } from "components/issues/ThreadPage"
import { LawRef, lawsFrom } from "components/laws/places"
import { createPage } from "../../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  id: z.string(),
  /** The part of the issue the proposal is in (components/issues/address.ts),
   * or whatever once named it. */
  hearing: z.string(),
  /** A bill of the thread, as MAPLE writes a bill's id: "H1234", "S867". */
  thread: z.string().regex(/^[A-Za-z]+\d+$/)
})

export default createPage<ThreadPageProps & { laws: LawRef[] }>({
  titleI18nKey: "titles.issue",
  head: (props, t) => threadHead(threadTitle(props), props, t),
  Page: props => (
    <>
      <IssueBetaBanner />
      <ThreadPage {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // The page reads its hearing, every bill on the agenda and the bills those
  // lead to, as the hearing's own page does; the CDN holds a copy for five
  // minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  const { court, id, hearing, thread } = query.data
  const closed = movedWithIssue(court, id, ctx.resolvedUrl)
  if (closed) return { redirect: { destination: closed, permanent: false } }

  const [page, translations] = await Promise.all([
    loadThreadAt(court, id, hearing, thread),
    serverSideTranslations(locale, [
      "auth",
      // The words for where a bill stands (components/bill/statusWords.ts).
      "billStatus",
      "common",
      "footer",
      "homepage",
      "issues",
      ...(flags().legislatureWrapped ? ["laws"] : [])
    ])
  ])
  if (!page) return { notFound: true }
  // A thread has one address, under its part and by its first bill heard; any
  // other that names one of its bills leads there.
  if ("moved" in page)
    return { redirect: { destination: page.moved, permanent: false } }

  const { heard, later } = page.thread
  const laws = flags().legislatureWrapped
    ? lawsFrom(
        court,
        [...heard, ...later].map(bill => bill.id)
      )
    : []
  return { props: { ...page, laws, ...translations } }
}
