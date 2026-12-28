import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import {
  goesBySubIssues,
  OTHER_PART,
  subIssueFrom
} from "../../functions/src/shared"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { issueOf } from "../getStarted/issues"
import { maple } from "../links"
import { hearingHref, issueHref, partHref } from "./address"
import type { CatalogHearing, SubIssuePageProps } from "./catalog"
import { FollowSubIssue } from "./FollowSubIssue"
import { Beside, useHearingName } from "./HearingMenu"
import { namesOfHearing } from "./hearingNames"
import { Filed, Testify, Top } from "./HearingThreads"
import { HowMade } from "./HowMade"
import { formatDate, Line, Section, SectionTitle } from "./IssueDetails"
import { IssueVoices } from "./IssueVoices"
import { ProposalList } from "./ProposalList"
import { SessionNote, SessionSwitch } from "./SessionNote"
import { sessionOver, sessionYears } from "./session"
import { SubIssueMenu } from "./SubIssueMenu"
import { Trail } from "./Trail"
import { usePartName } from "./usePartName"

/** Some hearings, each by its day and committee, and what the committee
 * called it. Each opens MAPLE's page of the hearing, which has its video, the
 * search of what was said and the bills it heard. */
function HearingLinks({ hearings }: { hearings: CatalogHearing[] }) {
  const { t, i18n } = useTranslation("issues")
  return (
    <Filed>
      {hearings.map(hearing => {
        const { name, title } = namesOfHearing(hearing)
        const date = formatDate(
          DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
          i18n.language,
          DateTime.DATE_FULL
        )
        return (
          <li key={hearing.id} className="mt-2">
            <DottedInternal href={maple.hearing({ eventId: hearing.id })}>
              {hearing.startsAt > Date.now()
                ? t("sub_issue.to_come", { date })
                : date}
            </DottedInternal>
            <br />
            {[hearing.committee, title ?? name].filter(Boolean).join(" · ")}
          </li>
        )
      })}
    </Filed>
  )
}

/**
 * The page of a part of an issue that goes by sub-issues: the issue's page
 * (IssueCatalog.tsx) narrowed to the proposals sorted into it, what it
 * covers, and the button to follow it. Early in a session it can have none;
 * it says so, and points to what was heard on it last session.
 *
 * The bills that fit no sub-issue, and those not sorted yet, have a page like
 * it with no button: following unrelated bills together would bring news
 * nobody asked for. Each of them can be followed on its own.
 */
export function SubIssuePage({
  court,
  issueKey,
  part,
  name,
  covers,
  proposals,
  voices,
  menu,
  hearings,
  before
}: SubIssuePageProps) {
  const { t } = useTranslation("issues")
  const nameOf = useHearingName()
  const title = usePartName()(issueKey, part, name)
  const over = sessionOver(court)
  const issueName = t(`catalog.issues.${issueKey}`)
  const count = proposals?.length ?? 0
  const session = sessionYears(court)
  // The same part in another session or, where the issue goes by its hearings
  // there, the hearing this one stands for.
  const elsewhere = (other: number) =>
    goesBySubIssues(other, issueKey)
      ? partHref(other, issueKey, part)
      : part && subIssueFrom(part)
      ? hearingHref(other, issueKey, part)
      : issueHref(other, issueKey)
  return (
    <PageColumn>
      <Trail
        court={court}
        topic={issueOf(issueKey).topic}
        issue={{ id: issueKey, name: issueName }}
      />
      <Top as="header">
        <div>
          {/* Bills nobody has sorted are in no part of the issue. */}
          <Eyebrow>
            {part === null
              ? issueName
              : t("sub_issue.eyebrow", { issue: issueName })}
          </Eyebrow>
          <Title>{title}</Title>
          {covers && <Line>{covers}</Line>}
          {!name && (
            <Line>
              {t(
                part === OTHER_PART
                  ? "sub_issue.other.lead"
                  : "sub_issue.unsorted.lead",
                { issue: issueName }
              )}
            </Line>
          )}
          <Line>
            {count > 0
              ? t("sub_issue.so_far", { count, session })
              : over
              ? t("sub_issue.empty_over", { session })
              : t(part ? "sub_issue.empty" : "sub_issue.none")}
          </Line>
          <SessionSwitch court={court} hrefOf={elsewhere} />
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">
            {t(count > 0 ? "hearing.your.title" : "sub_issue.your.title")}
          </h2>
          {over
            ? t("hearing.your.over")
            : t(
                !part
                  ? "sub_issue.your.each"
                  : count > 0
                  ? "sub_issue.your.body"
                  : "sub_issue.your.empty"
              )}
          {part && name ? (
            <FollowSubIssue
              ended={over}
              count={count}
              subIssue={{
                court,
                issueId: issueKey,
                subIssueId: part,
                name,
                billIds: Array.from(
                  new Set((proposals ?? []).flatMap(p => p.numbers))
                )
              }}
            />
          ) : null}
        </Testify>
      </Top>
      <SessionNote court={court} hrefOf={elsewhere} />
      <Beside>
        <SubIssueMenu
          court={court}
          issueKey={issueKey}
          menu={menu}
          current={part}
        />
        <div>
          {proposals === null ? (
            <Line>{t("list.unread")}</Line>
          ) : (
            proposals.length > 0 && (
              <ProposalList
                court={court}
                issueKey={issueKey}
                proposals={proposals}
              />
            )
          )}
          {voices && (
            <IssueVoices court={court} issueKey={issueKey} voices={voices} />
          )}
          {hearings.length > 0 && (
            <Section aria-labelledby="hearings-title" className="mt-4 mb-0">
              <SectionTitle id="hearings-title">
                {t("sub_issue.hearings")}
              </SectionTitle>
              <Line>{t("sub_issue.hearings_lead")}</Line>
              <HearingLinks hearings={hearings} />
            </Section>
          )}
          {before.hearings.length > 0 && (
            <Section aria-labelledby="before-title" className="mt-4 mb-0">
              <SectionTitle id="before-title">
                {t("sub_issue.before", { session: sessionYears(before.court) })}
              </SectionTitle>
              <Line>{t("sub_issue.before_lead")}</Line>
              <Filed>
                {before.hearings.map(hearing => (
                  <li key={hearing.id} className="mt-1">
                    <DottedInternal
                      href={hearingHref(before.court, issueKey, hearing.id)}
                    >
                      {nameOf(hearing.label, hearing.startsAt)}
                    </DottedInternal>
                  </li>
                ))}
              </Filed>
            </Section>
          )}
          <HowMade court={court} issueKey={issueKey} />
        </div>
      </Beside>
    </PageColumn>
  )
}
