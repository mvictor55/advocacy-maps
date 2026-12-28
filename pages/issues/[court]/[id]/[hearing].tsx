import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import {
  loadSubIssuePage,
  subIssueMoved,
  SubIssuePageProps
} from "components/issues/catalog"
import { namesOfHearing } from "components/issues/hearingNames"
import { subIssueHead } from "components/issues/head"
import { HearingThreads } from "components/issues/HearingThreads"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import {
  HearingPageProps,
  loadHearingPage
} from "components/issues/loadHearing"
import { SubIssuePage } from "components/issues/SubIssuePage"
import { createPage } from "../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  id: z.string(),
  /** A hearing's number or, from the 195th session on, a sub-issue's: that
   * of a hearing of the 194th, so no hearing of its own session has it. */
  hearing: z.coerce.number().int().positive()
})

type Props =
  | ({ view: "hearing" } & HearingPageProps)
  | ({ view: "subIssue" } & SubIssuePageProps)

export default createPage<Props>({
  titleI18nKey: "titles.issue",
  head: (props, t) => {
    if (props.view === "subIssue")
      return subIssueHead(
        {
          court: props.court,
          name: props.name,
          issue: t(`issues:catalog.issues.${props.issueKey}`)
        },
        t
      )
    // A hearing's tab is named as its page is (namesOfHearing).
    const { name } = namesOfHearing({
      id: props.hearing.eventId,
      label: props.name
    })
    return name
      ? subIssueHead(
          {
            court: props.issue.court,
            name,
            issue:
              props.issue.name ?? t(`issues:catalog.issues.${props.issue.id}`)
          },
          t
        )
      : {}
  },
  Page: props => (
    <>
      <IssueBetaBanner />
      {props.view === "subIssue" ? (
        <SubIssuePage {...props} />
      ) : (
        <HearingThreads {...props} />
      )}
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

  const { court, id, hearing } = query.data
  const load = async (): Promise<Props | null> => {
    const subIssue = await loadSubIssuePage(court, id, hearing)
    if (subIssue) return { view: "subIssue", ...subIssue }
    const page = await loadHearingPage(court, id, hearing)
    return page && { view: "hearing", ...page }
  }
  const [page, translations] = await Promise.all([
    load(),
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
  if (!page) {
    const moved = subIssueMoved(court, id, hearing)
    return moved
      ? { redirect: { destination: moved, permanent: false } }
      : { notFound: true }
  }

  return { props: { ...page, ...translations } }
}
