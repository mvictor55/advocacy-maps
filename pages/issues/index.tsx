import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { flags } from "components/featureFlags"
import { Catalog, loadCatalog } from "components/issues/catalog"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueCatalog } from "components/issues/IssueCatalog"
import { currentGeneralCourt } from "functions/src/shared"
import { createPage } from "../../components/page"

export default createPage<{ catalog: Catalog }>({
  titleI18nKey: "titles.issues",
  Page: ({ catalog }) => (
    <>
      <IssueBetaBanner />
      <IssueCatalog catalog={catalog} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // The catalog reads every hearing of the session from the search index;
  // hearings are added a few a week, so the CDN holds a copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const [catalog, translations] = await Promise.all([
    loadCatalog(currentGeneralCourt),
    serverSideTranslations(locale, [
      "auth",
      "common",
      "footer",
      "homepage",
      "issues"
    ])
  ])
  return { props: { catalog, ...translations } }
}
