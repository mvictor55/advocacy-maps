import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { isSitting } from "../../functions/src/shared"
import {
  Card,
  CardTitle,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { hearingHref } from "./catalog"
import { splitTerms, TextPart } from "./glossary"
import { HearingSearch } from "./HearingSearch"
import { needOf, placesNaming } from "./rankedNeeds"
import { Needs } from "./Needs"
import { Outcome, OUTCOMES, outcomeWords, progressRank } from "./outcome"
import { SessionNote } from "./SessionNote"
import { catalogHref, sessionOver, sessionYears } from "./session"
import { Term } from "./Term"
import type {
  BillGroup,
  IssueBill,
  IssueConference,
  IssuePageProps,
  NeedsConfig,
  SubIssueView
} from "./types"

export const Header = styled.header`
  padding: 2rem 0 1.5rem;
`

/** The way back to the issue this one is a part of, above the eyebrow. */
const Back = styled.p`
  margin: 0 0 0.75rem;
  font-size: 0.9375rem;
`

export const Lead = styled.p`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  font-size: 1.125rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

/** The page in numbers, under its description. */
export const Glance = styled.ul`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

/** How the page was put together and how to read it, folded away under the
 * description. */
export const About = styled.details`
  max-width: 48rem;
  margin: 1rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  summary {
    padding: 0.625rem 0;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  p {
    margin: 0 0 0.5rem;
  }
  dl {
    margin: 0;
  }
  dt {
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  dd {
    margin: 0 0 0.5rem;
  }
`

const Contents = styled.ul`
  list-style: none;
  margin: 0 0 1.5rem;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  font-size: 0.9375rem;
`

export const Section = styled(Card)`
  margin-bottom: 1.5rem;
  /* Clear of a pinned navbar when reached from the list above. */
  scroll-margin-top: 5rem;
`

export const SectionTitle = styled(CardTitle)`
  margin-bottom: 0.5rem;
`

export const Line = styled.p`
  margin: 0.25rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

/** A conference a bill from the hearing went to: the one thing in a section
 * that is still being decided, so it is set apart above the bills. */
export const Callout = styled.p`
  margin: 1rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-color-blue-subtle-text);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-md);
`

export const Groups = styled.ul`
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;
`

export const Group = styled.li`
  padding: 1rem 0;
  border-top: 1px solid var(--maple-surface-border);

  &:last-child {
    padding-bottom: 0;
  }
`

export const GroupTitle = styled.h3`
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--maple-text-strong);
`

export const Bills = styled.ul`
  list-style: none;
  margin: 0.375rem 0 0;
  padding: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--maple-text-body);

  li + li {
    margin-top: 0.5rem;
  }
