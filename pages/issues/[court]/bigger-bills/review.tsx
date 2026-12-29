import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { flags, inDevelopment } from "components/featureFlags"
import { BiggerBillReview } from "components/issues/BiggerBillReview"
import { loadReview, ReviewPageProps } from "components/issues/loadBiggerBill"
import { createPage } from "../../../../components/page"

const Query = z.object({ court: z.coerce.number() })

export default createPage<ReviewPageProps>({
  titleI18nKey: "titles.bigger_review",
  Page: BiggerBillReview
})

/** Only the development site has this page, whatever the switch says: it
 * shows matches nobody has checked. */
export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!inDevelopment() || !flags().biggerBills) return { notFound: true }
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }

  const [page, translations] = await Promise.all([
    loadReview(query.data.court),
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
