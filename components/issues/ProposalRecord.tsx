import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  committeeInText,
  MANY_SUBJECTS,
  OTHER_PART,
  placesOf
} from "../../functions/src/shared"
import { noticeUrl } from "../committees/official"
import { Card, CardTitle } from "../conference/styles"
import { formatBillId } from "../formatting"
import type { IssueKey } from "../getStarted/issues"
import { External, siteUrl } from "../links"
import { FEEDBACK_EMAIL } from "../shared/CopyEmail"
import { proposalHref } from "./address"
import { IssuePath } from "./IssuePath"
import { Label, LabelsExplained } from "./Labels"
import type { ProposalPart } from "./loadProposal"
import { RecordHearing, recordDay, SentTo, soleCommittee } from "./record"
import { HeardLine } from "./RecordLines"
import { usePartName } from "./usePartName"

/** What the Legislature's record says of a proposal, for its page. Nothing in
 * it is written or picked by AI. */
export type ProposalRecordRead = {
  /** Every hearing any of its bills was at, the earliest first, with the
   * committee's full name: "Joint Committee on Revenue". */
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
  /* An issue and its sub-issues wrap as one line of text. */
  a {
    display: inline;
  }
  p {
    margin: 0;
  }
`

/** Who put a proposal under one issue, and whether a person checked it, each
 * said once for the issue and all of its sub-issues there. */
function WhoDecided({
  committee,
  parts,
  chosen
}: {
  /** The committee the record puts it there for, as the page calls it. */
  committee: string | null
  /** Its sub-issues in the issue. */
  parts: ProposalPart[]
  /** Whether a person at MAPLE chose to list it there. */
  chosen: boolean
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const picked = parts.filter(({ id }) => id !== null)
  const checked = picked.filter(part => part.checked)
  const byAI = committee !== null || picked.length > 0
  const said = [
    committee && t("record.why.committee", { committee }),
    picked.length > 0 &&
      (picked.some(({ id }) => id === MANY_SUBJECTS)
        ? t("record.why.many")
        : picked.some(({ id }) => id === OTHER_PART)
        ? t("record.why.other")
        : t("record.why.sub_issues", { count: picked.length })),
    chosen && t("record.why.chosen"),
    byAI &&
      (checked.length === 0
        ? t("record.why.unchecked")
        : checked.length < picked.length
        ? t("record.why.checked_some", {
            subIssues: checked
              .map(({ issue, id, name }) => partName(issue, id, name))
              .join("; ")
          })
        : committee
        ? t("record.why.checked_sub_issues", { count: picked.length })
        : t("record.why.checked"))
  ]
    .filter(Boolean)
    .join(" ")
  return said ? <p>{said}</p> : null
}

/**
 * The record of a proposal, and beside it every place it is on MAPLE, each
 * with what put it there. Each fact is said once: a committee has its full name
 * where it is first named, and an issue has one entry, with every sub-issue the
 * proposal has in it. What a sub-issue covers is on its own page.
 */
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
  const { hearings, sentTo, bills } = record
  const places = placesOf(
    hearings.length > 0
      ? hearings.map(({ code }) => code)
      : [record.committeeCode],
    parts.map(({ issue, id }) => ({ issue, part: id })),
    record.chosen
  )
  const issues = Array.from(new Set(places.map(({ issue }) => issue)))
  const sole = soleCommittee(record)
  /** A committee after its full name has been given. */
  const again = (committee: string) =>
    committee === sole
      ? t("record.committee_again")
      : committeeInText(committee)
  const isFirst = (i: number) =>
    hearings.findIndex(
      ({ committee }) => committee === hearings[i].committee
    ) === i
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
          {hearings.map((hearing, i) => (
            <dd key={hearing.id}>
              <HeardLine
                hearing={hearing}
                committee={
                  isFirst(i) ? hearing.committee : again(hearing.committee)
                }
              />{" "}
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
          <dt>
            {t(
              bills.some(({ sponsor }) => sponsor)
                ? "record.box.bills"
                : "record.box.bills_only"
            )}
          </dt>
          {bills.map(({ id, sponsor }) => (
            <dd key={id}>
              <External href={`https://malegislature.gov/Bills/${court}/${id}`}>
                {formatBillId(id)}
              </External>
              {sponsor &&
                (sponsor === sole
                  ? t("record.box.sponsor_committee")
                  : t("record.box.sponsor", { sponsor }))}
            </dd>
          ))}
        </dl>
      </Box>
      <Box as="section" aria-labelledby="places-title">
        <CardTitle id="places-title">{t("record.places.title")}</CardTitle>
        {places.length === 0 && <Note>{t("record.places.none")}</Note>}
        <Places>
          {issues.map(issue => {
            const here = places.filter(place => place.issue === issue)
            const code = here.find(
              ({ committeeCode }) => committeeCode
            )?.committeeCode
            const committee =
              code &&
              (hearings.find(hearing => hearing.code === code) ?? sentTo)
                ?.committee
            const own = parts.filter(part => part.issue === issue)
            return (
              <li key={issue}>
                <IssuePath court={court} issue={issue} parts={own} />
                <WhoDecided
                  committee={committee ? again(committee) : null}
                  parts={own}
                  chosen={here.some(({ chosen }) => chosen)}
                />
              </li>
            )
          })}
        </Places>
        <LabelsExplained labels={labels} />
        <Note>
          <a href={report}>{t("record.places.report")}</a>
        </Note>
      </Box>
    </Boxes>
  )
}
