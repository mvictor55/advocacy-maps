import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { alsoIn, MANY_SUBJECTS, subIssueOf } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import { issueHref, partHref } from "./address"
import type { Proposal } from "./proposals"
import {
  committeesOf,
  recordDay,
  RecordHearing,
  RecordHearings
} from "./record"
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

/** Where MAPLE sorted a proposal, for its row in an issue's list, said to be
 * MAPLE's; and any second place it was approved for, with a link. In a part's
 * own list the part is left out, being the page's name. */
export function SortedLine({
  court,
  issueKey,
  proposal,
  hearings,
  named
}: {
  court: number
  issueKey: string
  proposal: Proposal
  hearings: RecordHearings
  /** Whether to name the part. */
  named: boolean
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const { under } = proposal
  if (!under) return null
  const name = partName(
    under.issue,
    under.part,
    under.part ? subIssueOf(under.part)?.name : null
  )
  const second = alsoIn(under.issue, committeesOf(proposal, hearings))
  // From the page of the second place, the other one is where it is sorted.
  const others = second.includes(issueKey as never)
    ? [under.issue, ...second.filter(key => key !== issueKey)]
    : second
  const place =
    under.part === null
      ? name
      : under.part === MANY_SUBJECTS ||
        under.issue === issueKey ||
        others.includes(under.issue)
      ? t("record.sorted", { part: name })
      : t("record.sorted_in", {
          part: name,
          issue: t(`catalog.issues.${under.issue}`)
        })
  if (!named && others.length === 0) return null
  return (
    <Sorting>
      {named && place}
      {others.length > 0 && (
        <>
          {named && ". "}
          {t("record.also_in")}{" "}
          {others.map((key, i) => (
            <span key={key}>
              {i > 0 && ", "}
              <DottedInternal
                href={
                  key === under.issue
                    ? partHref(court, key, under.part)
                    : issueHref(court, key)
                }
              >
                {t(`catalog.issues.${key}`)}
              </DottedInternal>
            </span>
          ))}
        </>
      )}
    </Sorting>
  )
}
