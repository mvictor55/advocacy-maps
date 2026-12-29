import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags } from "components/featureFlags"
import { IssueBetaBanner } from "components/issues/IssueBetaBanner"
import {
  loadMoneyBills,
  MoneyPageProps
} from "components/issues/loadMoneyBills"
import { MoneyBills } from "components/issues/MoneyBills"
import { createPage } from "../../../components/page"

const Query = z.object({ court: z.coerce.number() })

export default createPage<MoneyPageProps>({
  titleI18nKey: "titles.money_bills",
  Page: props => (
    <>
      <IssueBetaBanner />
      <MoneyBills {...props} />
    </>
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().issuePages) return { notFound: true }
  // The page reads the history of every bill heard in the session, as the
  // catalog does; the CDN holds a copy for five minutes.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }

  const [page, translations] = await Promise.all([
    loadMoneyBills(query.data.court),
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
  return { props: { ...page, ...translations } }
}
