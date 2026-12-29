import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  MANY_SUBJECTS,
  OTHER_PART,
  placesOf,
  showsRecord
} from "../../functions/src/shared"
import { noticeUrl } from "../committees/official"
import { Card, CardTitle, DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import type { IssueKey } from "../getStarted/issues"
import { External, siteUrl } from "../links"
import { FEEDBACK_EMAIL } from "../shared/CopyEmail"
import { issueHref, PartId, partHref, threadHref } from "./address"
import { FromTag } from "./FromTag"
import { RecordHearing, recordDay, SentTo } from "./record"
import { HeardLine } from "./RecordLines"
import { usePartName } from "./usePartName"

/** What the Legislature's record says of a proposal, for its page. Nothing in
 * it is written or picked by AI. */
export type ThreadRecordRead = {
  /** Every hearing any of its bills was at, the earliest first. */
  hearings: (RecordHearing & { id: number })[]
  /** The committee it was sent to, where it has had no hearing. */
  sentTo: SentTo | null
  /** Its bill numbers, the one that carries it first, and who filed each. */
  bills: { id: string; sponsor: string | null }[]
  /** The latest action on the bill that carries it, as the record words
   * it. */
  latest: { date: string | null; action: string } | null
  /** The issues MAPLE chose to list it under as well. */
  chosen: IssueKey[]
  /** Whether a person has checked where MAPLE sorted it (CHECKED_PLACES). */
  checked: boolean
}

/** How many bill numbers the box names; the page's own list has them all. */
const BILLS_NAMED = 5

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

/** Where a proposal is found, given its record and where MAPLE sorted it. */
export const threadPlaces = (
  record: Pick<ThreadRecordRead, "hearings" | "chosen">,
  issue: IssueKey,
  part: PartId
) =>
  placesOf(
    record.hearings.map(({ code }) => code),
    { issue, part },
    record.chosen
  )

/** Whether a proposal's page has the two boxes: where any issue it is in
 * shows the record. */
export const hasRecord = (
  record: Pick<ThreadRecordRead, "hearings" | "chosen">,
  issue: IssueKey,
  part: PartId
) => threadPlaces(record, issue, part).some(place => showsRecord(place.issue))

/** The record of a proposal, and beside it every place it is on MAPLE, each
 * with what put it there. */
export function ThreadRecord({
  court,
  issue,
  part,
  billId,
  name,
  record
}: {
  court: number
  /** The issue the page is under, and the part MAPLE sorted it into. */
  issue: IssueKey
  part: { id: PartId; name: string | null; covers?: string | null }
  /** The bill the page's address names. */
  billId: string
  /** What the proposal is called, for a report of a wrong place. */
  name: string
  record: ThreadRecordRead
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const { hearings, sentTo, bills, latest, checked } = record
  const placeWhy = (): string =>
    part.id === null
      ? t("record.why.unsorted")
      : part.id === MANY_SUBJECTS
      ? t("record.why.many")
      : part.id === OTHER_PART
      ? t("record.why.other")
      : part.covers
      ? t("record.why.sorted_covers", { covers: part.covers })
      : t("record.why.sorted")
  const heardBy = (code: string) =>
    hearings.find(hearing => hearing.code === code)
  const report = `mailto:${FEEDBACK_EMAIL}?${new URLSearchParams({
    subject: t("record.report_subject", { bill: formatBillId(billId) }),
    body: `${name}\n${siteUrl(threadHref(court, issue, part.id, billId))}\n\n`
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
          {bills.slice(0, BILLS_NAMED).map(({ id, sponsor }) => (
            <dd key={id}>
              <External href={`https://malegislature.gov/Bills/${court}/${id}`}>
                {formatBillId(id)}
              </External>
              {sponsor && t("record.box.sponsor", { sponsor })}
            </dd>
          ))}
          {bills.length > BILLS_NAMED && (
            <dd>
              <DottedInternal href="#bills">
                {t("record.box.more", { count: bills.length - BILLS_NAMED })}
              </DottedInternal>
            </dd>
          )}
          {latest && (
            <>
              <dt>{t("record.box.latest")}</dt>
              <dd>
                {latest.date && `${recordDay(latest.date)}: `}“{latest.action}”
              </dd>
            </>
          )}
        </dl>
      </Box>
      <Box as="section" aria-labelledby="places-title">
        <CardTitle id="places-title">{t("record.places.title")}</CardTitle>
        <Places>
          {threadPlaces(record, issue, part.id).map(place => {
            const issueName = t(`catalog.issues.${place.issue}`)
            const hearing = place.committeeCode && heardBy(place.committeeCode)
            return place.part === undefined ? (
              <li key={place.issue}>
                <DottedInternal href={issueHref(court, place.issue)}>
                  {issueName}
                </DottedInternal>
                <FromTag by={place.chosen ? "chosen" : "record"} />
                {place.chosen && <p>{t("record.why.chosen")}</p>}
                {hearing && (
                  <p>
                    {t("record.why.heard", {
                      committee: hearing.committee,
                      date: recordDay(hearing.startsAt)
                    })}
                  </p>
                )}
              </li>
            ) : (
              <li key="sorted">
                <DottedInternal href={partHref(court, place.issue, part.id)}>
                  {t("record.places.part", {
                    issue: issueName,
                    part: partName(place.issue, part.id, part.name)
                  })}
                </DottedInternal>
                <FromTag by="maple" />
                <p>{placeWhy()}</p>
              </li>
            )
          })}
        </Places>
        <Note>
          {part.id !== null &&
            `${t(
              checked ? "record.places.checked" : "record.places.unchecked"
            )} `}
          <a href={report}>{t("record.places.report")}</a>
        </Note>
      </Box>
    </Boxes>
  )
}
