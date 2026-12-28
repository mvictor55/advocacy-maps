import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { CommitteeDirectory } from "components/committees/CommitteeDirectory"
import { committeesHead } from "components/committees/head"
import { CommitteeEntry, listCommittees } from "components/committees/load"
import { committeeSessions } from "components/committees/pages"
import { flags } from "components/featureFlags"
import { openingSession } from "components/issues/opening"
import { createPage } from "components/page"

export default createPage<{
  court: number
  committees: CommitteeEntry[] | null
}>({
  head: (_props, t) => committeesHead(t),
  Page: props => <CommitteeDirectory {...props} />
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().committeePages) return { notFound: true }
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  // A session by name (?session=194), or the one the issues open on: the
  // newest, or the one before it until the newest has bills.
  const { session } = ctx.query
  const court =
    session === undefined
      ? (await openingSession()).court
      : committeeSessions.find(c => String(c) === session)
  if (court === undefined) return { notFound: true }
  const [committees, translations] = await Promise.all([
    listCommittees(court).catch(error => {
      console.error(`Could not read the committees of session ${court}`, error)
      return null
    }),
    serverSideTranslations(locale, [
      "auth",
      "committees",
      "committeeWork",
      "common",
      "footer"
    ])
  ])
  return { props: { court, committees, ...translations } }
}
