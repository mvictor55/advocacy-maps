import { useMemo, useState } from "react"
import { useTranslation } from "next-i18next"
import { useAsync } from "react-async-hook"
import {
  StyledBillsByTopic,
  StyledBillsByTopicHeader,
  StyledBillsByTopicHeaderSubtitle,
  StyledBillsByTopicHeaderTitle,
  StyledCountLabel,
  StyledSubtopicContainer,
  StyledTopicMeta,
  StyledTopicName,
  StyledTopicRow,
  StyledSubtopicTag,
  StyledTopicNameBox,
  StyledTopicLink
} from "../StyledComponents/BillStyledComponents"
import {
  BillGroupSummary,
  MemberBillSummary
} from "functions/src/members/memberBillSummary"
import { BillFilter, BillFilterButtons } from "./BillFilterButtons"
import { billSearchByTopicLinkAndSponsorType } from "components/links"
import { MemberContent } from "components/db"
import { usesSubIssues } from "functions/src/shared"
import { groupBillsByIssue } from "../../../data/billsByIssue"
import { loadHearingsHeard } from "../../../data/loadHearingsHeard"
import { memberBillIds } from "../../../data/memberBills"

const BillsByTopicContainer = ({
  billGroup,
  selectedFilter,
  court,
  member
}: {
  billGroup: BillGroupSummary
  selectedFilter: BillFilter
  court: number
  member: MemberContent
}) => {
  const { t } = useTranslation("legislators")
  const filterLabel =
    selectedFilter === "all"
      ? t("All")
      : selectedFilter === "sponsored"
      ? t("profiles.primarySponsor")
      : t("profiles.coSponsor")

  const topicGroups = billGroup.topics
  let sponsorType =
    selectedFilter === "all"
      ? "all"
      : selectedFilter === "sponsored"
      ? "primarySponsor"
      : "cosponsors"

  return (
    <StyledBillsByTopic>
      <StyledBillsByTopicHeader>
        <StyledBillsByTopicHeaderTitle>
          {t("profiles.billsByTopic")}
        </StyledBillsByTopicHeaderTitle>
        <StyledBillsByTopicHeaderSubtitle>
          {billGroup.count} {t("profiles.bills")} • {filterLabel}
        </StyledBillsByTopicHeaderSubtitle>
      </StyledBillsByTopicHeader>
      <div>
        {topicGroups.map(group => (
          <StyledTopicRow key={group.topic}>
            <StyledTopicMeta>
              <StyledTopicNameBox>
                <StyledTopicName>{group.topic}</StyledTopicName>
              </StyledTopicNameBox>
              <StyledCountLabel>
                {group.count} {t("profiles.bills")}
              </StyledCountLabel>
            </StyledTopicMeta>
            <StyledSubtopicContainer>
              {group.subtopics.map(({ topic, count }) => (
                <StyledTopicLink
                  key={topic}
                  href={billSearchByTopicLinkAndSponsorType(
                    court,
                    {
                      category: group.topic,
                      topic
                    },
                    member,
                    sponsorType
                  )}
                  aria-label={`${topic} (${count} bills)`}
                >
                  <StyledSubtopicTag>{topic}</StyledSubtopicTag>
                </StyledTopicLink>
              ))}
            </StyledSubtopicContainer>
          </StyledTopicRow>
        ))}
      </div>
    </StyledBillsByTopic>
  )
}

/** How many of an issue's hearings are named in its row; the issue's own
 * page lists them all. */
const HEARINGS_SHOWN = 4

/**
 * The same block by MAPLE's issues in place of the topic tags: each issue
 * whose hearings heard a bill of the legislator's, linked to the issue's
 * page, with the hearings that heard them.
 */
