import { GetServerSideProps } from "next"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"
import { z } from "zod"
import { committeeHasPage } from "components/committees/load"
import { ConferenceSummary } from "components/conference/types"
import { loadConferenceForHearing } from "components/conference/load"
import { flags } from "components/featureFlags"
import { HearingDetails } from "components/hearing/HearingDetails"
import { hearingHead } from "components/hearing/hearingHead"
import { createPage } from "../../components/page"
import { fetchHearingData, HearingData } from "components/hearing/hearing"

const Query = z.object({ hearingId: z.coerce.number() })

export default createPage<{
  hearingData: HearingData
  conference: ConferenceSummary | null
  /** Whether `livePagePolish` is on for this visit: the title then names
   * the committee and the day. */
  polish: boolean
  /** Whether its committee has a page here: not every one does
   * (components/committees/pages.ts). */
  committeePage: boolean
}>({
  titleI18nKey: "navigation.hearing",
  head: ({ hearingData, polish }, t) =>
    polish ? hearingHead(hearingData, t) : {},
  Page: ({ hearingData, conference, committeePage }) => {
    return (
      <HearingDetails
        hearingData={hearingData}
        conference={conference}
        committeeHasPage={committeePage}
      />
    )
  }
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=3600, stale-while-revalidate=3600"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  if (!flags().hearingsAndTranscriptions) return { notFound: true }

  if (!ctx.params || !ctx.params.hearingId) return { notFound: true }
  const hearingId = Array.isArray(ctx.params.hearingId)
    ? ctx.params.hearingId.join("-")
    : ctx.params.hearingId
  const hearingData = await fetchHearingData(hearingId)
  if (!hearingData) return { notFound: true }

  const { committeeCode, generalCourtNumber } = hearingData
  const [conference, committeePage, translations] = await Promise.all([
    flags().conferences
      ? loadConferenceForHearing(
          hearingData.generalCourtNumber,
          hearingData.hearingId
        ).catch(() => null)
      : null,
    flags().committeePages && committeeCode && generalCourtNumber
      ? committeeHasPage(Number(generalCourtNumber), committeeCode).catch(
          () => false
        )
      : false,
    serverSideTranslations(locale, [
      "auth",
      "common",
      "footer",
      "hearing",
      "conferences",
      // The name of the hearing's issue (components/hearing/HearingIssueLink.tsx).
      ...(flags().issuePages ? ["issues"] : [])
    ])
  ])

  // As the page's own switches are read (useFlags): on or off by default,
  // or as the address says for this visit.
  const polish =
    "livePagePolish" in ctx.query
      ? ctx.query.livePagePolish === "enabled"
      : flags().livePagePolish

  return {
    props: {
      hearingData: hearingData,
      conference,
      polish,
      committeePage,
      ...translations
    }
  }
}
