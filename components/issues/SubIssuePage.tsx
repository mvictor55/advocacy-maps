import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { issueOf } from "../getStarted/issues"
import { CatalogHearing, hearingHref, SubIssuePageProps } from "./catalog"
import { FollowSubIssue } from "./FollowSubIssue"
import { Beside, useHearingName } from "./HearingMenu"
import { shortName } from "./hearingNames"
import { Filed, Testify, Top } from "./HearingThreads"
import { HowMade } from "./HowMade"
import { formatDate, Line, Section, SectionTitle } from "./IssueDetails"
import { IssueVoices } from "./IssueVoices"
import { ProposalList } from "./ProposalList"
import { SessionNote, SessionSwitch } from "./SessionNote"
import { sessionOver, sessionYears } from "./session"
import { SubIssueMenu } from "./SubIssueMenu"
import { goesOnAs, subIssueHref } from "./subIssues"
import { Trail } from "./Trail"

/** Some hearings, each by its name and day. */
function HearingLinks({
  court,
  issueKey,
  hearings
}: {
  court: number
  issueKey: string
  hearings: CatalogHearing[]
}) {
  const { i18n } = useTranslation("issues")
  const nameOf = useHearingName()
  return (
    <Filed>
      {hearings.map(hearing => (
        <li key={hearing.id} className="mt-1">
          <DottedInternal href={hearingHref(court, issueKey, hearing.id)}>
            {shortName(nameOf(hearing.label, hearing.startsAt))}
          </DottedInternal>
          {", "}
          {formatDate(
            DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
            i18n.language,
            DateTime.DATE_MED
          )}
        </li>
      ))}
    </Filed>
  )
}

/**
 * A sub-issue's page, from the 195th session on: its issue's page
 * (IssueCatalog.tsx) narrowed to the proposals placed under it, and the
 * button to follow it. Early in a session it can have none; it says so, and
 * points to what was heard on it last session.
 */
export function SubIssuePage({
  court,
  issueKey,
  id,
  name,
  proposals,
  voices,
  menu,
  hearings,
  before
}: SubIssuePageProps) {
  const { t } = useTranslation("issues")
  const over = sessionOver(court)
  const issueName = t(`catalog.issues.${issueKey}`)
  const count = proposals?.length ?? 0
  const session = sessionYears(court)
  // Next session's page, or the hearings where last session has no such page.
  const elsewhere = (other: number) =>
    goesOnAs(other, id)
      ? subIssueHref(other, { issue: issueKey, id })
      : hearingHref(other, issueKey, id)
  return (
    <PageColumn>
      <Trail
        court={court}
        topic={issueOf(issueKey).topic}
        issue={{ id: issueKey, name: issueName }}
      />
      <Top as="header">
        <div>
          <Eyebrow>{t("sub_issue.eyebrow", { issue: issueName })}</Eyebrow>
          <Title>{name}</Title>
          <Line>
            {count > 0
              ? t("sub_issue.so_far", { count, session })
              : t(over ? "sub_issue.empty_over" : "sub_issue.empty", {
                  session
                })}
          </Line>
          <SessionSwitch court={court} hrefOf={elsewhere} />
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">
            {t(count > 0 ? "hearing.your.title" : "sub_issue.your.title")}
          </h2>
          {over
            ? t("hearing.your.over")
            : t(count > 0 ? "sub_issue.your.body" : "sub_issue.your.empty")}
          <FollowSubIssue
            ended={over}
            count={count}
            subIssue={{
              court,
              issueId: issueKey,
              subIssueId: id,
              name,
              billIds: Array.from(
                new Set((proposals ?? []).flatMap(p => p.numbers))
              )
            }}
          />
        </Testify>
      </Top>
      <SessionNote court={court} hrefOf={elsewhere} />
      <Beside>
        <SubIssueMenu
          court={court}
          issueKey={issueKey}
          menu={menu}
          current={id}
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
              <HearingLinks
                court={court}
                issueKey={issueKey}
                hearings={hearings}
              />
            </Section>
          )}
          {before.hearings.length > 0 && (
            <Section aria-labelledby="before-title" className="mt-4 mb-0">
              <SectionTitle id="before-title">
                {t("sub_issue.before", { session: sessionYears(before.court) })}
              </SectionTitle>
              <Line>{t("sub_issue.before_lead")}</Line>
              <HearingLinks
                court={before.court}
                issueKey={issueKey}
                hearings={before.hearings}
              />
            </Section>
          )}
          <HowMade sorted />
        </div>
      </Beside>
    </PageColumn>
  )
}
