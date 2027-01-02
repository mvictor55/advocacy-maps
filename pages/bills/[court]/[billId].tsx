import { BillAmendments, loadBillAmendments } from "components/amendments/load"
import { ConferenceSummary } from "components/conference/types"
import { loadConferenceForBill } from "components/conference/load"
import { BillPageV2 } from "components/bill/v2"
import { BallotRecordProvider } from "components/bill/v2/ballotRecord"
import { dbService } from "components/db/api"
import { getBallotRecord } from "components/db/ballotRecords"
import { flags, useFlags } from "components/featureFlags"
import { InCarrier, loadInCarriers } from "components/issues/omnibus"
import { BallotRecord, isInitiativePetition } from "functions/src/shared"
import { GetServerSideProps } from "next"
import { z } from "zod"
import { BillDetails } from "../../../components/bill"
import { Bill } from "../../../components/db"
import { formatBillId } from "../../../components/formatting"
import { createPage } from "../../../components/page"
import { usePublishService } from "../../../components/publish/hooks"
import { serverSideTranslations } from "next-i18next/serverSideTranslations"

const Query = z.object({ court: z.coerce.number(), billId: z.string({}) })

export default createPage<{
  bill: Bill
  conference: ConferenceSummary | null
  inCarriers: InCarrier[]
  amendments: BillAmendments | null
  ballot: BallotRecord | null
}>({
  titleI18nKey: "titles.bill",
  head: ({ bill }, t) => {
    const names = {
      billNumber: formatBillId(bill.id),
      title: bill.content.Title
    }
    return {
      title: t("head.bill_title", names),
      description: t("head.bill_description", names)
    }
  },
  Page: ({ bill, conference, inCarriers, amendments, ballot }) => {
    const { billPageV2 } = useFlags()
    return (
      <>
        <usePublishService.Provider />
        {billPageV2 ? (
          <BallotRecordProvider value={ballot}>
            <BillPageV2
              bill={bill}
              conference={conference}
              inCarriers={inCarriers}
              amendments={amendments}
            />
          </BallotRecordProvider>
        ) : (
          <BillDetails bill={bill} conference={conference} />
        )}
      </>
    )
  }
})

export const getServerSideProps: GetServerSideProps = async ctx => {
  ctx.res.setHeader(
    "Cache-Control",
    "public, s-maxage=10, stale-while-revalidate=59"
  )

  const locale = ctx.locale ?? ctx.defaultLocale ?? "en"

  const query = Query.safeParse(ctx.query)
  if (!query.success) return { notFound: true }
  const [bill, conference, inCarriers, amendments, translations] =
    await Promise.all([
      dbService().getBill(query.data),
      flags().conferences
        ? // The banner is secondary: a failed lookup must not fail the bill page.
          loadConferenceForBill(query.data.court, query.data.billId).catch(
            () => null
          )
        : null,
      flags().issuePages
        ? loadInCarriers(query.data.court, [query.data.billId]).catch(() => [])
        : [],
      flags().billPageV2
        ? loadBillAmendments(query.data.court, query.data.billId).catch(
            () => null
          )
        : null,
      serverSideTranslations(locale, [
        "auth",
        "billPage",
        "common",
        "footer",
        "lobbying",
        "testimony",
        "profile",
        "conferences",
        // The name of the bill's issue (components/issues/PartOfThread.tsx).
        ...(flags().issuePages ? ["issues"] : []),
        // The breadcrumb's label (components/learn/LearnBreadcrumb.tsx), and
        // the words for where a bill stands (components/bill/statusWords.ts).
        ...(flags().billPageV2 ? ["learn", "billStatus"] : [])
      ])
    ])
  if (!bill) return { notFound: true }
  // How an initiative petition came out is on its ballot question's record
  // more often than on its bill's. Unread, the page says it has no result.
  const ballot = isInitiativePetition(bill.history.map(h => h.Action))
    ? await getBallotRecord(bill.court, bill.id).catch(() => null)
    : null
  return {
    props: {
      bill: JSON.parse(JSON.stringify(bill)),
      conference,
      inCarriers,
      amendments,
      ballot,
      ...translations
    }
  }
}
