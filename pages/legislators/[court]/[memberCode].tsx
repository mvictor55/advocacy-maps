import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"

import { getMember } from "components/db/members"
import { flags } from "components/featureFlags"
import { LegislatorProfilePage } from "components/LegislatorProfile"
import {
  legislatorHead,
  LegislatorNamed
} from "components/LegislatorProfile/legislatorHead"
import { createPage } from "components/page"

const Query = z.object({
  court: z.coerce.number(),
  memberCode: z.string()
})

export default createPage<{
  court: number
  memberCode: string
  /** The legislator's name, office, district and party, for the title and
   * description a shared link shows; null where they could not be read. */
  named: LegislatorNamed | null
}>({
  titleI18nKey: "navigation.legislator",
  head: legislatorHead,
  Page: ({ court, memberCode }) => (
    <LegislatorProfilePage court={court} memberCode={memberCode} />
  )
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  if (!flags().legislators) {
    return { redirect: { destination: "/404", permanent: false } }
  }

  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300"
  )

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const [member, translations] = await Promise.all([
    // Only for the page's head, so that a link pasted somewhere shows who
    // the page is about without running the page. The page reads the member
    // again itself, and still opens where this read fails.
    getMember(query.data.court, query.data.memberCode).catch(() => undefined),
    serverSideTranslations(locale, [
      "auth",
      // The words for where a bill stands (components/bill/statusWords.ts).
      "billStatus",
      "common",
      "footer",
      // The names of the issues and of the topics they are under.
      "homepage",
      "issues",
      "learn",
      "legislators",
      "profile",
      "testimony"
    ])
  ])
  const named: LegislatorNamed | null = member?.Name
    ? {
        name: member.Name,
        branch: member.Branch ?? "",
        district: member.District ?? "",
        party: member.Party ?? ""
      }
    : null

  return { props: { ...query.data, named, ...translations } }
}
