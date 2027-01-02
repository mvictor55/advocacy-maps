import { Button } from "components/bootstrap"
import { formatHistoryDate } from "components/bill/v2/dates"
import { Muted, PanelSection, SourceNote } from "components/bill/v2/SourceNote"
import {
  AMENDMENT_PARAM,
  BillLayoutContext
} from "components/bill/v2/useBillUrlState"
import { formatBillId } from "components/formatting"
import { External, Internal, maple } from "components/links"
import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useContext, useId, useMemo, useState } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import {
  AmendmentFacts,
  documentUrl,
  GOVERNORS,
  isConsolidated,
  officialUrl,
  readFacts
} from "../../functions/src/shared/amendments"
import { found, Group, grouped, groupOf, GROUPS } from "./groups"
import type { AmendmentList, BillAmendments } from "./load"

/** A list longer than this has a search box, and groups that open short: with
 * fewer on the long page, where other sections follow. */
const SHORT = 20
const FIRST = { tabs: 15, sections: 5 }

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  > li {
    border-top: 1px solid var(--maple-surface-border);
  }

  summary {
    display: grid;
    grid-template-columns: 3.25rem minmax(0, 1fr) auto;
    gap: 0 var(--maple-space-md);
    align-items: baseline;
    padding: var(--maple-space-sm) 0;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:focus-visible {
    outline: 2px solid var(--maple-focus-border);
    outline-offset: 2px;
  }

  .number {
    font-weight: 600;
    color: var(--maple-text-muted);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  .title {
    font-weight: 600;
    color: var(--maple-text-strong);
    overflow-wrap: anywhere;
  }
  details[open] .title,
  summary:hover .title {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .about {
    display: block;
    font-size: 0.875rem;
    font-weight: 400;
    color: var(--maple-text-body);
  }

  @media (max-width: 575.98px) {
    summary {
      grid-template-columns: 2.5rem minmax(0, 1fr);
    }
    summary .outcome {
      grid-column: 2;
      justify-self: start;
      margin-top: 0.25rem;
    }
  }
`

const Pill = styled.span.attrs({ className: "outcome" })<{ $group: Group }>`
  border-radius: var(--maple-radius-pill);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.0625rem 0.625rem;
  white-space: nowrap;
  ${({ $group }) => {
    const color =
      $group === "adopted" ? "green" : $group === "rejected" ? "red" : "gray"
    return `
      background: var(--maple-color-${color}-subtle-bg);
      color: var(--maple-color-${color}-subtle-text);
    `
  }}
`

const Opened = styled.div`
  padding: 0 0 var(--maple-space-md) calc(3.25rem + var(--maple-space-md));
  font-size: 0.9375rem;

  p {
    margin: 0 0 var(--maple-space-sm);
  }
  .text {
    max-height: 26rem;
    overflow-y: auto;
    overflow-wrap: anywhere;
    background: var(--maple-surface-page);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-md);
    padding: var(--maple-space-md);
    margin: var(--maple-space-sm) 0;
  }
  .text p:last-child {
    margin: 0;
  }

  @media (max-width: 575.98px) {
    padding-left: 0;
  }
`

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--maple-space-sm);
  margin: var(--maple-space-md) 0;

  button {
    border: 1px solid var(--maple-border-default);
    border-radius: var(--maple-radius-pill);
    background: var(--maple-surface-base);
    color: var(--maple-text-body);
    font-size: 0.875rem;
    font-weight: 600;
    padding: 0.3rem 0.8rem;
  }
  button[aria-pressed="true"] {
    background: var(--bs-secondary);
    border-color: var(--bs-secondary);
    color: var(--maple-text-inverse);
  }
  input {
    flex: 1 1 14rem;
    min-width: 0;
    max-width: 22rem;
    border: 1px solid var(--maple-border-default);
    border-radius: var(--maple-radius-md);
    padding: 0.3rem 0.75rem;
    font-size: 0.9375rem;
  }
`

const GroupTitle = styled.h3`
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
  margin: var(--maple-space-lg) 0 var(--maple-space-xs);
`

/** A proposal whose bill an amendment matches, by comparing the texts. */
export type AmendmentMatch = {
  title: string
  href: string
  bills: string[]
  found: number
  of: number
}
type Listing = {
  lines: string[]
  matches?: Record<string, AmendmentMatch[]>
}

const query = (court: number, { bill, branch }: AmendmentList) =>
  new URLSearchParams({ court: String(court), bill, branch }).toString()

async function readJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw Error(`${res.status}`)
  return res.json()
}

const readList = (asked: string) =>
  readJson<Listing>(`/api/amendments/list?${asked}`)
const readText = (asked: string) =>
  readJson<{ paragraphs: string[] }>(`/api/amendments/text?${asked}`)

/** What the record says of one vote: the day, and the count or how many were
 * voted on together. */
function Voted({ one }: { one: AmendmentFacts }) {
  const { t } = useTranslation("billPage")
  const { outcome, date, vote, together } = one
  if (!date || !outcome || outcome === "consolidated") return null
  const day = formatHistoryDate(date)
  return (
    <p>
      {t(`amendments.on.${outcome}`, { date: day })}
      {vote
        ? t("amendments.recorded", { yeas: vote[0], nays: vote[1] })
        : together && together > 1
        ? t("amendments.together", { count: together - 1 })
        : "."}
    </p>
  )
}

function Text({
  court,
  list,
  one
}: {
  court: number
  list: AmendmentList
  one: AmendmentFacts
}) {
  const { t } = useTranslation("billPage")
  const { result, error, loading } = useAsync(readText, [
    `${query(court, list)}&number=${one.number}`
  ])
  return (
    <div className="text" tabIndex={0} role="region" aria-label={one.title}>
      {loading ? (
        <p role="status">{t("amendments.loading")}</p>
      ) : error || !result ? (
        <p>{t("amendments.no_text")}</p>
      ) : (
        result.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)
      )}
    </div>
  )
}

