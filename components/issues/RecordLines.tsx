import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { isKind, MANY_SUBJECTS, subIssueOf } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import type { IssueKey } from "../getStarted/issues"
import { issueHref, PartId, partHref } from "./address"
import { FromTag } from "./FromTag"
import { isSorted, Proposal, SortedUnder } from "./proposals"
import { recordDay, RecordHearing, RecordHearings } from "./record"
import { usePartName } from "./usePartName"

const Fact = styled.p`
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--maple-text-body);
`

/** MAPLE's own line, apart from the record's above it. */
const Sorting = styled(Fact)`
  color: var(--maple-text-muted);

  /* The row's name covers it, so that the whole row opens the proposal; this
     link is over that. */
  a {
    position: relative;
    z-index: 1;
    display: inline-block;
    padding: 0.125rem 0;
  }
`

/** One hearing in the record's words: who heard it and when, and what they
 * called it. */
export function HeardLine({ hearing }: { hearing: RecordHearing }) {
  const { t } = useTranslation("issues")
  const { committee, startsAt, topic } = hearing
  return (
    <>
      {t(startsAt > Date.now() ? "record.to_be_heard" : "record.heard", {
        committee,
        date: recordDay(startsAt)
      })}
      {topic && ` ${t("record.topic", { topic })}`}
    </>
  )
}

/** The record of who has a proposal, for its row in a list: every committee
 * that heard it or, before any did, the one it was sent to. */
export function RecordLine({
  proposal,
  hearings
}: {
  proposal: Pick<Proposal, "heardBy" | "sentTo">
  hearings: RecordHearings
}) {
  const { t } = useTranslation("issues")
  const heard = (proposal.heardBy ?? []).flatMap(id =>
    hearings[id] ? [{ id, hearing: hearings[id] }] : []
  )
  const { sentTo } = proposal
  if (heard.length === 0 && !sentTo) return null
  return (
    <>
      {heard.map(({ id, hearing }) => (
        <Fact key={id}>
          <HeardLine hearing={hearing} />
        </Fact>
      ))}
      {heard.length === 0 && sentTo && (
        <Fact>
          {sentTo.date
            ? t("record.sent", {
                committee: sentTo.committee,
                date: recordDay(sentTo.date)
              })
            : t("record.sent_undated", { committee: sentTo.committee })}
        </Fact>
      )}
    </>
  )
}

/** Another issue a proposal is in that none of its sub-issues is of, for its row
 * in a list, and who put it there. */
export function AlsoInLine({
  court,
  also,
  by
}: {
  court: number
  also: IssueKey[]
  by: "committee" | "chosen"
}) {
  const { t } = useTranslation("issues")
  return (
    <Sorting>
      {t("record.also_in")}{" "}
      {also.map((issue, i) => (
        <span key={issue}>
          {i > 0 && ", "}
          <DottedInternal href={issueHref(court, issue)}>
            {t(`catalog.issues.${issue}`)}
          </DottedInternal>
        </span>
      ))}{" "}
      <FromTag by={by} />
    </Sorting>
  )
}

/**
 * A proposal's sub-issues, for its row in a list, said to be AI's picks, and
 * whether a person checked them; and, on an issue's page, whether it is there
 * for its committee, for a sub-issue or for both. A sub-issue's own page leaves
 * itself out.
 */
export function SubIssuesLine({
  court,
  issueKey,
  proposal,
  part
}: {
  court: number
  issueKey: string
  proposal: Proposal
  /** The sub-issue whose page the list is on; none on the issue's. */
  part?: PartId
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const all = proposal.under ?? []
  const isOwn = (place: SortedUnder) =>
    part !== undefined && place.issue === issueKey && place.part === part
  const own = all.find(isOwn)
  const places = all.filter(place => !isOwn(place))
  const sorted = places.filter(({ part }) => part !== null && !isKind(part))
  const checked = sorted.length > 0 && sorted.every(place => place.checked)
  const here =
    part !== undefined || all.length === 0
      ? null
      : [
          ...(proposal.byCommittee ? ["committee"] : []),
          ...(isSorted(proposal, issueKey) ? ["sub_issue"] : []),
          ...(proposal.chosen ? ["chosen"] : [])
        ].join("_and_")
  if (places.length === 0 && !here && !own?.checked) return null
  return (
    <Sorting>
      {own?.checked && `${t("record.checked_here")} `}
      {sorted.length > 0 ? (
        <>
          {t(
            part !== undefined && own
              ? "record.also_under"
              : checked
              ? "record.sub_issues_checked"
              : "record.sub_issues",
            { count: sorted.length }
          )}{" "}
          {sorted.map((place, i) => (
            <span key={`${place.issue} ${place.part}`}>
              {i > 0 && ", "}
              <DottedInternal href={partHref(court, place.issue, place.part)}>
                {partName(
                  place.issue,
                  place.part,
                  place.part ? subIssueOf(place.part)?.name : null
                )}
              </DottedInternal>
              {place.issue !== issueKey &&
                ` (${t(`catalog.issues.${place.issue}`)})`}
              {place.checked && !checked && ` ${t("record.checked_one")}`}
            </span>
          ))}
          {"."}
        </>
      ) : (
        // One about one person has that on its label.
        (places[0]?.part === null && t("record.sub_issues_none")) ||
        (places[0]?.part === MANY_SUBJECTS && t("record.sub_issues_many"))
      )}
      {here && ` ${t(`record.here.${here}`)}`}
    </Sorting>
  )
}