const BillsByIssueContainer = ({
  billGroup,
  selectedFilter,
  court,
  member
}: {
  billGroup: BillGroupSummary
  selectedFilter: BillFilter
  court: number
  member: MemberContent
}) => {
  const { t } = useTranslation("legislators")
  const { t: tIssues } = useTranslation("issues")
  const filterLabel =
    selectedFilter === "all"
      ? t("All")
      : selectedFilter === "sponsored"
      ? t("profiles.primarySponsor")
      : t("profiles.coSponsor")

  const hearings = useAsync(loadHearingsHeard, [court])
  const grouped = useMemo(() => {
    if (!hearings.result) return undefined
    const { lead, cosponsored } = memberBillIds(member ?? {})
    const ids =
      selectedFilter === "sponsored"
        ? lead
        : selectedFilter === "cosponsored"
        ? cosponsored
        : [...lead, ...cosponsored]
    return groupBillsByIssue(ids, hearings.result)
  }, [hearings.result, member, selectedFilter])
  // From the session after the 194th a sub-issue is no longer a hearing, so
  // the hearings are not offered as places to go.
  const linkHearings = !usesSubIssues(court)

  return (
    <StyledBillsByTopic>
      <StyledBillsByTopicHeader>
        <StyledBillsByTopicHeaderTitle>
          {t("profiles.byIssue.title")}
        </StyledBillsByTopicHeaderTitle>
        <StyledBillsByTopicHeaderSubtitle>
          {billGroup.count} {t("profiles.bills")} • {filterLabel}
        </StyledBillsByTopicHeaderSubtitle>
      </StyledBillsByTopicHeader>
      <div>
        {hearings.loading && (
          <StyledTopicRow>{t("profiles.loadingMsgs.loading")}</StyledTopicRow>
        )}
        {hearings.error && (
          <StyledTopicRow>{t("profiles.byIssue.failed")}</StyledTopicRow>
        )}
        {grouped && grouped.issues.length === 0 && (
          <StyledTopicRow>{t("profiles.byIssue.none")}</StyledTopicRow>
        )}
        {grouped?.issues.map(issue => (
          <StyledTopicRow key={issue.key}>
            <StyledTopicMeta>
              <StyledTopicNameBox>
                <StyledTopicName as="a" href={`/issues/${court}/${issue.key}`}>
                  {tIssues(`catalog.issues.${issue.key}`)}
                </StyledTopicName>
              </StyledTopicNameBox>
              <StyledCountLabel>
                {issue.count} {t("profiles.bills")}
              </StyledCountLabel>
            </StyledTopicMeta>
            {linkHearings && issue.hearings.length > 0 && (
              <StyledSubtopicContainer>
                {issue.hearings.slice(0, HEARINGS_SHOWN).map(hearing => (
                  <StyledTopicLink
                    key={hearing.id}
                    href={`/issues/${court}/${issue.key}/${hearing.id}`}
                  >
                    <StyledSubtopicTag>{hearing.name}</StyledSubtopicTag>
                  </StyledTopicLink>
                ))}
                {issue.hearings.length > HEARINGS_SHOWN && (
                  <StyledTopicLink
                    className="align-self-center"
                    href={`/issues/${court}/${issue.key}`}
                  >
                    {t("profiles.byIssue.moreHearings", {
                      count: issue.hearings.length - HEARINGS_SHOWN
                    })}
                  </StyledTopicLink>
                )}
              </StyledSubtopicContainer>
            )}
          </StyledTopicRow>
        ))}
        {grouped && (
          <StyledTopicRow>
            <StyledBillsByTopicHeaderSubtitle as="p" className="mb-0">
              {t("profiles.byIssue.how")}
              {grouped.unplaced > 0 &&
                ` ${t("profiles.byIssue.unplaced", {
                  count: grouped.unplaced
                })}`}
            </StyledBillsByTopicHeaderSubtitle>
          </StyledTopicRow>
        )}
      </div>
    </StyledBillsByTopic>
  )
}

export const BillsByTopic = ({
  summary,
  court,
  member,
  byIssue = false
}: {
  summary: MemberBillSummary
  court: number
  member: MemberContent
  /** Whether the bills are grouped by MAPLE's issues in place of the topic
   * tags (the issuesEverywhere flag). */
  byIssue?: boolean
}) => {
  // Opens on the bills the legislator filed. Most legislators cosponsor
  // hundreds, which bury their own. One who filed none opens on all.
  const [selectedFilter, setSelectedFilter] = useState<BillFilter>(
    summary.sponsored.count > 0 ? "sponsored" : "all"
  )
  const selectedGroup = summary[selectedFilter]
  const Container = byIssue ? BillsByIssueContainer : BillsByTopicContainer

  return (
    <>
      <BillFilterButtons
        summary={summary}
        selectedFilter={selectedFilter}
        onSelectFilter={setSelectedFilter}
      />
      <Container
        billGroup={selectedGroup}
        selectedFilter={selectedFilter}
        court={court}
        member={member}
      />
    </>
  )
}
