import styled from "styled-components"
import { TabBlock } from "components/LegislatorProfile/LegislatorComponents"
import { useTranslation } from "next-i18next"
import {
  StyledBillId,
  StyledRecentBillsFooter,
  StyledSubSectionHeaders,
  StyledSubsectionTable,
  StyledSubsectionTableColumnData,
  StyledSubsectionTableColumnHeader,
  StyledSubtopicTag,
  StyledTitleCell,
  StyledTopicLink
} from "../StyledComponents/BillStyledComponents"
import { RecentSponsoredBill } from "functions/src/members/memberBillSummary"
import { billSearchByPrimarySponsor, Internal, maple } from "components/links"
import { MemberContent } from "components/db"
import { formatBillId } from "components/formatting"
import { useAsync } from "react-async-hook"
import { BillStanding } from "components/LegislatorProfile/BillStanding"
import { readAliveAs } from "components/issues/histories"
import { loadBills } from "components/LegislatorProfile/data/loadBills"

const StandingNote = styled.p`
  font-size: 0.75rem;
  color: #64748b;
  margin: 0;
  padding: 0.75rem 1.25rem;
`

export const RecentBills = ({
  bills,
  billCount,
  court,
  member
}: {
  bills: RecentSponsoredBill[]
  billCount: number
  court: number
  member: MemberContent
}) => {
  const { t } = useTranslation("legislators")

  // Each bill's history, for "where it stands". The table shows without it
  // if the read fails.
  const ids = bills.map(bill => bill.id).join(",")
  const histories = useAsync(
    (c: number, k: string) =>
      k ? loadBills(c, k.split(",")).catch(() => []) : Promise.resolve([]),
    [court, ids]
  )
  // A bill set aside whose companion was not is not the end of the proposal.
  const alive = useAsync(
    (c: number, read: typeof histories.result) =>
      readAliveAs(
        c,
        (read ?? []).map(({ id, content, history }) => ({
          id,
          title: content.Title,
          actions: (history ?? []).map(h => h.Action)
        }))
      ).catch(() => new Map<string, string>()),
    [court, histories.result]
  ).result
  const aliveOf = (id: string) => {
    const under = alive?.get(id)
    return under ? { court, id: under } : undefined
  }
  const withHistory = new Map((histories.result ?? []).map(b => [b.id, b]))

  return (
    <div>
      <StyledSubSectionHeaders>
        {t("profiles.recentSponsoredBills.header")}
      </StyledSubSectionHeaders>
      <TabBlock>
        <StyledSubsectionTable>
          <thead>
            <tr>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.recentSponsoredBills.bill")}
              </StyledSubsectionTableColumnHeader>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.recentSponsoredBills.title")}
              </StyledSubsectionTableColumnHeader>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.recentSponsoredBills.status")}
              </StyledSubsectionTableColumnHeader>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.recentSponsoredBills.topics")}
              </StyledSubsectionTableColumnHeader>
            </tr>
          </thead>
          <tbody>
            {bills.map(bill => (
              <tr key={bill.id}>
                <StyledSubsectionTableColumnData>
                  <StyledBillId>
                    <Internal href={maple.bill({ court, id: bill.id })}>
                      {formatBillId(bill.id)}
                    </Internal>
                  </StyledBillId>
                </StyledSubsectionTableColumnData>
                <StyledSubsectionTableColumnData>
                  <StyledTitleCell>{bill.title}</StyledTitleCell>
                </StyledSubsectionTableColumnData>
                <StyledSubsectionTableColumnData>
                  {withHistory.has(bill.id) && (
                    <BillStanding
                      bill={withHistory.get(bill.id)!}
                      alive={aliveOf(bill.id)}
                    />
                  )}
                </StyledSubsectionTableColumnData>
                <StyledSubsectionTableColumnData>
                  {bill.topic && (
                    <StyledSubtopicTag>{bill.topic}</StyledSubtopicTag>
                  )}
                </StyledSubsectionTableColumnData>
              </tr>
            ))}
          </tbody>
        </StyledSubsectionTable>
        {histories.result && histories.result.length > 0 && (
          <StandingNote>{t("record.bills.stageNote")}</StandingNote>
        )}
        <StyledRecentBillsFooter>
          <StyledTopicLink href={billSearchByPrimarySponsor(court, member)}>
            {t("profiles.recentSponsoredBills.viewBills", {
              number: billCount
            })}
          </StyledTopicLink>
        </StyledRecentBillsFooter>
      </TabBlock>
    </div>
  )
}
