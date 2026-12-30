import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { flags } from "components/featureFlags"
import { Catalog, loadCatalog } from "components/issues/catalog"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueCatalog } from "components/issues/IssueCatalog"
import { openingSession } from "components/issues/opening"
import {
  ProposalSearch,
  searchProposals
} from "components/issues/searchProposals"
import { issueSessions } from "components/issues/session"
import { sessionLawData } from "components/wrapped/data"
import { createPage } from "../../components/page"

export default createPage<{
  catalog: Catalog
  /** What was searched for, and found; null where nothing was. */
  search: ProposalSearch | null
  /** The newest session, while its bills are awaited (opening.ts). */
  awaited: number | null
  /** How many laws the session has made, where the law pages are on. */
  laws: number | null
}>({
  titleI18nKey: "titles.issues",
  Page: ({ catalog, search, awaited, laws }) => (
    <>
      <IssueBetaBanner />
      <IssueCatalog
        catalog={catalog}
        search={search}
        awaited={awaited}
        laws={laws}
      />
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
  const one = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value
  const q = one(ctx.query.q)?.trim()
  // A session by name (?session=194), or the one the issues open on: the
  // newest, or the one before it until the newest has bills (opening.ts).
  const session = one(ctx.query.session)
  const opening = await openingSession()
  const court =
    session === undefined
      ? opening.court
      : issueSessions.find(c => String(c) === session)
  if (court === undefined) return { notFound: true }
  const { awaited } = opening
  const [catalog, search, translations] = await Promise.all([
    // Results come first, so a search does not wait on the session's counts.
    loadCatalog(court, { counts: !q }),
    q ? searchProposals(court, q) : null,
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
  const laws = flags().legislatureWrapped
    ? sessionLawData(court)?.laws.length ?? null
    : null
  return { props: { catalog, search, awaited, laws, ...translations } }
}
