import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { isKind, MANY_SUBJECTS, subIssueOf } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import type { IssueKey } from "../getStarted/issues"
import { issueHref, PartId, partHref } from "./address"
import { FromTag } from "./FromTag"
import type { Proposal, SortedUnder } from "./proposals"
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
export function HeardLine({
  hearing,
  committee
}: {
  hearing: RecordHearing
  /** What the line calls the committee. */
  committee: string
}) {
  const { t } = useTranslation("issues")
  const { startsAt, topic } = hearing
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

const Lead = styled.p`
  max-width: 46rem;
  margin: 0 0 0.75rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

/** Over a list, what is true of its rows, so that none of them repeats it: who
 * picks the sub-issues, whose word the hearings are, and the committee most of
 * it went to. */
export function ListLead({
  sorted,
  usual
}: {
  /** Whether any of them has sub-issues yet. */
  sorted: boolean
  /** The committee most of the list went to (usualCommittee). */
  usual: string | null
}) {
  const { t } = useTranslation("issues")
  return (
    <Lead>
      {sorted && `${t("record.lead.sub_issues")} `}
      {t("record.lead.hearings")}
      {usual && ` ${t("record.lead.usual", { committee: usual })}`}
    </Lead>
  )
}

/** The record of who has a proposal, for its row in a list: every committee
 * that heard it or, before any did, the one it was sent to. The committee most
 * of the list went to is named over the list, and not here. */
export function RecordLine({
  proposal,
  hearings,
  usual = null
}: {
  proposal: Pick<Proposal, "heardBy" | "sentTo">
  hearings: RecordHearings
  usual?: string | null
}) {
  const { t, i18n } = useTranslation("issues")
  const { sentTo } = proposal
  const now = Date.now()
  // A committee's hearings are one line, whatever it called each of them.
  const lines = new Map<string, { committee: string; days: string[] }>()
  for (const id of proposal.heardBy ?? []) {
    const hearing = hearings[id]
    if (!hearing) continue
    const { committee, startsAt } = hearing
    const words = `${committee === usual ? "record.usual" : "record"}.${
      startsAt > now ? "to_be_heard" : "heard"
    }`
    const key = `${words} ${committee}`
    const day = recordDay(startsAt)
    const line = lines.get(key)
    if (!line) lines.set(key, { committee, days: [day] })
    else if (!line.days.includes(day)) line.days.push(day)
  }
  if (lines.size === 0 && !sentTo)
    // Under a list that names its committee, silence would mean that one.
    return usual ? <Fact>{t("record.usual.none")}</Fact> : null
  return (
    <>
      {[...lines].map(([key, { committee, days }]) => (
        <Fact key={key}>
          {t(key.slice(0, key.indexOf(" ")), {
            ...(committee !== usual && { committee }),
            date: new Intl.ListFormat(i18n.language).format(days)
          })}
        </Fact>
      ))}
      {lines.size === 0 && sentTo && (
        <Fact>
          {t(
            `${sentTo.committee === usual ? "record.usual" : "record"}.${
              sentTo.date ? "sent" : "sent_undated"
            }`,
            {
              ...(sentTo.committee !== usual && {
                committee: sentTo.committee
              }),
              ...(sentTo.date && { date: recordDay(sentTo.date) })
            }
          )}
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
 * A proposal's sub-issues, for its row in a list. That AI picks them is said
 * once, over the list (ListLead), so a row has only what differs: a person's
 * check, and that MAPLE chose to list one. A sub-issue's own page leaves itself
 * out.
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
  const chosen = part === undefined && proposal.chosen
  if (places.length === 0 && !chosen && !own?.checked) return null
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
              {/* Many of the names have a comma in them. */}
              {i > 0 && "; "}
              <DottedInternal href={partHref(court, place.issue, place.part)}>
                {partName(
                  place.issue,
                  place.part,
                  place.part ? subIssueOf(place.part)?.name : null
                )}
              </DottedInternal>
              {place.issue !== issueKey &&
                ` (${t(`catalog.issues.${place.issue}`)})`}
              {place.checked &&
                (own || !checked) &&
                ` ${t("record.checked_one")}`}
            </span>
          ))}
          {"."}
        </>
      ) : (
        // One about one person has that on its label.
        (places[0]?.part === null && t("record.sub_issues_none")) ||
        (places[0]?.part === MANY_SUBJECTS && t("record.sub_issues_many"))
      )}
      {chosen && ` ${t("record.here_chosen")}`}
    </Sorting>
  )
}
