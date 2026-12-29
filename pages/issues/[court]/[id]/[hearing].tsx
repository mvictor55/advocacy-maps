import { GetServerSideProps } from "next"
import type { TFunction } from "next-i18next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { movedWithIssue, readPart } from "components/issues/address"
import {
  loadSubIssuePage,
  partMoved,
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
import { inSentence } from "components/issues/usePartName"
import { isIssue } from "components/getStarted/issues"
import { goesBySubIssues, OTHER_PART } from "functions/src/shared"
import { createPage } from "../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  id: z.string(),
  /** A part of the issue (components/issues/address.ts): a hearing or, where
   * the issue goes by those, a sub-issue. */
  hearing: z.string()
})

/** The name of a part that has none of its own (usePartName.ts). */
const partWords = (
  { issueKey, part }: Pick<SubIssuePageProps, "issueKey" | "part">,
  t: TFunction
) =>
  part === OTHER_PART
    ? t("issues:sub_issue.other.name", {
        issue: inSentence(t(`issues:catalog.issues.${issueKey}`))
      })
    : t("issues:sub_issue.unsorted.name")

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
          name: props.name ?? partWords(props, t),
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
  const closed = movedWithIssue(court, id, ctx.resolvedUrl)
  if (closed) return { redirect: { destination: closed, permanent: false } }
  const part = readPart(hearing)
  if (part === undefined) return { notFound: true }
  const load = async (): Promise<Props | null> => {
    const subIssue = await loadSubIssuePage(court, id, part)
    if (subIssue) return { view: "subIssue", ...subIssue }
    // An issue that goes by sub-issues has no page for a hearing.
    if (!part || (isIssue(id) && goesBySubIssues(court))) return null
    const page = await loadHearingPage(court, id, part)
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
    const moved = await partMoved(court, id, part)
    return moved
      ? { redirect: { destination: moved, permanent: false } }
      : { notFound: true }
  }

  return { props: { ...page, ...translations } }
}