`

/** Where a bill stands, in a few words beside its number, opening what the
 * words mean (Term). One plain style for every outcome: the page reports
 * them and doesn't rate them. */
const Tag = styled.button`
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--maple-text-strong);
  background: var(--maple-surface-muted);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-pill);
  cursor: help;

  &:hover {
    border-color: var(--maple-text-muted);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** A line under a bill's number: its latest action, or its testimony. */
const Detail = styled.span`
  display: block;
`

const Action = styled(Detail)`
  color: var(--maple-text-muted);
`

/** Opens the rest of a section's bills, and folds them back. */
const More = styled.button`
  margin: 1rem 0 0;
  padding: 0.625rem 1rem;
  min-height: 44px;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--maple-brand-primary);
  background: transparent;
  border: 1px solid var(--maple-brand-primary);
  border-radius: var(--maple-radius-md);

  &:hover {
    color: var(--maple-brand-primary-strong);
    border-color: var(--maple-brand-primary-strong);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** A date the legislature gives without a zone, read in its own. */
export const formatDate = (
  date: DateTime,
  language: string,
  format: Intl.DateTimeFormatOptions
) => (date.isValid ? date.setLocale(language).toLocaleString(format) : null)

/** How many bills stand at each outcome; "other" holds the bills whose
 * latest action the page doesn't read. */
function tally(bills: IssueBill[]) {
  const counts: Record<Outcome | "other", number> = {
    advanced: 0,
    continued: 0,
    pending: 0,
    study: 0,
    adverse: 0,
    other: 0
  }
  for (const bill of bills) counts[bill.outcome ?? "other"]++
  return counts
}

const billsOf = (subIssue: SubIssueView) =>
  subIssue.groups.flatMap(g => g.bills)

/** A section opens on this many groups before it folds the rest. */
const OPEN_GROUPS = 6

/**
 * How many of a section's groups show before the rest are folded away: the
 * groups with testimony or a bill that moved, which the loader puts first
 * (load.ts), and never fewer than three. A short section, or one that would
 * fold only a group or two, shows them all.
 */
function leadCount(groups: BillGroup[]) {
  if (groups.length <= OPEN_GROUPS) return groups.length
  const active = groups.filter(g =>
    g.bills.some(
      b => (b.counts?.total ?? 0) > 0 || progressRank(b.outcome) === 0
    )
  ).length
  const lead = Math.max(active, 3)
  return groups.length - lead <= 2 ? groups.length : lead
}

/** The legislature's wording of each bill's latest action, cut at the terms
 * the page explains, by bill id. Each term is explained once in the list. */
function actionParts(groups: BillGroup[]) {
  const seen = new Set<string>()
  return new Map(
    groups
      .flatMap(g => g.bills)
      .map(b => [
        b.id,
        b.latestAction ? splitTerms(b.latestAction.action, seen) : []
      ])
  )
}

export function BillLine({
  bill,
  action
}: {
  bill: IssueBill
  action: TextPart[]
}) {
  const { t, i18n } = useTranslation("issues")
  const { counts, latestAction, outcome, continuedIn } = bill
  const standing = outcome
    ? t(outcomeWords(outcome, sessionOver(bill.court)))
    : ""
  const actionDate = latestAction?.date
    ? formatDate(
        DateTime.fromISO(latestAction.date, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_MED
      )
    : null
  return (
    <li>
      <DottedInternal href={maple.bill(bill)}>
        {formatBillId(bill.id)}
      </DottedInternal>
      {outcome && (
        <Term
          id={`${bill.id}-standing`}
          name={standing}
          definition={t(`outcome.${outcome}.meaning`)}
          as={Tag}
        >
          {standing}
        </Term>
      )}
      {continuedIn && (
        <>
          {" "}
          <DottedInternal
            href={maple.bill({ court: bill.court, id: continuedIn })}
          >
            {t("bill.continued_in", { bill: formatBillId(continuedIn) })}
          </DottedInternal>
        </>
      )}
      {!counts && <Detail>{t("bill.not_on_maple")}</Detail>}
      {bill.sponsor && (
        <Detail>{t("bill.sponsor", { name: bill.sponsor })}</Detail>
      )}
      {latestAction && (
        <Action>
          {actionDate
            ? t("bill.latest_action_dated", { date: actionDate })
            : t("bill.latest_action")}{" "}
          {action.map((part, i) =>
            part.term ? (
              <Term
                key={i}
                id={`${bill.id}-${part.term}`}
                name={t(`glossary.${part.term}.term`)}
                definition={t(`glossary.${part.term}.def`)}
              >
                {part.text}
              </Term>
            ) : (
              part.text
            )
          )}
        </Action>
      )}
      {counts && counts.total > 0 && (
        <Detail>
          {t("bill.testimony", {
            count: counts.total,
            endorse: counts.endorse,
            neutral: counts.neutral,
            oppose: counts.oppose
          })}
          {counts.cosigns > 0 &&
            ` ${t("bill.cosigns", { count: counts.cosigns })}`}
        </Detail>
      )}
    </li>
  )
}

function GroupItem({
  group,
  actions
}: {
  group: BillGroup
  actions: Map<string, TextPart[]>
}) {
  return (
    <Group>
      <GroupTitle>{group.title}</GroupTitle>
      <Bills>
        {group.bills.map(bill => (
          <BillLine
            key={bill.id}
            bill={bill}
            action={actions.get(bill.id) ?? []}
          />
        ))}
      </Bills>
    </Group>
  )
}

export function ConferenceCallout({
  conference,
  of = "hearing",
  done = false
}: {
  conference: IssueConference
  /** What the callout is on: a hearing one of whose bills went to the
   * conference, or the thread that did. */
  of?: "hearing" | "thread"
  /** Whether what came out of it has gone on, whatever its own page says. */
  done?: boolean
}) {
  const { t } = useTranslation("issues")
  const key =
    !done && isSitting(conference) && !sessionOver(conference.court)
      ? "sitting"
      : "closed"
  return (
    <Callout>
      <strong>
        {t(of === "thread" ? `conference.thread_${key}` : `conference.${key}`)}
      </strong>{" "}
      <DottedInternal href={maple.conference(conference)}>
        {conference.name}
      </DottedInternal>
      {". "}
      {t(`conference.${key}_more`)}{" "}
      <Term
        id={`${conference.id}-conference`}
        name={t("conference.term")}
        definition={t("conference.def")}
      >
        {t("conference.what")}
      </Term>
    </Callout>
  )
}

/** A sub-issue's bills in numbers: how many stand where, then how much
 * testimony MAPLE has on them. */
function Numbers({ subIssue }: { subIssue: SubIssueView }) {
  const { t } = useTranslation("issues")
  const counts = tally(billsOf(subIssue))
  const standing = [...OUTCOMES, "other" as const].filter(o => counts[o] > 0)
  return (
    <>
      {subIssue.billCount > 0 && (
        <Line>
          <strong>
            {t("bill_count", { count: subIssue.billCount })}
            {": "}
          </strong>
          {standing
            .map(o => t(`outcome.${o}.count`, { count: counts[o] }))
            .join(", ")}
          {"."}
        </Line>
      )}
      <Line>
        {subIssue.testimonyCount > 0
          ? t("testimony_count", { count: subIssue.testimonyCount })
          : t("no_testimony")}
      </Line>
    </>
  )
}

function SubIssue({
  subIssue,
  issue
}: {
  subIssue: SubIssueView
  issue: IssuePageProps["issue"]
}) {
  const { t, i18n } = useTranslation("issues")
  const [open, setOpen] = useState(false)
  const { hearing, conferences, groups } = subIssue
  const { needs } = issue
  const need = needOf(needs, subIssue.id)
  const titleId = `${subIssue.id}-title`
  const listId = `${subIssue.id}-bills`
  const date = hearing?.startsAt
    ? formatDate(
        DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_FULL
      )
    : null
  const committee = hearing?.committeeName ?? null
  const name = subIssue.name ?? t("unnamed")
  const lead = leadCount(groups)
  const shown = open ? groups : groups.slice(0, lead)
  const actions = actionParts(shown)

  return (
    <Section id={subIssue.id} aria-labelledby={titleId}>
      <SectionTitle id={titleId}>{name}</SectionTitle>
      {needs && need && (
        <Line>
          {t("chosen.need", {
            need: need.name,
            count: need.namedBy.length,
            total: needs.assessments.length,
            places: placesNaming(needs, need).join(", ")
          })}
          {need.note && ` ${need.note}`}
        </Line>
      )}
      {subIssue.chosen ? (
        <>
          <Line>{t("chosen.line")}</Line>
          <Numbers subIssue={subIssue} />
        </>
      ) : hearing ? (
        <>
          <Line>
            {committee && date
              ? t("heard.committee_date", { committee, date })
              : committee
              ? t("heard.committee", { committee })
              : date
              ? t("heard.date", { date })
              : t("heard.plain")}{" "}
            <DottedInternal href={maple.hearing(hearing)}>
              {t("heard.link")}
            </DottedInternal>
          </Line>
          {subIssue.billCount > 0 && (
            <Line>
              <DottedInternal
                href={hearingHref(issue.court, issue.id, hearing.eventId)}
              >
                {t("heard.threads")}
              </DottedInternal>
            </Line>
          )}
          <Numbers subIssue={subIssue} />
        </>
      ) : (
        <Line>{t("no_hearing")}</Line>
      )}
      {conferences.map(c => (
        <ConferenceCallout key={c.id} conference={c} />
      ))}
      {hearing && (
        <HearingSearch hearing={hearing} inputId={`${subIssue.id}-said`} />
      )}
      {groups.length > 0 && (
        <Groups id={listId}>
          {shown.map(group => (
            <GroupItem
              key={group.bills[0].id}
              group={group}
              actions={actions}
            />
          ))}
        </Groups>
      )}
      {lead < groups.length && (
        <More
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
        >
          {open
            ? t("show_fewer")
            : t("show_all", { count: subIssue.billCount })}
        </More>
      )}
    </Section>
  )
}

/**
 * An issue's page: its name, description and numbers, then what communities
 * say they need where the issue has that (Needs), then one section per
 * sub-issue. Most sub-issues are committee hearings, named for the hearing's
 * topic, with the hearing's agenda as their bills; the rest are bills chosen
 * by hand. Either way the section says where its bills come from. Each bill
 * says where it stands in plain words beside the legislature's own wording
 * of its latest action.
 */
export function IssueDetails({ issue, subIssues }: IssuePageProps) {
  const { t } = useTranslation("issues")
  const bills = subIssues.flatMap(billsOf)
  const hearings = subIssues.filter(s => s.hearing).length
  const chosen = subIssues.some(s => s.chosen)
  const advanced = tally(bills).advanced
  const testimony = subIssues.reduce((n, s) => n + s.testimonyCount, 0)
  return (
    <PageColumn>
      <Header>
        {issue.partOf && (
          <Back>
            <DottedInternal href={`/issues/${issue.court}/${issue.partOf.id}`}>
              {t("part_of", { name: issue.partOf.name })}
            </DottedInternal>
          </Back>
        )}
        <Eyebrow>
          {t("eyebrow", { session: sessionYears(issue.court) })}
        </Eyebrow>
        <Title>{issue.name}</Title>
        <Lead>{issue.description}</Lead>
        <SessionNote
          court={issue.court}
          hrefOf={other => catalogHref(other)}
          follow="follow_all"
        />
        {bills.length > 0 && (
          <Glance aria-label={t("glance.label")}>
            <li>{t("bill_count", { count: bills.length })}</li>
            {hearings > 0 && (
              <li>{t("glance.hearings", { count: hearings })}</li>
            )}
            {advanced > 0 && (
              <li>{t("outcome.advanced.count", { count: advanced })}</li>
            )}
            {testimony > 0 && (
              <li>{t("testimony_count", { count: testimony })}</li>
            )}
          </Glance>
        )}
        <About>
          <summary>{t("about.summary")}</summary>
          {hearings > 0 && (
            <>
              <p>{t("about.grouped")}</p>
              <p>{t("about.chosen")}</p>
            </>
          )}
          {chosen && <p>{t("about.picked")}</p>}
          <p>{t("about.standing")}</p>
          <dl>
            {OUTCOMES.map(o => (
              <div key={o}>
                <dt>{t(outcomeWords(o, sessionOver(issue.court)))}</dt>
                <dd>{t(`outcome.${o}.meaning`)}</dd>
              </div>
            ))}
          </dl>
          <p>
            <DottedInternal href="/learn/testimony">
              {t("about.testimony_link")}
            </DottedInternal>
          </p>
        </About>
      </Header>
      {issue.needs && <Needs court={issue.court} needs={issue.needs} />}
      {subIssues.length > 1 && (
        <nav aria-label={t("contents")}>
          <Contents>
            {subIssues.map(s => (
              <li key={s.id}>
                <DottedInternal href={`#${s.id}`}>
                  {s.name ?? t("unnamed")}
                </DottedInternal>
              </li>
            ))}
          </Contents>
        </nav>
      )}
      {subIssues.map(s => (
        <SubIssue key={s.id} subIssue={s} issue={issue} />
      ))}
    </PageColumn>
  )
}
