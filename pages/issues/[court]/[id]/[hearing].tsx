import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { HearingThreads } from "components/issues/HearingThreads"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import {
  HearingPageProps,
  loadHearingPage
} from "components/issues/loadHearing"
import { createPage } from "../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  id: z.string(),
  hearing: z.coerce.number().int().positive()
})

export default createPage<HearingPageProps>({
  titleI18nKey: "titles.issue",
  head: ({ name }) => (name ? { title: name } : {}),
  Page: props => (
    <>
      <IssueBetaBanner />
      <HearingThreads {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // A page reads its hearing, every bill on the agenda and the bills those
  // lead to; a hearing long past changes little, so the CDN holds a copy for
  // five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }

  const [page, translations] = await Promise.all([
    loadHearingPage(query.data.court, query.data.id, query.data.hearing),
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
