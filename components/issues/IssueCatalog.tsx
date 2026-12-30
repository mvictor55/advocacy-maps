import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { formatBillId } from "../formatting"
import { goesBySubIssues, subIssuesOf } from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import { TopicKey, topics as TOPICS } from "../homepage/TopicChips"
import { LawsOfIssue } from "../laws/LawCallout"
import type { IssueLaws } from "../laws/places"
import { Internal, maple } from "../links"
import {
  Catalog,
  CatalogHearing,
  CatalogIssue,
  hearingHref,
  issueHref,
  moneyHref,
  IssueVoices as Voices,
  partHref,
  proposalHref
} from "./catalog"
import { InBiggerBills } from "./BiggerBills"
import type { BiggerList } from "./biggerMatches"
import { foldMark } from "./foldMark"
import { Beside, HearingMenu, useHearingName } from "./HearingMenu"
import { namesOfHearing } from "./hearingNames"
import { HowFar } from "./HowFar"
import { HowMade } from "./HowMade"
import {
  About,
  formatDate,
  Header,
  Lead,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import { IssueParts, PROPOSALS } from "./IssueParts"
import { IssueVoices } from "./IssueVoices"
import { ProposalList, ProposalRows } from "./ProposalList"
import type { Proposal } from "./proposals"
import type { RecordHearings } from "./record"
import { RecordLine } from "./RecordLines"
import { useLanding } from "./useLanding"
import type { ProposalSearch } from "./searchProposals"
import { hasWords, searchesFor } from "./searchWords"
import { SessionNote, SessionSwitch } from "./SessionNote"
import {
  catalogHref,
  namedInAddress,
  sessionOver,
  sessionYears
} from "./session"
import { shortTitle } from "./shortTitle"
import type { SubIssueMenuRead } from "./subIssues"
import { Trail } from "./Trail"

const SearchForm = styled.form`
  display: flex;
  gap: 0.5rem;
  max-width: 44rem;
  margin: 1.5rem 0 0;

  input {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 3.25rem;
    padding: 0.5rem 1rem;
    font-size: 1.125rem;
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
    border: 2px solid var(--maple-brand-primary);
    border-radius: var(--maple-radius-md);
  }
  input::placeholder {
    color: var(--maple-text-muted);
  }
  button {
    flex: none;
    min-height: 3.25rem;
    padding: 0 1.5rem;
    font-weight: 700;
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
    border: 0;
    border-radius: var(--maple-radius-md);
  }
  button:hover {
    background: var(--maple-brand-primary-strong);
  }
  input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
  /* On a phone the button goes under the box: beside it, the box is too
     narrow for its hint ("Subject or bill numb"). */
  @media (max-width: 29.99rem) {
    flex-wrap: wrap;

    input,
    button {
      flex: 1 1 100%;
    }
  }
`

const Try = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  margin: 0.5rem 0 0;
  font-size: 0.9375rem;
  color: var(--maple-text-muted);

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.25rem;
  }
`

const Heading = styled.h2`
  margin: 0;
  font-family: var(--maple-font-heading);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--maple-text-strong);
`

/** Below this, a topic's issues are folded under its name: twenty-seven
 * issues in one column are a long way to scroll for the sixth topic. */
const UNFOLDED = "(min-width: 40rem)"

const Topics = styled.div`
  display: grid;
  gap: 0.625rem;
  margin: 1.25rem 0 2.5rem;

  @media ${UNFOLDED} {
    gap: 2rem;
  }
`

const Listed = styled.div`
  /* Clear of a pinned navbar when reached from a link. */
  scroll-margin-top: 5rem;
