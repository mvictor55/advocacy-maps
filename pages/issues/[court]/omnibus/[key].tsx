import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { loadOmnibusPage, OmnibusPageProps } from "components/issues/omnibus"
import { omnibusHead, OmnibusPage } from "components/issues/OmnibusPage"
import { createPage } from "../../../../components/page"

const Query = z.object({ court: z.coerce.number(), key: z.string() })

export default createPage<OmnibusPageProps>({
  titleI18nKey: "titles.omnibus",
  head: omnibusHead,
  Page: props => (
    <>
      <IssueBetaBanner />
      <OmnibusPage {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages || !flags().omnibusProposals)
    return { notFound: true }
  // The page reads the records of its bills and of those in it; the CDN holds a
  // copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  const { court, key } = query.data

  const [page, translations] = await Promise.all([
    loadOmnibusPage(court, key),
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
