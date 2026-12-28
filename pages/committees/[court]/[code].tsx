import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { CommitteePage } from "components/committees/CommitteePage"
import { committeeHead } from "components/committees/head"
import { CommitteePageProps, loadCommittee } from "components/committees/load"
import { committeeSessions } from "components/committees/pages"
import { onlyWords } from "components/committees/words"
import { flags } from "components/featureFlags"
import { committeeURL } from "components/links"
import { createPage } from "components/page"

const Query = z.object({
  court: z.coerce.number().refine(court => committeeSessions.includes(court)),
  /** "H34", "J28": a chamber's letter and the Legislature's number. */
  code: z.string().regex(/^[A-Za-z]{1,2}[0-9x]{2}$/)
})

export default createPage<CommitteePageProps>({
  titleI18nKey: "titles.committee",
  head: (props, t) => committeeHead(props, t),
  // Its own state for each committee: the list chosen and what is searched.
  Page: props => <CommitteePage key={props.code} {...props} />
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().committeePages) return { notFound: true }
  const query = Query.safeParse(ctx.params)
  if (!query.success) return { notFound: true }
  const { court, code } = query.data

  // MAPLE reads the committees once a day and bills a few times, so the CDN
  // holds a copy for five minutes, as it does of an issue's page.
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600"
  )
  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"
  const [committee, translations] = await Promise.all([
    loadCommittee(court, code),
    serverSideTranslations(locale, [
      "auth",
      "billPage",
      // The words for where a bill stands (components/bill/statusWords.ts).
      "billStatus",
      "committees",
      // What each committee does.
      "committeeWork",
      "common",
      "footer",
      "issues"
    ])
  ])
  if (!committee) return { notFound: true }
  // One of the Legislature's committees with no page here: no bills, or a
  // temporary one. A link that could not tell (pages.ts) still gets there.
  if (committee === "official")
    return {
      redirect: { destination: committeeURL(code, court), permanent: false }
    }
  return {
    props: {
      ...committee,
      ...onlyWords(translations, {
        billPage: "votes",
        committeeWork: code,
        issues: "catalog.issues"
      })
    }
  }
}
