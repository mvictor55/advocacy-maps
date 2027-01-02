import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { ReactNode, useEffect, useMemo, useState } from "react"
import styled from "styled-components"
import {
  isIssue,
  isKind,
  MANY_SUBJECTS,
  subIssueOf
} from "../../functions/src/shared"
import { groupWords } from "../bill/statusWords"
import { formatBillId } from "../formatting"
import { Internal } from "../links"
import { PartId, partSegment, proposalHref, readPart } from "./address"
import { Labels, labelsOf } from "./Labels"
import { AlsoInLine, ListLead, RecordLine, SubIssuesLine } from "./RecordLines"
import {
  heardByChoices,
  NOT_HEARD,
  RecordHearings,
  usualCommittee
} from "./record"
import { foldMark } from "./foldMark"
import { standingOfBill } from "./fates"
import { joinedWords } from "./joinedWords"
import {
  countStandings,
  hasStanding,
  isOnePerson,
  isUnder,
  matchedAs,
  matches,
  Proposal,
  ProposalBills
} from "./proposals"
import { sessionOver } from "./session"
import { shortTitle } from "./shortTitle"
import { Standing, STANDINGS } from "./standing"
import { StandingMark } from "./StandingMark"
import { usePartName } from "./usePartName"

/** A list this short is read, not searched: it has no tools over it. */
const TOOLS_FROM = 9

/** How many proposals show at first, and how many more at a time. */
export const STEP = 25

export const Tools = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1rem;

  input {
    flex: 1 1 18rem;
  }
  > div {
    flex: 0 1 auto;
  }
  @media (max-width: 47.99rem) {
    > div {
      flex-basis: 100%;
    }
  }
`

export const Search = styled.input`
  width: 100%;
  min-height: 2.875rem;
  padding: 0.5rem 0.875rem;
  font-size: 1rem;
  color: var(--maple-text-strong);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-md);

  &::placeholder {
    color: var(--maple-text-muted);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 1px;
  }
`

/** Two choices side by side, one always on. */
export const Scope = styled.div`
  display: flex;
  padding: 0.1875rem;
  background: var(--maple-surface-muted);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-md);

  button {
    flex: 1 1 auto;
    min-height: 2.5rem;
    padding: 0 0.875rem;
    font-size: 0.9375rem;
    font-weight: 600;
    white-space: nowrap;
    color: var(--maple-text-body);
    background: transparent;
    border: 0;
    border-radius: var(--maple-radius-sm);
  }
  button[aria-pressed="true"] {
    color: var(--maple-brand-primary);
    background: var(--maple-surface-base);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.18);
  }
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
  }
  span {
    font-weight: 400;
    color: var(--maple-text-muted);
  }
`

/** A list to choose from, its name before it. */
const Pick = styled.label`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.625rem;
  margin: -0.25rem 0 1rem;
  font-size: 0.9375rem;
  color: var(--maple-text-body);

  select {
    flex: 0 1 auto;
    max-width: 100%;
    min-height: 2.75rem;
    padding: 0.375rem 0.75rem;
    font-size: 1rem;
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-text-muted);
    border-radius: var(--maple-radius-md);
  }
  select:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 1px;
  }
`

/** The tools, clear of the list under them. */
const Over = styled.div`
  margin-bottom: 1rem;
`

/** Where the proposals' bills stand, as a row of counts that are also the
 * filter: the same five in the same order on every page. The counts are of
 * bills, which are decided one by one, and the line under them says so. */
const Standings = styled.div<{ $groups: number }>`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;

  @media (min-width: 48rem) {
    grid-template-columns: repeat(${p => p.$groups + 1}, minmax(0, 1fr));
  }
`

const Choice = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: 3.75rem;
  padding: 0.375rem 0.75rem 0.5rem;
  text-align: left;
  color: var(--maple-text-body);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-lg);

  strong {
    font-family: var(--maple-font-heading);
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
    color: var(--maple-text-strong);
  }
  span {
    font-size: 0.8125rem;
    line-height: 1.3;
  }
  &:hover:not(:disabled) {
    border-color: var(--maple-brand-primary);
  }
  &:disabled {
    opacity: 0.55;
  }
  &[aria-pressed="true"] {
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
    border-color: var(--maple-brand-primary);
  }
  &[aria-pressed="true"] strong {
    color: inherit;
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** What the list below is showing, and what the chosen standing means. */
const Showing = styled.p`
  margin: 0.875rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  strong {
    color: var(--maple-text-strong);
  }
