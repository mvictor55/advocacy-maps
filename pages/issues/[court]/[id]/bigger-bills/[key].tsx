import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import {
  biggerBillHead,
  BiggerBillPage
} from "components/issues/BiggerBillPage"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import {
  BiggerBillPageProps,
  loadBiggerBillPage
} from "components/issues/loadBiggerBill"
import { createPage } from "../../../../../components/page"

const Query = z.object({
  court: z.coerce.number(),
  id: z.string(),
  key: z.string()
})

export default createPage<BiggerBillPageProps>({
  titleI18nKey: "titles.bigger_bill",
  head: biggerBillHead,
  Page: props => (
    <>
      <IssueBetaBanner />
      <BiggerBillPage {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages || !flags().biggerBills) return { notFound: true }
  // The page reads the issue's proposals, as the issue's own does; the CDN
  // holds a copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  const { court, id, key } = query.data

  const [page, translations] = await Promise.all([
    loadBiggerBillPage(court, id, key),
    serverSideTranslations(locale, [
      "auth",
      "common",
      "footer",
      "homepage",
      "issues"
    ])
  ])
  if (!page) return { notFound: true }
  return { props: { ...page, ...translations } }
}