function Row({
  court,
  list,
  one,
  group,
  matches,
  isAsked = false
}: {
  court: number
  list: AmendmentList
  one: AmendmentFacts
  group: Group
  matches: AmendmentMatch[]
  /** Whether the address names it: it is open from the start. */
  isAsked?: boolean
}) {
  const { t } = useTranslation("billPage")
  // Its text is read only when a reader opens it.
  const [opened, setOpened] = useState(isAsked)
  const { number, title, sponsor, redraft, under, printed, whole, inBill } = one
  const lettered = isConsolidated(one)
  const listed =
    group !== "consolidated"
      ? null
      : under.length > 0
      ? t("amendments.listed_under", {
          count: under.length,
          letters: under.join(t("amendments.and"))
        })
      : t("amendments.listed_unnamed")
  const rewritten = t(
    group === "withdrawn"
      ? "amendments.rewritten_withdrawn"
      : "amendments.rewritten"
  )
  return (
    <li>
      <details
        open={isAsked || undefined}
        onToggle={e => {
          if ((e.currentTarget as HTMLDetailsElement).open) setOpened(true)
        }}
      >
        <summary>
          <span className="number">{number === GOVERNORS ? "" : number}</span>
          <span>
            <span className="title">
              {number === GOVERNORS
                ? t("amendments.governors")
                : lettered
                ? t("amendments.consolidated", { letter: number })
                : title || t("amendments.untitled", { number })}
            </span>
            {sponsor && (
              <span className="about">
                {/committee|governor/i.test(sponsor)
                  ? sponsor
                  : t(`amendments.by.${list.branch}`, { name: sponsor })}
              </span>
            )}
            {listed && <span className="about">{listed}</span>}
            {redraft && <span className="about">{rewritten}</span>}
            {inBill !== null && (
              <span className="about">{t(`amendments.in_bill.${inBill}`)}</span>
            )}
          </span>
          <Pill $group={group}>
            {t(`amendments.outcome.${one.outcome ?? "none"}`)}
          </Pill>
        </summary>
        {opened && (
          <Opened>
            <Voted one={one} />
            {redraft && (
              <p>
                {rewritten}. {t("amendments.latest_only")}
              </p>
            )}
            {number === GOVERNORS ? null : whole && printed ? (
              <p>
                {t("amendments.whole")}{" "}
                <Internal href={maple.bill({ court, id: printed })}>
                  {t("amendments.whole_link", { bill: formatBillId(printed) })}
                </Internal>
              </p>
            ) : (
              <>
                {printed && (
                  <p>
                    {t("amendments.printed", { bill: formatBillId(printed) })}
                  </p>
                )}
                <Text court={court} list={list} one={one} />
              </>
            )}
            {matches.map(match => (
              <p key={match.href}>
                {t(
                  match.found === match.of
                    ? "amendments.match_whole"
                    : "amendments.match_part",
                  {
                    count: match.of,
                    found: match.found,
                    bills: match.bills.map(formatBillId).join(", ")
                  }
                )}{" "}
                <Internal href={match.href}>{match.title}</Internal>
              </p>
            ))}
            {matches.length > 0 && (
              <Muted className="small">{t("amendments.match_source")}</Muted>
            )}
            <External
              href={
                number === GOVERNORS && printed
                  ? documentUrl(court, printed)
                  : officialUrl({
                      court,
                      bill: list.bill,
                      branch: list.branch,
                      number
                    })
              }
            >
              {t(
                number === GOVERNORS
                  ? "amendments.governors_document"
                  : "amendments.official"
              )}
            </External>
          </Opened>
        )}
      </details>
    </li>
  )
}

