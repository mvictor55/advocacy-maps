import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { AskHelper } from "components/issues/ask/AskHelper"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { IssueDetails } from "components/issues/IssueDetails"
import { loadIssuePage } from "components/issues/load"
import { IssuePageProps } from "components/issues/types"
import { createPage } from "../../../components/page"

const Query = z.object({ court: z.coerce.number(), id: z.string() })

export default createPage<IssuePageProps>({
  titleI18nKey: "titles.issue",
  head: ({ issue }) => ({
    title: issue.name,
    description: issue.description
  }),
  Page: props => (
    <>
      <IssueBetaBanner />
      <IssueDetails {...props} />
      <AskHelper court={props.issue.court} id={props.issue.id} />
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

  const [page, translations] = await Promise.all([
    loadIssuePage(query.data.court, query.data.id),
    serverSideTranslations(locale, ["auth", "common", "footer", "issues"])
  ])
  if (!page) return { notFound: true }

  return { props: { ...page, ...translations } }
}
