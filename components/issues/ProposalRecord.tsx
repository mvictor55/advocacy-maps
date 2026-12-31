import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { MANY_SUBJECTS, OTHER_PART, placesOf } from "../../functions/src/shared"
import { noticeUrl } from "../committees/official"
import { Card, CardTitle, DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import type { IssueKey } from "../getStarted/issues"
import { External, siteUrl } from "../links"
import { FEEDBACK_EMAIL } from "../shared/CopyEmail"
import { issueHref, partHref, proposalHref } from "./address"
import { FromTag } from "./FromTag"
import { Label, LabelsExplained } from "./Labels"
import type { ProposalPart } from "./loadProposal"
import { RecordHearing, recordDay, SentTo } from "./record"
import { HeardLine } from "./RecordLines"
import { usePartName } from "./usePartName"

/** What the Legislature's record says of a proposal, for its page. Nothing in
 * it is written or picked by AI. */
export type ProposalRecordRead = {
  /** Every hearing any of its bills was at, the earliest first. */
  hearings: (RecordHearing & { id: number })[]
  /** The committee it was sent to, where it has had no hearing. */
  sentTo: SentTo | null
  /** The code of the committee that has it, where it has had no hearing. */
  committeeCode: string | null
  /** Its bills, the furthest along first, and who filed each. */
  bills: { id: string; sponsor: string | null }[]
  /** The issues MAPLE chose to list it under as well. */
  chosen: IssueKey[]
}

const Boxes = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  margin: 1rem 0;

  @media (min-width: 48rem) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`

const Box = styled(Card)`
  margin: 0;

  h2 {
    margin-bottom: 0.25rem;
  }
  dl {
    margin: 0;
  }
  dt {
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--maple-text-muted);
  }
  dd {
    margin: 0.125rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-strong);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  a {
    display: inline-block;
    padding: 0.125rem 0;
  }
`

const Note = styled.p`
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

const Places = styled.ul`
  li {
    padding: 0.75rem 0;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  li + li {
    border-top: 1px solid var(--maple-surface-border);
  }
  li > a {
    font-weight: 600;
  }
  p {
    margin: 0;
  }
  li > a {
    margin-right: 0.5rem;
  }
`

/** The record of a proposal, and beside it every place it is on MAPLE, each
 * with what put it there. */
export function ProposalRecord({
  court,
  parts,
  billId,
  name,
  title,
  record,
  labels
}: {
  court: number
  /** Its sub-issues, or what it has instead; none for one in no issue. */
  parts: ProposalPart[]
  /** The bill the page's address names. */
  billId: string
  /** What the proposal is called, for a report of a wrong place. */
  name: string
  /** Its title in the Legislature's words, where MAPLE has it. */
  title?: string | null
  record: ProposalRecordRead
  labels: Label[]
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const { hearings, sentTo, bills } = record
  const places = placesOf(
    hearings.length > 0
      ? hearings.map(({ code }) => code)
      : [record.committeeCode],
    parts.map(({ issue, id }) => ({ issue, part: id })),
    record.chosen
  )
  const placeWhy = (part: ProposalPart): string =>
    part.id === null
      ? t("record.why.unsorted")
      : part.id === MANY_SUBJECTS
      ? t("record.why.many")
      : part.id === OTHER_PART
      ? t("record.why.other")
      : part.covers ?? ""
  const heardBy = (code: string) =>
    hearings.find(hearing => hearing.code === code)
  const report = `mailto:${FEEDBACK_EMAIL}?${new URLSearchParams({
    subject: t("record.report_subject", { bill: formatBillId(billId) }),
    body: `${name}\n${siteUrl(proposalHref(court, billId))}\n\n`
  })
    .toString()
    // A mail program reads a plus sign as one.
    .replace(/\+/g, "%20")}`
  return (
    <Boxes>
      <Box as="section" aria-labelledby="record-title">
        <CardTitle id="record-title">{t("record.box.title")}</CardTitle>
        <Note>{t("record.box.lead")}</Note>
        <dl>
          {title && (
            <>
              <dt>{t("record.box.official_title")}</dt>
              <dd>{title}</dd>
            </>
          )}
          <dt>{t("record.box.committee")}</dt>
          {hearings.map(hearing => (
            <dd key={hearing.id}>
              <HeardLine hearing={hearing} />{" "}
              <External href={noticeUrl(hearing.id)}>
                {t("record.box.hearing")}
              </External>
            </dd>
          ))}
          {hearings.length === 0 && (
            <dd>
              {sentTo
                ? sentTo.date
                  ? t("record.sent", {
                      committee: sentTo.committee,
                      date: recordDay(sentTo.date)
                    })
                  : t("record.sent_undated", { committee: sentTo.committee })
                : t("record.box.no_hearing")}
            </dd>
          )}
          <dt>{t("record.box.bills")}</dt>
          {bills.map(({ id, sponsor }) => (
            <dd key={id}>
              <External href={`https://malegislature.gov/Bills/${court}/${id}`}>
                {formatBillId(id)}
              </External>
              {sponsor && t("record.box.sponsor", { sponsor })}
            </dd>
          ))}
        </dl>
      </Box>
      <Box as="section" aria-labelledby="places-title">
        <CardTitle id="places-title">{t("record.places.title")}</CardTitle>
        {places.length === 0 && <Note>{t("record.places.none")}</Note>}
        <Places>
          {places.map(place => {
            const issueName = t(`catalog.issues.${place.issue}`)
            const committee =
              place.committeeCode &&
              (heardBy(place.committeeCode) ?? sentTo)?.committee
            const part = parts.find(
              ({ issue, id }) => issue === place.issue && id === place.part
            )
            return !part ? (
              <li key={place.issue}>
                <DottedInternal href={issueHref(court, place.issue)}>
                  {issueName}
                </DottedInternal>
                <FromTag by={place.chosen ? "chosen" : "committee"} />
                {place.chosen && <p>{t("record.why.chosen")}</p>}
                {committee && <p>{t("record.why.committee", { committee })}</p>}
              </li>
            ) : (
              <li key={`${part.issue} ${part.id}`}>
                <DottedInternal href={partHref(court, place.issue, part.id)}>
                  {t("record.places.sub_issue", {
                    issue: issueName,
                    subIssue: partName(place.issue, part.id, part.name)
                  })}
                </DottedInternal>
                {part.id !== null && (
                  <FromTag by={part.checked ? "ai_checked" : "ai"} />
                )}
                <p>{placeWhy(part)}</p>
              </li>
            )
          })}
        </Places>
        <LabelsExplained labels={labels} />
        <Note>
          {places.some(place => place.committeeCode) &&
            `${t("record.places.how")} `}
          <a href={report}>{t("record.places.report")}</a>
        </Note>
      </Box>
    </Boxes>
  )
}
