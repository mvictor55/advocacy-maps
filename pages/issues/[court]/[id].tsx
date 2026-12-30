import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { movedWithIssue } from "components/issues/address"
import { IssueOutlineRead, loadIssueOutline } from "components/issues/catalog"
import { catalogIssueHead, writtenIssueHead } from "components/issues/head"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueOutline } from "components/issues/IssueCatalog"
import { IssueDetails } from "components/issues/IssueDetails"
import { loadIssuePage } from "components/issues/load"
import { IssuePageProps } from "components/issues/types"
import { IssueLaws, lawsOfIssue } from "components/laws/places"
import { createPage } from "../../../components/page"

const Query = z.object({ court: z.coerce.number(), id: z.string() })

/** An issue written by hand shows its hearings' bills in full; an issue of
 * the catalog lists its hearings, each opening onto its own page. */
type Props =
  | ({ view: "written" } & IssuePageProps)
  | ({
      view: "outline"
      court: number
      /** The issue's name, for the browser's tab. */
      title: string | null
      /** The laws its bills became, where the law pages are on. */
      laws: IssueLaws | null
    } & IssueOutlineRead)

export default createPage<Props>({
  titleI18nKey: "titles.issue",
  head: (props, t) =>
    props.view === "written"
      ? writtenIssueHead(props.issue, t)
      : props.title
      ? catalogIssueHead({ court: props.court, issueKey: props.issue.key }, t)
      : {},
  Page: props => (
    <>
      <IssueBetaBanner />
      {props.view === "written" ? (
        <IssueDetails {...props} />
      ) : (
        <IssueOutline
          court={props.court}
          issue={props.issue}
          proposals={props.proposals}
          voices={props.voices}
          subIssues={props.subIssues}
          record={props.record}
          bigger={props.bigger}
          laws={props.laws}
        />
      )}
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // A page reads its hearings and every bill on their agendas; hearings long
  // past change little, so the CDN holds a copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }

  const { court, id } = query.data
  const closed = movedWithIssue(court, id, ctx.resolvedUrl)
  if (closed) return { redirect: { destination: closed, permanent: false } }
  const [page, translations] = await Promise.all([
    loadIssuePage(court, id),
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
  if (page) return { props: { view: "written", ...page, ...translations } }

  const [outline, laws] = await Promise.all([
    loadIssueOutline(court, id),
    flags().legislatureWrapped ? lawsOfIssue(court, id) : null
  ])
  if (!outline) return { notFound: true }
  // A catalog issue's name is a translation. It is passed along so that the
  // page's head says nothing of its own for an issue that has no name.
  const names =
    translations._nextI18Next?.initialI18nStore?.[locale]?.issues?.catalog
      ?.issues ?? {}
  const title = typeof names[id] === "string" ? (names[id] as string) : null
  return {
    props: {
      view: "outline",
      court,
      title,
      laws,
      ...outline,
      ...translations
    }
  }
}