`

const TopicName = styled.h3`
  margin: 0;
  font-family: var(--maple-font-heading);
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--maple-text-strong);
  /* Clear of a pinned navbar when reached from a page's trail. */
  scroll-margin-top: 5rem;

  > span,
  button {
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }
  > span {
    margin-bottom: 0.75rem;
  }
  button {
    width: 100%;
    min-height: 3.5rem;
    padding: 0.5rem 1rem 0.5rem 0.75rem;
    font: inherit;
    text-align: left;
    color: inherit;
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-lg);
  }
  button::after {
    content: "";
    flex: none;
    width: 0.5rem;
    height: 0.5rem;
    margin: 0 0.125rem 0.25rem auto;
    border: solid var(--maple-brand-primary);
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  button[aria-expanded="true"]::after {
    margin-bottom: -0.25rem;
    transform: rotate(-135deg);
  }
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
  @media ${UNFOLDED} {
    button {
      display: none;
    }
  }
  @media (max-width: 39.99rem) {
    > span {
      display: none;
    }
  }
`

const Disc = styled.span`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  font-size: 1rem;
  border-radius: 50%;
`

const Cards = styled.ul`
  list-style: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.625rem;
  margin: 0;
  padding: 0;

  @media ${UNFOLDED} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (min-width: 62rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 39.99rem) {
    margin: 0.625rem 0 0.625rem;

    &[data-open="false"] {
      display: none;
    }
  }
`

/** An issue to open: its name, and in a line what it covers. */
const Card = styled(Internal)`
  display: block;
  height: 100%;
  padding: 0.875rem 1.125rem;
  color: var(--maple-text-body);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-lg);
  text-decoration: none;

  strong {
    display: block;
    font-size: 1.0625rem;
    line-height: 1.3;
    color: var(--maple-brand-primary);
  }
  span {
    display: block;
    margin-top: 0.1875rem;
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  &:hover {
    color: var(--maple-text-body);
    border-color: var(--maple-brand-primary);
    background: var(--maple-color-blue-subtle-bg);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Results = styled.section`
  margin: 0 0 2.5rem;

  ul[aria-label] {
    margin-top: 1rem;
  }
`

const Chips = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  font-size: 0.9375rem;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.5rem;
    padding: 0 0.875rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-brand-primary);
    border-radius: var(--maple-radius-pill);
    text-decoration: none;
  }
`

/** What only MAPLE's summaries match, under what the titles match. */
const Mentions = styled.details`
  margin-top: 0.75rem;

  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

const Unheard = styled.ul`
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  font-size: 0.9375rem;
  line-height: 1.6;
`

/** A fold the size of a row, for the parts most readers do not need. */
const Fold = styled.details`
  border-top: 1px solid var(--maple-surface-border);

  &:first-of-type {
    margin-top: 0.75rem;
  }
  summary {
    ${foldMark}
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 0.75rem;
    min-height: 2.875rem;
    padding: 0.5rem 0;
    font-weight: 700;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  summary span {
    font-size: 0.875rem;
    font-weight: 400;
    color: var(--maple-text-muted);
  }
  &[open] {
    padding-bottom: 0.75rem;
  }
`

