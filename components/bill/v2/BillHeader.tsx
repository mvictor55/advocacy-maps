import { Cosponsors } from "components/bill/Cosponsors"
import { Bill, useMember } from "components/db"
import { dateInFuture } from "components/db/events"
import { useFlags } from "components/featureFlags"
import { formatBillId } from "components/formatting"
import {
  CommitteeLink,
  External,
  Internal,
  LegislatorLink,
  maple
} from "components/links"
import { sessionYears } from "components/issues/session"
import { FOLLOW_PLACE, sponsorOf } from "functions/src/shared"
import { FollowBillButton } from "components/shared/FollowButton"
import { FollowChoices } from "./FollowChoices"
import { fromUnixTime } from "date-fns"
import { last } from "lodash"
import { useTranslation } from "next-i18next"
import { Fragment } from "react"
import styled from "styled-components"
import { useAuth } from "components/auth"
import { OverlayTrigger, Tooltip } from "components/bootstrap"
import { oneLineActionText, plainActionText } from "./actionText"
import { formatHearingDate, formatHistoryDate } from "./dates"
import { DraftOrigin } from "./newDraft"
import { BillHearing, heardWith } from "./useBillHearings"
import LearnBreadcrumb from "components/learn/LearnBreadcrumb"
import { SectionLink } from "./SectionLink"
import type { ProposalNow } from "components/issues/proposalNow"
import { ProposalNowLines } from "./ProposalNow"
import { hearingOnRecord, StandsWords, useStandsSummary } from "./WhereItStands"

/** The Legislature's `Type` for a sponsor that is a committee, and for a
 * public or special request (MemberReference, components/db/bills.ts). */
const SPONSOR_COMMITTEE = 2
const SPONSOR_REQUESTS = [3, 4]

const NumberLine = styled.div`
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--maple-brand-primary);

  a {
    color: inherit;
  }
`

const Title = styled.h1`
  font-size: 1.6rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--maple-text-strong);
  margin: var(--maple-space-xs) 0 var(--maple-space-sm);

  @media (max-width: 575.98px) {
    font-size: 1.3rem;
  }
`

/** The plain-language status, as MAPLE's half-pill navy flag (today's
 * bill page shows the latest action the same way). */
const StatusFlag = styled.div`
  display: inline-block;
  max-width: 100%;
  background: var(--bs-secondary);
  color: var(--maple-text-inverse);
  border-radius: var(--maple-radius-pill) 0 0 var(--maple-radius-pill);
  padding: 0.4rem var(--maple-space-lg) 0.4rem var(--maple-space-xl);
  font-size: 1.1rem;
  font-weight: 600;
  line-height: 1.3;
  cursor: default;

  a {
    color: inherit;
  }

  &:focus-visible {
    outline: 3px solid var(--maple-focus-border);
    outline-offset: 2px;
  }
`

const FlagColumn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--maple-space-sm);
  flex-shrink: 0;
  max-width: 45%;

  @media (max-width: 767.98px) {
    max-width: 100%;
    align-items: flex-start;
  }
`

const LatestAction = styled.p`
  font-size: 0.9rem;
  color: var(--maple-text-body);
  margin: 0 0 var(--maple-space-sm);

  b {
    color: var(--maple-text-strong);
  }
`

const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--maple-space-sm) var(--maple-space-xl);
  font-size: 0.9rem;
  color: var(--maple-text-body);
  align-items: center;

  b {
    color: var(--maple-text-strong);
    font-weight: 600;
  }

  a {
    color: var(--maple-brand-primary);
  }

  .sponsor-photo {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    object-fit: cover;
    margin-right: 0.4rem;
    vertical-align: middle;
    background: var(--maple-color-gray-subtle-bg);
  }
`

const TopRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--maple-space-md);

  @media (max-width: 767.98px) {
    flex-direction: column;
    /* The status sits under the title there: room before the next line. */
    margin-bottom: var(--maple-space-sm);
  }
