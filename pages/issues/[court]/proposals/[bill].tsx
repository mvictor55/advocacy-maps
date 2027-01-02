import { GetServerSideProps } from "next"
import { useRouter } from "next/router"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { proposalHead } from "components/issues/head"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import { loadProposal, ProposalPageProps } from "components/issues/loadProposal"
import { InsidePageProps, loadInsidePage } from "components/issues/omnibus"
import { insideHead, InsidePage } from "components/issues/InsidePage"
import { ProposalPage } from "components/issues/ProposalPage"
import { proposalTitle } from "components/issues/proposalTitle"
import { createPage } from "../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  /** Any of the proposal's bills, as MAPLE writes a bill's id, "H1234"; or the
   * key of one that was first seen inside an omnibus proposal, which has no
   * digits (functions/src/shared/omnibus). */
  bill: z.string().regex(/^(?:[A-Za-z]+\d+|[a-z]+(?:-[a-z]+)*)$/)
})

type Props =
  | ({ view: "proposal" } & ProposalPageProps)
  | ({ view: "inside" } & InsidePageProps)

/** A proposal's page by what its address has. */
async function load(
  court: number,
  asked: string
): Promise<Props | { moved: string } | null> {
  const isBill = /\d/.test(asked)
  if (!isBill && !flags().omnibusProposals) return null
  const inside = isBill ? null : await loadInsidePage(court, asked)
  if (inside && !("bill" in inside)) return { view: "inside", ...inside }
  if (!isBill && !inside) return null
  const page = inside
    ? await loadProposal(court, inside.bill, asked)
    : await loadProposal(court, asked.toUpperCase())
  return page && ("moved" in page ? page : { view: "proposal", ...page })
}

export default createPage<Props>({
  titleI18nKey: "titles.issue",
  head: (props, t) =>
    props.view === "inside"
      ? insideHead(props, t)
      : proposalHead(proposalTitle(props), props, t),
  Page: props => {
    const { asPath } = useRouter()
    const key = asPath.replace(/[?#].*/, "")
    return (
      <>
        <IssueBetaBanner />
        {/* One proposal's page leads to another's, which starts anew. */}
        {props.view === "inside" ? (
          <InsidePage key={key} {...props} />
        ) : (
          <ProposalPage key={key} {...props} />
        )}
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
    load(court, bill),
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