/** The rows of one list, by what became of each. */
function Rows({
  court,
  list,
  rows,
  matches
}: {
  court: number
  list: AmendmentList
  rows: AmendmentFacts[]
  matches: Record<string, AmendmentMatch[]>
}) {
  const { t } = useTranslation("billPage")
  const searchId = useId()
  const first = FIRST[useContext(BillLayoutContext)]
  const [only, setOnly] = useState<Group | null>(null)
  const [typed, setTyped] = useState("")
  const [whole, setWhole] = useState<readonly Group[]>([])
  const asked = useRouter()?.query[AMENDMENT_PARAM]
  const [isWhole, setIsWhole] = useState(false)
  const long = rows.length > SHORT
  const all = useMemo(() => grouped(rows), [rows])
  const has = GROUPS.filter(group => all[group].length > 0)
  const shown = has
    .filter(group => !only || group === only)
    .map(group => ({
      group,
      own: typed.trim()
        ? all[group].filter(one => found(one, typed))
        : all[group]
    }))
    .filter(({ own }) => own.length > 0)
  const one = isWhole ? undefined : rows.find(({ number }) => number === asked)
  if (one)
    return (
      <>
        <List>
          <Row
            court={court}
            list={list}
            one={one}
            group={groupOf(one)}
            matches={matches[one.number] ?? []}
            isAsked
          />
        </List>
        {rows.length > 1 && (
          <Button
            variant="link"
            className="p-0 mt-2"
            onClick={() => setIsWhole(true)}
          >
            {t("amendments.see_all", { count: rows.length })}
          </Button>
        )}
      </>
    )
  return (
    <>
      {long && (
        <Controls>
          {has.length > 1 &&
            [null, ...has].map(group => (
              <button
                key={group ?? "all"}
                type="button"
                aria-pressed={only === group}
                onClick={() => setOnly(group)}
              >
                {group
                  ? t(`amendments.filter.${group}`, {
                      count: all[group].length
                    })
                  : t("amendments.filter.all", { count: rows.length })}
              </button>
            ))}
          <label htmlFor={searchId} className="visually-hidden">
            {t("amendments.search")}
          </label>
          <input
            id={searchId}
            type="search"
            value={typed}
            placeholder={t("amendments.search")}
            onChange={e => setTyped(e.target.value)}
          />
        </Controls>
      )}
      {shown.length === 0 && (
        <Muted role="status">{t("amendments.none_found")}</Muted>
      )}
      {shown.map(({ group, own }) => {
        const short =
          long && own.length > first && !typed.trim() && !whole.includes(group)
        const compared = own.some(({ inBill }) => inBill !== null)
        return (
          <section key={group}>
            {rows.length > 1 && (
              <GroupTitle>
                {t(`amendments.group.${group}`, { count: own.length })}
              </GroupTitle>
            )}
            {group === "consolidated" && (
              <Muted className="small mb-2">
                {t("amendments.about_consolidated")}{" "}
                {t(
                  compared ? "amendments.compared" : "amendments.not_compared"
                )}
              </Muted>
            )}
            <List>
              {(short ? own.slice(0, first) : own).map(one => (
                <Row
                  key={one.number}
                  court={court}
                  list={list}
                  one={one}
                  group={group}
                  matches={matches[one.number] ?? []}
                />
              ))}
            </List>
            {short && (
              <Button
                variant="link"
                className="p-0 mt-2"
                onClick={() => setWhole([...whole, group])}
              >
                {t(`amendments.show_all.${group}`, { count: own.length })}
              </Button>
            )}
          </section>
        )
      })}
    </>
  )
}

