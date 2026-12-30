import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { SITE_PICTURE } from "components/common"
import { flags } from "components/featureFlags"
import { shortTitle } from "components/issues/shortTitle"
import { LawPage } from "components/laws/LawPage"
import { LawPageProps, loadLawPage } from "components/laws/loadLaw"
import { createPage } from "components/page"

const Query = z.object({
  court: z.coerce.number(),
  /** A law by its year and chapter, "2026-113". */
  act: z.string().regex(/^\d{4}-\d+$/)
})

/** What a law does and how it became one. */
export default createPage<LawPageProps>({
  titleI18nKey: "titles.law",
  head: ({ law }, t) => {
    const title = law.person ? law.title : shortTitle(law.title)
    return {
      title,
      description: t("laws:head.description", {
        title: law.title,
        chapter: t("laws:chapter", { chapter: law.chapter, year: law.year })
      }),
      image: SITE_PICTURE
    }
  },
  Page: props => <LawPage {...props} />
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().legislatureWrapped) return { notFound: true }
  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  // A law's record is finished; the CDN holds a copy for ten minutes, as it
  // does the list of laws.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=600, stale-while-revalidate=3600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const [page, translations] = await Promise.all([
    loadLawPage(query.data.court, query.data.act),
    serverSideTranslations(locale, [
      "auth",
      "billStatus",
      "common",
      "footer",
      "homepage",
      "issues",
      "laws"
    ])
  ])
  if (!page) return { notFound: true }
  return { props: { ...page, ...translations } }
}