`

export const TextButton = styled.button`
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--maple-brand-primary);
  text-decoration: underline dotted;
  text-underline-offset: 3px;
  background: none;
  border: 0;

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

export const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);
  overflow: hidden;
`

export const Row = styled.li`
  position: relative;
  display: grid;
  gap: 0.5rem 1.5rem;
  padding: 0.875rem 1.25rem;

  & + & {
    border-top: 1px solid var(--maple-surface-border);
  }
  @media (hover: hover) {
    &:hover {
      background: var(--maple-color-blue-subtle-bg);
    }
  }
  @media (min-width: 48rem) {
    grid-template-columns: minmax(0, 1fr) 12.5rem;
    align-items: center;
  }
`

/** The proposal's name. Its link covers the row, so the whole row opens the
 * proposal. */
export const Name = styled.h3`
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.35;

  a {
    color: var(--maple-brand-primary);
    text-decoration: none;
  }
  a::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  a:focus-visible {
    outline: none;
  }
  a:focus-visible::after {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
`

export const Meta = styled.p`
  margin: 0.125rem 0 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--maple-text-muted);

  strong {
    font-weight: 600;
    color: var(--maple-text-body);
  }
`

export const More = styled.button`
  display: block;
  width: 100%;
  min-height: 3rem;
  margin-top: 0.75rem;
  font-weight: 700;
  color: var(--maple-brand-primary);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-brand-primary);
  border-radius: var(--maple-radius-md);

  &:hover {
    background: var(--maple-color-blue-subtle-bg);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

export const Empty = styled.p`
  margin: 0;
  padding: 1.5rem 1.25rem;
  color: var(--maple-text-body);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);
`

/** The versions before a proposal, folded under it. The row's own link lies
 * over the row, and these over that. */
const Earlier = styled.details`
  position: relative;
  z-index: 1;
  width: fit-content;
  max-width: 100%;
  font-size: 0.875rem;
  color: var(--maple-text-body);

  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0 0 0.25rem;
  }
  li {
    padding: 0.375rem 0;
    line-height: 1.45;
  }
`

const billNumbers = ({ numbers }: Pick<ProposalBills, "numbers">) =>
  numbers.map(formatBillId).join(", ")

function EarlierVersions({
  court,
  proposal: { earlier, joined }
}: {
  court: number
  proposal: Pick<Proposal, "earlier" | "joined">
}) {
  const { t } = useTranslation("issues")
  if (earlier.length === 0) return null
  return (
    <Earlier>
      <summary>
        {joined
          ? joinedWords(t, joined)
          : t("list.earlier", { count: earlier.length })}
      </summary>
      <ul>
        {earlier.map(before => (
          <li key={before.id}>
            <Internal href={proposalHref(court, before.id)}>
              {billNumbers(before)}
            </Internal>
            {[
              before.title && shortTitle(before.title),
              before.testimony > 0 &&
                t("testimony_count", { count: before.testimony })
            ]
              .filter(Boolean)
              .map(text => ` · ${text}`)}
          </li>
        ))}
      </ul>
    </Earlier>
  )
}

/** One proposal, as every list of them shows it: its newest version, with
 * those before it folded under it. */
export function ProposalRow({
  court,
  proposal,
  over = false,
  found = "",
  issue,
  facts
}: {
  court: number
  proposal: Proposal
  /** Whether its session is over. */
  over?: boolean
  /** The words searched for, to say why a proposal is among the results. */
  found?: string
  /** The name of its issue, in a list that is not all one issue's. */
  issue?: string
  /** The record, and its sub-issues, in an issue whose pages show both. */
  facts?: ReactNode
}) {
  const { t } = useTranslation("issues")
  const as = matchedAs(proposal, found)
  return (
    <Row>
      <div>
        <Name>
          <Internal href={proposalHref(court, proposal.id)}>
            {proposal.title
              ? shortTitle(proposal.title)
              : formatBillId(proposal.billId)}
          </Internal>
        </Name>
        <Meta>
          {issue && (
            <>
              <strong>{issue}</strong>
              {" · "}
            </>
          )}
          {[
            billNumbers(proposal),
            proposal.testimony > 0
              ? t("testimony_count", { count: proposal.testimony })
              : null,
            proposal.cosigns > 0
              ? t("common:bill.cosign_count", { count: proposal.cosigns })
              : null
          ]
            .filter(Boolean)
            .join(" · ")}
        </Meta>
        <Labels labels={labelsOf(proposal.homeRule, isOnePerson(proposal))} />
        {!facts &&
          proposal.under?.some(({ part }) => part === MANY_SUBJECTS) && (
            <Meta>{t("sub_issue.many.name")}</Meta>
          )}
        {as && (
          <Meta>
            {t("list.includes", {
              bill: billNumbers(as),
              title: shortTitle(as.title)
            })}
          </Meta>
        )}
        {facts}
        {proposal.also && (
          <AlsoInLine court={court} also={proposal.also} by="committee" />
        )}
        {proposal.alsoChosen && (
          <AlsoInLine court={court} also={proposal.alsoChosen} by="chosen" />
        )}
        <EarlierVersions court={court} proposal={proposal} />
      </div>
      <StandingMark
        stage={proposal.stage}
        end={proposal.end}
        bills={proposal.bills}
        over={over}
      />
    </Row>
  )
}

export function ProposalRows({
  court,
  proposals,
  issueOf,
  factsOf,
  found,
  label
}: {
  court: number
  proposals: Proposal[]
  /** The name of each proposal's issue, where the list crosses issues. */
  issueOf?: (proposal: Proposal) => string
  /** The record and the sub-issues of each, where the page shows them. */
  factsOf?: (proposal: Proposal) => ReactNode
  found?: string
  label: string
}) {
  const over = sessionOver(court)
  return (
    <Rows aria-label={label}>
      {proposals.map(proposal => (
        <ProposalRow
          court={court}
          key={proposal.id}
          proposal={proposal}
          over={over}
          found={found}
          issue={issueOf?.(proposal)}
          facts={factsOf?.(proposal)}
        />
      ))}
    </Rows>
  )
}

type Place = "state" | "local"
type Chosen = {
  find: string
  at: Standing | null
  place: Place | null
  /** Who heard it (heardByChoices), in an issue that shows the record. */
  heard: string
  /** Another issue whose sub-issues it has, having none of the list's own, or
   * MANY, PERSON or CHOSEN; and the one of those sub-issues. */
  sorted: string
  part: string
}

/** In the address, for bills that cover many subjects. */
export const MANY = "many"

/** In the address, for bills about one named person. */
export const PERSON = "one-person"

/** In the address, for those on the page because a person at MAPLE chose. */
export const CHOSEN = "maple"

/** The issue's page narrowed to what its committee heard whose sub-issues are
 * another's. */
export const sortedQuery = (issue: string | null, part?: string) =>
  `?sorted=${issue ?? MANY}${part ? `&part=${part}` : ""}`

/** Whether a proposal is among those an address asks for that way. */
const isAsked = (
  proposal: Proposal,
  issueKey: string,
  sorted: string,
  part: string
) => {
  if (!sorted) return true
  if (sorted === CHOSEN || proposal.chosen)
    return sorted === CHOSEN && proposal.chosen === true
  if (sorted === PERSON) return isOnePerson(proposal)
  const under = proposal.under ?? []
  return sorted === MANY
    ? under.some(place => place.part === MANY_SUBJECTS)
    : !isUnder(proposal, issueKey) &&
        under.some(
          place =>
            place.issue === sorted &&
            !isKind(place.part) &&
            (!part || partSegment(place.part) === part)
        )
}

const one = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? ""

const isStanding = (value: string): value is Standing =>
  (STANDINGS as readonly string[]).includes(value)

/**
 * The proposals under an issue or a hearing: how many stand where, a search,
 * and the list. The same on both pages, so it is learned once.
 *
 * What is chosen is kept in the page's address (?at=passed&find=rent), so a
 * reader who opens a proposal and comes back finds the list as they left it,
 * and a list can be shared.
 */
export function ProposalList({
  court,
  issueKey,
  proposals,
  record = null,
  inPart
}: {
  court: number
  issueKey: string
  proposals: Proposal[]
  /** The hearings they were at, in an issue whose pages show the record. */
  record?: RecordHearings | null
  /** The sub-issue whose page the list is on, which its rows then need not
   * name; none on the issue's. */
  inPart?: PartId
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const router = useRouter()
  const asked = router.query
  const [chosen, setChosen] = useState<Chosen>(() => {
    const at = one(asked.at)
    const place = one(asked.place)
    return {
      find: one(asked.find),
      at: isStanding(at) ? at : null,
      place: place === "local" || place === "state" ? place : null,
      heard: record ? one(asked.heard) : "",
      sorted: record || one(asked.sorted) === CHOSEN ? one(asked.sorted) : "",
      part: record ? one(asked.part) : ""
    }
  })
  const [shown, setShown] = useState(STEP)
  const { find, at, sorted, part } = chosen

  const about = useMemo(
    () => proposals.filter(p => isAsked(p, issueKey, sorted, part)),
    [proposals, issueKey, sorted, part]
  )
  const localCount = about.filter(p => p.local).length
  const mixed = localCount > 0 && localCount < about.length
  // Statewide bills first: most readers came for those.
  const place: Place | null = mixed ? chosen.place ?? "state" : null

  // Those that hold something of what the list is narrowed to.
  const choices = useMemo(
    () =>
      (record ? heardByChoices(issueKey, proposals, record) : []).filter(
        ({ value, has }) =>
          value === chosen.heard ||
          about.some(p => (!place || p.local === (place === "local")) && has(p))
      ),
    [record, issueKey, proposals, about, place, chosen.heard]
  )
  const heard = choices.find(({ value }) => value === chosen.heard)
  const named = useMemo(
    () => about.filter(p => matches(p, find)),
    [about, find]
  )
  const found = heard ? named.filter(heard.has) : named
  const inPlace = (p: Proposal) => !place || p.local === (place === "local")
  const placed = found.filter(inPlace)
  const counts = countStandings(placed)
  const list = at ? placed.filter(p => hasStanding(p, at)) : placed
  const elsewhere = found.length - placed.length
  // Of the list as it is narrowed, so that it is true of what is under it.
  const usual = record ? usualCommittee(list, record) : null
  const anySorted = proposals.some(({ under }) =>
    under?.some(({ part }) => part !== null)
  )

  const choose = (next: Partial<Chosen>) => {
    setChosen({ ...chosen, ...next })
    setShown(STEP)
  }

  // The parts over the list lead to it by its address (IssueParts.tsx), with
  // the page already open.
  const [askedSorted, askedPart] = [one(asked.sorted), one(asked.part)]
  useEffect(() => {
    if (!router.isReady || (!record && askedSorted !== CHOSEN)) return
    if (askedSorted === sorted && askedPart === part) return
    setChosen({
      find: "",
      at: null,
      place: null,
      heard: "",
      sorted: askedSorted,
      part: askedPart
    })
    setShown(STEP)
    // Only the address changes what is chosen here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askedSorted, askedPart])

  // The address follows a moment after, so typing is not held up by it.
  useEffect(() => {
    if (!router.isReady) return
    const {
      find: _f,
      at: _a,
      place: _p,
      heard: _h,
      sorted: _s,
      part: _t,
      ...rest
    } = router.query
    const query = {
      ...rest,
      ...(chosen.find ? { find: chosen.find } : {}),
      ...(chosen.at ? { at: chosen.at } : {}),
      ...(chosen.place === "local" ? { place: "local" } : {}),
      ...(chosen.heard ? { heard: chosen.heard } : {}),
      ...(chosen.sorted ? { sorted: chosen.sorted } : {}),
      ...(chosen.part ? { part: chosen.part } : {})
    }
    // Alike in any order: writing the same address again would drop its "#".
    const names = (q: object) => Object.keys(q).sort()
    if (
      JSON.stringify(query, names(query)) ===
      JSON.stringify(router.query, names(router.query))
    )
      return
    const timer = setTimeout(
      () =>
        router.replace({ pathname: router.pathname, query }, undefined, {
          shallow: true,
          scroll: false
        }),
      300
    )
    return () => clearTimeout(timer)
    // Only a choice changes the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen])

  const over = sessionOver(court)
  /** What a group means; a session that is over has left "yet" behind. */
  const meaningOf = (standing: Standing) =>
    t(over ? `list.means_over.${standing}` : `list.means.${standing}`)
  const tools = proposals.length >= TOOLS_FROM
  const aboutIssue = isIssue(sorted)
    ? t(`catalog.issues.${sorted}`)
    : t("sub_issue.many.name")
  const aboutPart = readPart(part)
  // Early in a session nothing has moved, and a row of zeros says little.
  const spread =
    at !== null ||
    new Set(proposals.flatMap(p => p.bills.map(standingOfBill))).size > 1
  // Few lists have an initiative petition, so only those name the group.
  const groups = STANDINGS.filter(
    s => s !== "petition" || at === s || proposals.some(p => hasStanding(p, s))
  )

  return (
    <div>
      {tools && (
        <Over>
          <Tools role="search" aria-label={t("list.search_label")}>
            <Search
              type="search"
              value={find}
              placeholder={t("list.search")}
              aria-label={t("list.search")}
              onChange={e => choose({ find: e.target.value })}
            />
            {mixed && (
              <Scope role="group" aria-label={t("list.place.label")}>
                {(["state", "local"] as const).map(value => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={place === value}
                    onClick={() => choose({ place: value })}
                  >
                    {t(`list.place.${value}`)}{" "}
                    <span>
                      {
                        found.filter(p => p.local === (value === "local"))
                          .length
                      }
                    </span>
                  </button>
                ))}
              </Scope>
            )}
          </Tools>
          {choices.length > 1 && (
            <Pick>
              {t("record.filter.label")}
              <select
                value={heard?.value ?? ""}
                onChange={e => choose({ heard: e.target.value })}
              >
                <option value="">{t("record.filter.any")}</option>
                {choices.map(({ value, name, has }) => {
                  const count = named.filter(p => inPlace(p) && has(p)).length
                  return (
                    <option
                      key={value}
                      value={value}
                      disabled={count === 0 && heard?.value !== value}
                    >
                      {t("record.filter.choice", {
                        name:
                          name ??
                          t(
                            value === NOT_HEARD
                              ? "record.filter.none"
                              : "record.filter.other"
                          ),
                        count
                      })}
                    </option>
                  )
                })}
              </select>
            </Pick>
          )}
          {spread && (
            <Standings
              role="group"
              aria-label={t("list.standing_label")}
              $groups={groups.length}
            >
              <Choice
                type="button"
                aria-pressed={at === null}
                onClick={() => choose({ at: null })}
              >
                <strong>{placed.length}</strong>
                <span>{t("list.standing.all")}</span>
              </Choice>
              {groups.map(standing => (
                <Choice
                  key={standing}
                  type="button"
                  aria-pressed={at === standing}
                  disabled={counts[standing] === 0 && at !== standing}
                  onClick={() =>
                    choose({ at: at === standing ? null : standing })
                  }
                >
                  <strong>{counts[standing]}</strong>
                  <span>{t(groupWords(standing, over))}</span>
                </Choice>
              ))}
            </Standings>
          )}
          {spread && <Showing>{t("list.counts_bills")}</Showing>}
          {(at || find || heard || sorted) && (
            <Showing role="status">
              <strong>{t("list.showing", { count: list.length })}</strong>{" "}
              {sorted &&
                (sorted !== MANY && part && aboutPart !== undefined
                  ? t("record.showing_sub_issue", {
                      issue: aboutIssue,
                      subIssue: partName(
                        sorted,
                        aboutPart,
                        aboutPart ? subIssueOf(aboutPart)?.name : null
                      )
                    })
                  : sorted === MANY
                  ? `${aboutIssue}.`
                  : sorted === PERSON
                  ? t("record.showing_person")
                  : sorted === CHOSEN
                  ? t("record.showing_chosen")
                  : t("record.showing", { issue: aboutIssue }))}{" "}
              {at && meaningOf(at)}{" "}
              <TextButton
                type="button"
                onClick={() =>
                  choose({
                    at: null,
                    find: "",
                    heard: "",
                    sorted: "",
                    part: ""
                  })
                }
              >
                {t("list.clear")}
              </TextButton>
            </Showing>
          )}
        </Over>
      )}
      {record && list.length > 0 && (
        <ListLead sorted={anySorted} usual={usual} />
      )}
      {list.length > 0 ? (
        <ProposalRows
          court={court}
          proposals={list.slice(0, shown)}
          factsOf={
            record
              ? proposal => (
                  <>
                    <RecordLine
                      proposal={proposal}
                      hearings={record}
                      usual={usual}
                    />
                    <SubIssuesLine
                      court={court}
                      issueKey={issueKey}
                      proposal={proposal}
                      part={inPart}
                    />
                  </>
                )
              : undefined
          }
          found={find}
          label={t("list.label")}
        />
      ) : (
        <Empty>
          {t("list.empty")}{" "}
          {find && elsewhere > 0 && place && (
            <TextButton
              type="button"
              onClick={() =>
                choose({ place: place === "local" ? "state" : "local" })
              }
            >
              {t(`list.elsewhere.${place === "local" ? "state" : "local"}`, {
                count: elsewhere
              })}
            </TextButton>
          )}
        </Empty>
      )}
      {list.length > shown && (
        <More type="button" onClick={() => setShown(shown + STEP)}>
          {t("list.more", {
            count: Math.min(STEP, list.length - shown),
            left: list.length - shown
          })}
        </More>
      )}
    </div>
  )
}