function ListSection({
  court,
  page,
  list
}: {
  court: number
  page: string
  list: AmendmentList
}) {
  const { t } = useTranslation("billPage")
  const { result, error, loading } = useAsync(readList, [query(court, list)])
  const rows = useMemo(() => result?.lines.map(readFacts) ?? [], [result])
  const { bill, branch, count } = list
  return (
    <PanelSection
      title={t(`amendments.title.${branch}`)}
      id={`amendments-${branch.toLowerCase()}`}
    >
      <p className="mb-0">
        {t(bill === page ? "amendments.own" : "amendments.filed_to", {
          count,
          bill: formatBillId(bill)
        })}{" "}
        {bill !== page && (
          <Internal href={maple.bill({ court, id: bill })}>
            {t("amendments.see_bill", { bill: formatBillId(bill) })}
          </Internal>
        )}
      </p>
      {loading ? (
        <Muted role="status">{t("amendments.loading_list")}</Muted>
      ) : error ? (
        <Muted>{t("amendments.no_list")}</Muted>
      ) : (
        <Rows
          court={court}
          list={list}
          rows={rows}
          matches={result?.matches ?? {}}
        />
      )}
      <SourceNote>
        {t("amendments.source")}
        {rows.some(({ redraft }) => redraft) && ` ${t("amendments.latest")}`}
      </SourceNote>
    </PanelSection>
  )
}

/** The amendments filed to a bill, on its page: one list for each chamber, and
 * where to find those of another text of it. */
export function AmendmentsTab({
  court,
  page,
  amendments: { lists, links }
}: {
  court: number
  /** The bill whose page it is. */
  page: string
  amendments: BillAmendments
}) {
  const { t } = useTranslation("billPage")
  return (
    <>
      {lists.map(list => (
        <ListSection
          key={`${list.bill} ${list.branch}`}
          court={court}
          page={page}
          list={list}
        />
      ))}
      {links.length > 0 && (
        <PanelSection title={t("amendments.elsewhere")} id="amendments-other">
          {links.map(({ bill, branch, count }) => (
            <p key={`${bill} ${branch}`} className="mb-2">
              {t(`amendments.other_text.${branch}`, {
                count,
                bill: formatBillId(bill)
              })}{" "}
              <Internal
                href={`${maple.bill({ court, id: bill })}?tab=amendments`}
              >
                {t("amendments.see_list", { bill: formatBillId(bill) })}
              </Internal>
            </p>
          ))}
          <SourceNote>{t("amendments.source_links")}</SourceNote>
        </PanelSection>
      )}
    </>
  )
}