const Hearings = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;

  li {
    padding: 0.375rem 0;
  }
  span {
    display: block;
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
`

/** A topic's icon in its tint, as the homepage shows it. */
function TopicDisc({ topic }: { topic: TopicKey }) {
  const found = TOPICS.find(({ key }) => key === topic)
  if (!found) return null
  return (
    <Disc
      aria-hidden="true"
      style={{
        background: `var(--maple-color-${found.tint}-subtle-bg)`,
        color: `var(--maple-color-${found.tint}-subtle-text)`
      }}
    >
      <FontAwesomeIcon icon={found.icon} />
    </Disc>
  )
}

function HearingList({
  court,
  issueKey,
  hearings
}: {
  court: number
  /** The issue the hearings' pages sit under; without one a hearing links
   * to its own page on MAPLE. */
  issueKey?: string
  hearings: CatalogHearing[]
}) {
  const { t, i18n } = useTranslation("issues")
  const nameOf = useHearingName()
  return (
    <Hearings>
      {hearings.map(hearing => {
        const { name, title } = namesOfHearing(hearing)
        return (
          <li key={hearing.id}>
            <DottedInternal
              href={
                issueKey
                  ? hearingHref(court, issueKey, hearing.id)
                  : maple.hearing({ eventId: hearing.id })
              }
            >
              {name ?? nameOf(hearing.label, hearing.startsAt)}
            </DottedInternal>
            {title && <span>{title}</span>}
            <span>
              {[
                formatDate(
                  DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
                  i18n.language,
                  DateTime.DATE_MED
                ),
                hearing.committee,
                t("bill_count", { count: hearing.billCount })
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        )
      })}
    </Hearings>
  )
}

/** The sub-issues of an issue that goes by them. */
const SubIssueList = ({
  court,
  issueKey
}: {
  court: number
  issueKey: string
}) => (
  <Hearings>
    {subIssuesOf(issueKey).map(subIssue => (
      <li key={subIssue.id}>
        <DottedInternal href={partHref(court, issueKey, subIssue.id)}>
          {subIssue.name}
        </DottedInternal>
      </li>
    ))}
  </Hearings>
)

/** A topic and its issues. On a phone the topic is a button that opens
 * them, open already where the address names it (Trail.tsx). */
function TopicIssues({
  court,
  topic
}: {
  court: number
  topic: Catalog["topics"][number]
}) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  const [open, setOpen] = useState(false)
  const id = `topic-${topic.key}`
  useEffect(() => {
    if (window.location.hash === `#${id}`) setOpen(true)
  }, [id])
  const name = (
    <>
      <TopicDisc topic={topic.key} />
      {tHome(`topics.${topic.key}`)}
    </>
  )
  return (
    <div>
      <TopicName id={id}>
        <span>{name}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-issues`}
          onClick={() => setOpen(!open)}
        >
          {name}
        </button>
      </TopicName>
      <Cards id={`${id}-issues`} data-open={open}>
        {topic.issues.map(issue => (
          <li key={issue.key}>
            <Card href={issueHref(court, issue.key)}>
              <strong>{t(`catalog.issues.${issue.key}`)}</strong>
              <span>{t(`catalog.hints.${issue.key}`)}</span>
            </Card>
          </li>
        ))}
      </Cards>
    </div>
  )
}

/** Searches that find something, for a reader who does not know what to
 * type. Keys under "catalog.try" in issues.json. */
const EXAMPLES = ["rent", "privacy", "special_education", "pfas"] as const

function SearchResults({
  court,
  search,
  issues
}: {
  court: number
  search: ProposalSearch
  issues: CatalogIssue[]
}) {
  const { t } = useTranslation("issues")
  const { q, hits, bills, more, failed } = search
  const byName = hits.filter(hit => hit.named)
  const mentions = hits.filter(hit => !hit.named)
  // An issue whose name or line has the words, or words that mean the same,
  // is an answer in itself.
  const searches = searchesFor(q)
  const named = issues.filter(({ key }) =>
    hasWords(
      `${t(`catalog.issues.${key}`)} ${t(`catalog.hints.${key}`)}`,
      searches
    )
  )
  const issueOf = new Map(
    hits.map(hit => [hit.proposal, hit.issueKey] as const)
  )
  const hrefOf = (proposal: Proposal) =>
    proposalHref(court, issueOf.get(proposal) as IssueKey, proposal)
  const issueNameOf = (proposal: Proposal) =>
    t(`catalog.issues.${issueOf.get(proposal)}`)
  // What only the summaries match is the answer where no title matches.
  const onlyMentions = byName.length === 0 && mentions.length > 0
  // The bills page keeps its search in its address in these names.
  const billsHref = `/bills?${new URLSearchParams({
    "bills[query]": q,
    "bills[refinementList][court][]": String(court)
  }).toString()}`
  return (
    <Results aria-labelledby="results-title" id="results">
      <Heading id="results-title">
        {failed
          ? t("search.failed")
          : onlyMentions
          ? t("search.mentioned", { count: mentions.length, q })
          : t("search.found", { count: byName.length, q })}
      </Heading>
      {named.length > 0 && (
        <Chips>
          {t("search.issues")}
          {named.map(issue => (
            <Internal key={issue.key} href={issueHref(court, issue.key)}>
              {t(`catalog.issues.${issue.key}`)}
            </Internal>
          ))}
        </Chips>
      )}
      {byName.length > 0 && (
        <ProposalRows
          court={court}
          proposals={byName.map(hit => hit.proposal)}
          hrefOf={hrefOf}
          issueOf={issueNameOf}
          found={q}
          label={t("list.label")}
        />
      )}
      {onlyMentions ? (
        <>
          <Line className="mt-2">{t("search.mentioned_note")}</Line>
          <ProposalRows
            court={court}
            proposals={mentions.map(hit => hit.proposal)}
            hrefOf={hrefOf}
            issueOf={issueNameOf}
            label={t("search.mentions_label")}
          />
        </>
      ) : (
        mentions.length > 0 && (
          <Mentions>
            <summary>
              {t("search.mentions", { count: mentions.length })}
            </summary>
            <ProposalRows
              court={court}
              proposals={mentions.map(hit => hit.proposal)}
              hrefOf={hrefOf}
              issueOf={issueNameOf}
              label={t("search.mentions_label")}
            />
          </Mentions>
        )
      )}
      {bills.length > 0 && (
        <>
          <Line className="mt-3">{t("search.unheard")}</Line>
          <Unheard>
            {bills.map(bill => (
              <li key={bill.id}>
                <DottedInternal href={maple.bill({ court, id: bill.id })}>
                  {shortTitle(bill.title) || formatBillId(bill.id)}
                </DottedInternal>{" "}
                {formatBillId(bill.id)}
              </li>
            ))}
          </Unheard>
        </>
      )}
      <Line className="mt-3">
        {more && `${t("search.more")} `}
        <DottedInternal href={billsHref}>
          {t("search.all_bills", { q })}
        </DottedInternal>
      </Line>
    </Results>
  )
}

/**
 * The way in to the issues: a search, then the issues under their topics.
 * What most readers do not come for is under those: how far the session's
 * bills got, the bills no one issue holds, and every hearing by its issue.
 */
export function IssueCatalog({
  catalog,
  search = null,
  awaited = null,
  laws = null
}: {
  catalog: Catalog
  /** How many laws the session has made, where the law pages are on. */
  laws?: number | null
  /** What was searched for, and found; null where nothing was. */
  search?: ProposalSearch | null
  /** The newest session, while its bills are awaited and the one before is
   * shown in its place (opening.ts). */
  awaited?: number | null
}) {
  const { t } = useTranslation("issues")
  const { court } = catalog
  const bySubIssues = (issue: CatalogIssue) => goesBySubIssues(court)
  const issues = catalog.topics.flatMap(topic => topic.issues)
  return (
    <PageColumn>
      <Header>
        <Eyebrow>
          {t("catalog.eyebrow", { session: sessionYears(court) })}
        </Eyebrow>
        <Title>{t("catalog.title")}</Title>
        <Lead>
          {t(sessionOver(court) ? "catalog.lead_over" : "catalog.lead")}
        </Lead>
        <SessionSwitch court={court} hrefOf={other => catalogHref(other)} />
        <SessionNote
          court={court}
          hrefOf={other => catalogHref(other)}
          follow="follow_all"
          awaited={awaited}
        />
        <SearchForm action="/issues" method="get" role="search">
          {namedInAddress(court) && (
            <input type="hidden" name="session" value={court} />
          )}
          <input
            type="search"
            name="q"
            required
            defaultValue={search?.q ?? ""}
            key={search?.q ?? ""}
            placeholder={t("search.placeholder")}
            aria-label={t("search.label")}
          />
          <button type="submit">{t("search.button")}</button>
        </SearchForm>
        <Try>
          {t("search.try")}
          {EXAMPLES.map(example => (
            <DottedInternal
              key={example}
              href={catalogHref(court, { q: t(`search.examples.${example}`) })}
            >
              {t(`search.examples.${example}`)}
            </DottedInternal>
          ))}
        </Try>
      </Header>
      {search && (
        <SearchResults court={court} search={search} issues={issues} />
      )}
      <section aria-labelledby="pick-title">
        <Heading id="pick-title">{t("catalog.pick_title")}</Heading>
        <Topics>
          {catalog.topics.map(topic => (
            <TopicIssues key={topic.key} court={court} topic={topic} />
          ))}
        </Topics>
      </section>
      {catalog.progress && catalog.billCount > 0 && (
        <HowFar progress={catalog.progress} scope="session" />
      )}
      {laws !== null && (
        <Section aria-labelledby="laws-title">
          <SectionTitle id="laws-title">{t("laws:issue.title")}</SectionTitle>
          <Line>
            <DottedInternal href={maple.laws({ court })}>
              {t("laws:issue.count", { count: laws })}
            </DottedInternal>
            {". "}
            {t("laws:issue.lead")}
          </Line>
        </Section>
      )}
      <Section aria-labelledby="other-title">
        <SectionTitle id="other-title">{t("catalog.other_title")}</SectionTitle>
        <Line>
          <DottedInternal href={moneyHref(court)}>
            {t("money.title")}
          </DottedInternal>
          {". "}
          {t("catalog.money_lead")}
        </Line>
        <Fold>
          <summary>
            {t("catalog.all_parts", { count: catalog.partCount })}
          </summary>
          {issues.map(issue => (
            <Fold key={issue.key}>
              <summary>
                {t(`catalog.issues.${issue.key}`)}
                <span>
                  {bySubIssues(issue)
                    ? t("catalog.parts", {
                        count: subIssuesOf(issue.key).length
                      })
                    : t("catalog.hearings", { count: issue.hearings.length })}
                </span>
              </summary>
              {bySubIssues(issue) ? (
                <SubIssueList court={court} issueKey={issue.key} />
              ) : (
                <HearingList
                  court={court}
                  issueKey={issue.key}
                  hearings={issue.hearings}
                />
              )}
            </Fold>
          ))}
        </Fold>
        {catalog.unplaced.length > 0 && (
          <Fold>
            <summary>
              {t("catalog.unplaced_title", {
                count: catalog.unplaced.length
              })}
            </summary>
            <Line>{t("catalog.unplaced_lead")}</Line>
            <HearingList court={court} hearings={catalog.unplaced} />
          </Fold>
        )}
        <About>
          <summary>{t("catalog.about.summary")}</summary>
          <p>{t("catalog.about.issues")}</p>
          <p>{t("catalog.about.parts")}</p>
          {!issues.every(bySubIssues) && <p>{t("catalog.about.hearings")}</p>}
          <p>{t("catalog.about.proposals")}</p>
          <p>{t("catalog.about.limits")}</p>
        </About>
      </Section>
    </PageColumn>
  )
}

const Head = styled(Header)`
  padding: 0.75rem 0 1.5rem;
`

/** How many of the proposals not sorted yet an issue's page lists; their own
 * page has them all. */
const UNSORTED_SHOWN = 5

/** Under the full list, the proposals nobody has sorted yet, so that what a
 * reader may have looked for in a part is in plain view. */
function Unsorted({
  court,
  issueKey,
  proposals,
  record
}: {
  court: number
  issueKey: IssueKey
  proposals: Proposal[]
  record?: RecordHearings | null
}) {
  const { t } = useTranslation("issues")
  return (
    <Section
      id="unsorted"
      aria-labelledby="unsorted-title"
      className="mt-4 mb-0"
    >
      <SectionTitle id="unsorted-title">
        {t("sub_issue.unsorted.title", { count: proposals.length })}
      </SectionTitle>
      <Line>
        {t("sub_issue.unsorted.lead", {
          issue: t(`catalog.issues.${issueKey}`)
        })}
      </Line>
      <div className="mt-3">
        <ProposalRows
          court={court}
          proposals={proposals.slice(0, UNSORTED_SHOWN)}
          hrefOf={proposal => proposalHref(court, issueKey, proposal)}
          factsOf={
            record
              ? proposal => <RecordLine proposal={proposal} hearings={record} />
              : undefined
          }
          label={t("sub_issue.unsorted.name")}
        />
      </div>
      {proposals.length > UNSORTED_SHOWN && (
        <Line>
          <DottedInternal href={partHref(court, issueKey, null)}>
            {t("sub_issue.unsorted.all", { count: proposals.length })}
          </DottedInternal>
        </Line>
      )}
    </Section>
  )
}

const Named = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;

  > span {
    width: 3rem;
    height: 3rem;
    font-size: 1.25rem;
  }
`

/**
 * An issue's page: everything proposed under it this session, as one list to
 * search and filter, with its parts over it to narrow the list by, and under
 * it the testimony on MAPLE across all of it. The parts are its sub-issues or,
 * where it goes by its hearings, those, beside the list. A part's own page
 * (SubIssuePage.tsx, HearingThreads.tsx) is the same page, narrowed.
 */
export function IssueOutline({
  court,
  issue,
  proposals,
  voices,
  subIssues,
  record,
  bigger,
  laws
}: {
  court: number
  issue: CatalogIssue
  /** The laws its bills became, where the law pages are on. */
  laws?: IssueLaws | null
  /** Null where the issue goes by its hearings. */
  subIssues: SubIssueMenuRead | null
  /** The hearings the proposals were at; null where the issue's pages don't
   * show the record. */
  record?: RecordHearings | null
  /** The proposals in a bigger bill (biggerMatches.ts). */
  bigger?: BiggerList[]
  /** Null where the bills' histories could not be read. */
  proposals: Proposal[] | null
  /** Null where there is no testimony, or it could not be read. */
  voices: Voices | null
}) {
  const { t } = useTranslation("issues")
  useLanding()
  const unsorted = (proposals ?? []).filter(
    ({ under }) => under?.issue === issue.key && under.part === null
  )
  const body = (
    <Listed id={PROPOSALS}>
      {proposals === null ? (
        <Line>{t("list.unread")}</Line>
      ) : proposals.length === 0 ? (
        <Line>{t("catalog.no_proposals")}</Line>
      ) : (
        <ProposalList
          court={court}
          issueKey={issue.key}
          proposals={proposals}
          record={record}
        />
      )}
      {unsorted.length > 0 && (
        <Unsorted
          court={court}
          issueKey={issue.key}
          proposals={unsorted}
          record={record}
        />
      )}
      {voices && (
        <IssueVoices court={court} issueKey={issue.key} voices={voices} />
      )}
      <HowMade court={court} issueKey={issue.key} />
    </Listed>
  )
  const made = <LawsOfIssue court={court} issueKey={issue.key} laws={laws} />
  return (
    <PageColumn>
      <Trail court={court} topic={issue.topic} />
      <Head>
        <Named>
          <TopicDisc topic={issue.topic} />
          <Title>{t(`catalog.issues.${issue.key}`)}</Title>
        </Named>
        <Lead>
          {t("catalog.issue_lead", {
            hint: t(`catalog.hints.${issue.key}`),
            session: sessionYears(court)
          })}
        </Lead>
        <SessionSwitch
          court={court}
          hrefOf={other => issueHref(other, issue.key)}
        />
        <SessionNote
          court={court}
          hrefOf={other => issueHref(other, issue.key)}
          follow="follow_issue"
        />
      </Head>
      {subIssues ? (
        <>
          <IssueParts
            court={court}
            issueKey={issue.key}
            menu={subIssues}
            count={proposals?.length ?? 0}
          />
          <InBiggerBills court={court} issueKey={issue.key} lists={bigger} />
          {made}
          {body}
        </>
      ) : issue.hearings.length > 0 ? (
        <>
          {made}
          <Beside>
            <HearingMenu
              court={court}
              issueKey={issue.key}
              hearings={issue.hearings}
            />
            {body}
          </Beside>
        </>
      ) : (
        // Early in a session no hearing has been held to narrow the list by.
        <>
          {made}
          {body}
        </>
      )}
    </PageColumn>
  )
}
