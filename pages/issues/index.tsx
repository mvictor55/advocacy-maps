import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { flags } from "components/featureFlags"
import { Catalog, loadCatalog } from "components/issues/catalog"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueCatalog } from "components/issues/IssueCatalog"
import {
  ProposalSearch,
  searchProposals
} from "components/issues/searchProposals"
import { currentGeneralCourt } from "functions/src/shared"
import { createPage } from "../../components/page"

export default createPage<{
  catalog: Catalog
  /** What was searched for, and found; null where nothing was. */
  search: ProposalSearch | null
}>({
  titleI18nKey: "titles.issues",
  Page: ({ catalog, search }) => (
    <>
      <IssueBetaBanner />
      <IssueCatalog catalog={catalog} search={search} />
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
  const asked = Array.isArray(ctx.query.q) ? ctx.query.q[0] : ctx.query.q
  const q = asked?.trim()
  const [catalog, search, translations] = await Promise.all([
    // Results come first, so a search does not wait on the session's counts.
    loadCatalog(currentGeneralCourt, { counts: !q }),
    q ? searchProposals(currentGeneralCourt, q) : null,
    serverSideTranslations(locale, [
      "auth",
      "common",
      "footer",
      "homepage",
      "issues"
    ])
  ])
  return { props: { catalog, search, ...translations } }
}