`

const DraftLine = styled.p`
  font-size: 0.9rem;
  color: var(--maple-text-body);
  margin: var(--maple-space-sm) 0 0;
`

/** Bill numbers in a sentence, each linking to its page in the same court. */
export function BillLinks({
  court,
  ids,
  max
}: {
  court: number
  ids: string[]
  /** List this many, then "and N others". */
  max?: number
}) {
  const { t } = useTranslation(["billPage", "common"])
  const shown = max !== undefined && ids.length > max ? ids.slice(0, max) : ids
  const rest = ids.length - shown.length
  return (
    <>
      {shown.map((id, i) => (
        <Fragment key={id}>
          {i > 0 &&
            (i === shown.length - 1 && rest === 0
              ? ` ${t("billPage:list.and")} `
              : ", ")}
          <Internal href={maple.bill({ court, id })}>
            {formatBillId(id)}
          </Internal>
        </Fragment>
      ))}
      {rest > 0 && <> {t("common:bill.and_others", { count: rest })}</>}
    </>
  )
}

export function BillHeader({
  bill,
  isBallotMeasure,
  draft,
  hearings,
  proposal
}: {
  bill: Bill
  isBallotMeasure: boolean
  draft?: DraftOrigin
  /** The bill's hearing documents, once loaded. */
  hearings?: BillHearing[]
  /** The proposal the bill is of: undefined until read, and null where it has
   * none. */
  proposal?: ProposalNow | null
}) {
  const { t } = useTranslation(["billPage", "common"])
  const flags = useFlags()
  const { user } = useAuth()
  const latestHearing = hearings?.find(h => h.date)
  const heardWithCount = hearings
    ? new Set(
        hearings.flatMap(h => heardWith(h, bill.id).map(b => b.BillNumber))
      ).size
    : 0

  const latest = last(bill.history)
  const summary = useStandsSummary(
    bill,
    hearingOnRecord(bill, hearings).hearingIso
  )
  const stands = <StandsWords summary={summary} court={bill.court} />
  // The record's own line for how the bill came out, else its latest.
  const { status } = summary
  const recorded = status?.action
    ? { on: status.date, action: status.action }
    : latest && { on: latest.Date, action: latest.Action }
  const primary = sponsorOf(bill.content)
  const sponsorIsMember =
    !!primary &&
    primary.Type !== SPONSOR_COMMITTEE &&
    !SPONSOR_REQUESTS.includes(primary.Type)
  // Whether MAPLE has the sponsor in this session's list, and so a page for
  // them; looked up only where MAPLE's legislator pages are on.
  const { member: sponsorMember } = useMember(
    bill.court,
    flags.legislators && sponsorIsMember ? primary.Id : undefined
  )
  const cosponsors = bill.content.Cosponsors.filter(s => s.Id !== primary?.Id)
  const committee = bill.currentCommittee
  const hearingSoon =
    bill.nextHearingAt && dateInFuture(bill.nextHearingAt)
      ? fromUnixTime(bill.nextHearingAt.seconds)
      : undefined

  return (
    <header>
      {/* The site's breadcrumb, as on a legislator's page; "Bills" is the
          way back to the list. */}
      <LearnBreadcrumb
        eyebrow={t("billPage:breadcrumb.bills")}
        eyebrowHref="/bills"
        section={formatBillId(bill.id)}
      />
      <TopRow>
        <div>
          <NumberLine>
            <External
              href={`https://malegislature.gov/Bills/${bill.court}/${bill.id}`}
            >
              {formatBillId(bill.id)}
            </External>
            {" · "}
            {t("billPage:header.session", {
              session: sessionYears(bill.court)
            })}
          </NumberLine>
          <Title>{bill.content.Title}</Title>
        </div>
        <FlagColumn id={FOLLOW_PLACE}>
          {/* The bill's own status alone reads as the end of it where the
              proposal has gone on under another number. */}
          {proposal?.moved ? (
            <ProposalNowLines
              billId={bill.id}
              stands={stands}
              proposal={proposal}
            />
          ) : !recorded ? null : summary.term ? (
            <StatusFlag>{stands}</StatusFlag>
          ) : (
            <OverlayTrigger
              placement="bottom"
              overlay={
                <Tooltip id="bill-latest-action">
                  {t("billPage:header.latestActionTooltip", {
                    date: formatHistoryDate(recorded.on)
                  })}
                  <br />
                  {plainActionText(recorded.action)}
                </Tooltip>
              }
            >
              <StatusFlag tabIndex={0}>{stands}</StatusFlag>
            </OverlayTrigger>
          )}
          {/* A bill with no proposal page has the one button, for the bill. */}
          {flags.notifications &&
            (proposal !== null && flags.issuePages ? (
              <FollowChoices
                bill={bill}
                proposal={proposal}
                joins={flags.proposalUpdates}
              />
            ) : (
              user && <FollowBillButton bill={bill} />
            ))}
        </FlagColumn>
      </TopRow>

      {latest ? (
        <LatestAction>
          <b>{t("billPage:header.latestAction")}</b>
          {latest.Date && <> ({formatHistoryDate(latest.Date)})</>}:{" "}
          {oneLineActionText(latest.Action)}
        </LatestAction>
      ) : (
        <LatestAction>{t("billPage:header.noHistory")}</LatestAction>
      )}

      <Meta>
        {!isBallotMeasure && primary && (
          <span>
            {t("billPage:header.sponsor")}:{" "}
            {/* A committee can be the sponsor (a budget, a committee's own
                draft): it has a committee page and no photo. A request from
                outside the Legislature has neither. */}
            {primary.Type === SPONSOR_COMMITTEE ? (
              <b>
                <CommitteeLink court={bill.court} code={primary.Id}>
                  {primary.Name}
                </CommitteeLink>
              </b>
            ) : SPONSOR_REQUESTS.includes(primary.Type) ? (
              <b>{primary.Name}</b>
            ) : (
              <>
                <img
                  className="sponsor-photo"
                  src={`https://malegislature.gov/Legislators/Profile/170/${primary.Id}.jpg`}
                  alt=""
                  aria-hidden="true"
                />
                <b>
                  <LegislatorLink
                    court={bill.court}
                    memberCode={primary.Id}
                    known={!!sponsorMember}
                  >
                    {primary.Name}
                  </LegislatorLink>
                </b>
              </>
            )}
          </span>
        )}
        {committee && (
          <span>
            {t("billPage:header.committee")}:{" "}
            <b>
              <CommitteeLink court={bill.court} code={committee.id}>
                {committee.name}
              </CommitteeLink>
            </b>
          </span>
        )}
        {hearingSoon ? (
          <span>
            <b>
              {t("common:bill.hearing_scheduled_for", { date: hearingSoon })}
            </b>
          </span>
        ) : (
          latestHearing && (
            <span>
              {t("billPage:header.hearing")}:{" "}
              <b>
                <SectionLink tab="hearing">
                  {formatHearingDate(latestHearing.date)}
                </SectionLink>
              </b>
            </span>
          )
        )}
        {heardWithCount > 0 && (
          <span>
            <SectionLink tab="hearing">
              {t("billPage:header.heardWith", { count: heardWithCount })}
            </SectionLink>
          </span>
        )}
        {!isBallotMeasure && cosponsors.length > 0 && (
          <span>
            <Cosponsors bill={bill}>
              {t("billPage:header.cosponsors", { count: cosponsors.length })}
            </Cosponsors>
          </span>
        )}
      </Meta>

      {draft && (
        <DraftLine>
          {t(
            draft.kind === "newDraft"
              ? "billPage:header.newDraftOf"
              : "billPage:header.substitutedFor"
          )}{" "}
          <BillLinks court={bill.court} ids={draft.billIds} />
        </DraftLine>
      )}
    </header>
  )
}
