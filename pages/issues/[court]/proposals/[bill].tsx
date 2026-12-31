import { GetServerSideProps } from "next"
import { useRouter } from "next/router"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { proposalHead } from "components/issues/head"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { loadProposal, ProposalPageProps } from "components/issues/loadProposal"
import { ProposalPage, proposalTitle } from "components/issues/ProposalPage"
import { createPage } from "../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  /** Any of the proposal's bills, as MAPLE writes a bill's id: "H1234". */
  bill: z.string().regex(/^[A-Za-z]+\d+$/)
})

export default createPage<ProposalPageProps>({
  titleI18nKey: "titles.issue",
  head: (props, t) => proposalHead(proposalTitle(props), props, t),
  Page: props => {
    const { asPath } = useRouter()
    return (
      <>
        <IssueBetaBanner />
        {/* One proposal's page leads to another's, which starts anew. */}
        <ProposalPage key={asPath.replace(/[?#].*/, "")} {...props} />
      </>
    )
  }
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // The page reads its bills, those they came from and those they went into;
  // the CDN holds a copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  const { court, bill } = query.data

  const [page, translations] = await Promise.all([
    loadProposal(court, bill.toUpperCase()),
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
  if (!page) return { notFound: true }
  // A proposal has one address, by the first of its bills; any other of them
  // leads there.
  if ("moved" in page)
    return { redirect: { destination: page.moved, permanent: false } }

  return { props: { ...page, ...translations } }
}
