import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { subIssueOf } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import type { IssueKey } from "../getStarted/issues"
import { issueHref, partHref } from "./address"
import { FromTag } from "./FromTag"
import type { Proposal } from "./proposals"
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

const IssueLinks = ({
  links
}: {
  links: { issue: IssueKey; href: string }[]
}) => {
  const { t } = useTranslation("issues")
  return (
    <>
      {t("record.also_in")}{" "}
      {links.map(({ issue, href }, i) => (
        <span key={issue}>
          {i > 0 && ", "}
          <DottedInternal href={href}>
            {t(`catalog.issues.${issue}`)}
          </DottedInternal>
        </span>
      ))}
    </>
  )
}

/** The other issues a proposal is in, for its row in a list, and whether the
 * record puts it there or MAPLE chose to. */
export function AlsoInLine({
  court,
  also,
  by
}: {
  court: number
  also: IssueKey[]
  by: "record" | "chosen"
}) {
  return (
    <Sorting>
      <IssueLinks
        links={also.map(issue => ({ issue, href: issueHref(court, issue) }))}
      />{" "}
      <FromTag by={by} />
    </Sorting>
  )
}

/** That a proposal is in the list because MAPLE chose to have it there. */
export function ChosenLine() {
  const { t } = useTranslation("issues")
  return (
    <Sorting>
      {t("record.here")} <FromTag by="chosen" />
    </Sorting>
  )
}

/** Where MAPLE sorted a proposal, for its row in an issue's list, said to be
 * MAPLE's, with a link where that is another issue. In a part's own list the
 * part is left out, being the page's name. */
export function SortedLine({
  court,
  issueKey,
  proposal,
  named
}: {
  court: number
  issueKey: string
  proposal: Proposal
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
  const other = under.issue !== issueKey
  if (!named && !other) return null
  return (
    <Sorting>
      {named &&
        (under.part === null ? name : t("record.sorted", { part: name }))}
      {other && (
        <>
          {named && ". "}
          <IssueLinks
            links={[
              {
                issue: under.issue,
                href: partHref(court, under.issue, under.part)
              }
            ]}
          />
        </>
      )}
    </Sorting>
  )
}
