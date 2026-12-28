import { TabBlock } from "../../LegislatorComponents"
import { useTranslation } from "next-i18next"
import {
  StyledSubSectionHeaders,
  StyledBillsTab
} from "./StyledComponents/BillStyledComponents"
import { MemberContent } from "components/db"
import { BillsByTopic } from "./Bills/BillsByTopic"
import { RecentBills } from "./Bills/RecentBills"
import { CommitteePositions } from "./Committees/CommitteePositions"
import { CommitteeHearings } from "./Committees/CommitteeHearings"
import { shortTitle } from "../../names"
import { MemberBillSummary } from "functions/src/members/memberBillSummary"

export function BillsTabContainer({
  member,
  summary,
  court,
  byIssue
}: {
  member: MemberContent
  summary: MemberBillSummary
  court: number
  /** Whether bills are grouped by MAPLE's issues, not the topic tags. */
  byIssue?: boolean
}) {
  const { t } = useTranslation("legislators")

  return (
    <StyledBillsTab>
      <BillsByTopic
        summary={summary}
        court={member?.GeneralCourtNumber}
        member={member}
        byIssue={byIssue}
      />
      <RecentBills
        bills={summary.recentSponsoredBills}
        billCount={summary.sponsored.count}
        member={member}
        court={court}
      />
      <CommitteePositions member={member} />
      {member?.Name && (
        <CommitteeHearings
          court={court}
          possessive={t("record.common.possessive", {
            title: shortTitle(member)
          })}
        />
      )}
    </StyledBillsTab>
  )
}
