import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { IssueOutlineRead, loadIssueOutline } from "components/issues/catalog"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueOutline } from "components/issues/IssueCatalog"
import { IssueDetails } from "components/issues/IssueDetails"
import { loadIssuePage } from "components/issues/load"
import { IssuePageProps } from "components/issues/types"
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
    } & IssueOutlineRead)

export default createPage<Props>({
  titleI18nKey: "titles.issue",
  head: props =>
    props.view === "written"
      ? { title: props.issue.name, description: props.issue.description }
      : props.title
      ? { title: props.title }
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
  const [page, translations] = await Promise.all([
    loadIssuePage(court, id),
    serverSideTranslations(locale, [
      "auth",
      // The words for where a bill stands (components/bill/statusWords.ts).
      "billStatus",
      "common",
      "footer",
      "homepage",
      "issues"
    ])
  ])
  if (page) return { props: { view: "written", ...page, ...translations } }

  const outline = await loadIssueOutline(court, id)
  if (!outline) return { notFound: true }
  // A catalog issue's name is a translation, which the page's head cannot
  // read, so it is passed along.
  const names =
    translations._nextI18Next?.initialI18nStore?.[locale]?.issues?.catalog
      ?.issues ?? {}
  const title = typeof names[id] === "string" ? (names[id] as string) : null
  return {
    props: { view: "outline", court, title, ...outline, ...translations }
  }
}
