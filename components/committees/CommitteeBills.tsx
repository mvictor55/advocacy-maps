import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useEffect, useMemo, useState } from "react"
import styled from "styled-components"
import { aliveAsWords } from "../bill/statusWords"
import { formatHistoryDate } from "../bill/v2/dates"
import { formatBillId } from "../formatting"
import {
  Empty,
  Meta,
  Name,
  Row,
  Rows,
  Scope,
  Search,
  STEP,
  TextButton,
  Tools
} from "../issues/ProposalList"
import { matches } from "../issues/proposals"
import { Internal, maple } from "../links"
import type { ListedBill } from "./load"
import { ShowMore } from "./ShowMore"
import { standsWords } from "./standing"

const Means = styled.p`
  margin: 0 0 1rem;
  max-width: 46rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

/** The two lists side by side, on a phone too. */
const Choice = styled(Scope)`
  @media (max-width: 47.99rem) {
    button {
      flex: 1 1 0;
      min-width: 0;
      padding: 0.25rem 0.375rem;
      white-space: normal;
      line-height: 1.25;
    }
  }
`

const Status = styled.p`
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--maple-text-strong);

  span {
    display: block;
    font-weight: 400;
    color: var(--maple-text-muted);
  }

  a {
    display: block;
    font-weight: 600;
  }
`

/** Bills listed at first; then as many more at a time as an issue's page. */
const FIRST = 10

export type Which = "before" | "out"
const LISTS = ["before", "out"] as const

const one = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? ""

const found = (bills: ListedBill[], text: string) =>
  text.trim()
    ? bills.filter(([id, title]) =>
        matches({ title, earlier: [], numbers: [id] }, text)
      )
    : bills

function BillRow({
  court,
  bill: [id, title, stands, testimony, latest, cosigns = 0, alive],
  over
}: {
  court: number
  bill: ListedBill
  over: boolean
}) {
  const { t } = useTranslation(["committees", "billStatus"])
  const said =
    testimony === 0 && cosigns > 0
      ? t("bills.cosigns", { count: cosigns })
      : testimony === 0 && over
      ? t("bills.testimony_none_over")
      : t("bills.testimony", { count: testimony }) +
        (cosigns > 0 ? t("bills.and_cosigns", { count: cosigns }) : "")
  return (
    <Row>
      <div>
        <Name>
          <Internal href={maple.bill({ court, id })}>{title}</Internal>
        </Name>
        <Meta>
          {formatBillId(id)}
          {" · "}
          {said}
        </Meta>
      </div>
      <Status>
        {standsWords(t, stands)}
        {alive && (
          <Internal href={maple.bill({ court, id: alive })}>
            {aliveAsWords(t, formatBillId(alive), over)}
          </Internal>
        )}
        {latest && (
          <span>{t("bills.latest", { date: formatHistoryDate(latest) })}</span>
        )}
      </Status>
    </Row>
  )
}

/**
 * The bills before a committee and those it has reported out: one list at a
 * time, with a search over it.
 *
 * What is chosen is kept in the page's address (?list=out&find=rent), as the
 * issue pages keep theirs, so a reader who opens a bill and comes back finds
 * the list as they left it.
 */
export function CommitteeBills({
  court,
  before,
  out,
  over
}: {
  court: number
  before: ListedBill[]
  out: ListedBill[]
  /** Whether the session is over. */
  over: boolean
}) {
  const { t } = useTranslation("committees")
  const router = useRouter()
  const bills = { before, out }
  // A committee that has sent all its bills on opens on those.
  const first: Which = before.length > 0 ? "before" : "out"
  const [list, setList] = useState<Which>(() => {
    const asked = one(router.query.list)
    return asked === "before" || asked === "out" ? asked : first
  })
  const [find, setFind] = useState(() => one(router.query.find))
  const [shown, setShown] = useState(FIRST)

  const matched = useMemo(
    () => ({ before: found(before, find), out: found(out, find) }),
    [before, out, find]
  )
  const rows = matched[list]
  const other: Which = list === "before" ? "out" : "before"
  const said = (key: string) => (over ? `${key}_over` : key)

  const choose = (next: Which) => {
    setList(next)
    setShown(FIRST)
  }
  const search = (text: string) => {
    setFind(text)
    setShown(FIRST)
  }

  // The address follows a moment after, so typing is not held up by it.
  useEffect(() => {
    if (!router.isReady) return
    const { list: _l, find: _f, ...rest } = router.query
    const query = {
      ...rest,
      ...(list !== first ? { list } : {}),
      ...(find ? { find } : {})
    }
    if (JSON.stringify(query) === JSON.stringify(router.query)) return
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
  }, [list, find])

  return (
    <div>
      <Tools role="search" aria-label={t("bills.search_label")}>
        <Search
          type="search"
          value={find}
          placeholder={t("bills.search_hint")}
          aria-label={t("bills.search")}
          onChange={e => search(e.target.value)}
        />
        <Choice role="group" aria-label={t("bills.which")}>
          {LISTS.map(which => (
            <button
              key={which}
              type="button"
              aria-pressed={list === which}
              onClick={() => choose(which)}
            >
              {t(which === "before" ? said("bills.before") : "bills.out")}{" "}
              <span>{matched[which].length.toLocaleString("en-US")}</span>
            </button>
          ))}
        </Choice>
      </Tools>
      {find.trim() ? (
        <Means role="status">
          <strong>{t("bills.showing", { count: rows.length })}</strong>{" "}
          <TextButton type="button" onClick={() => search("")}>
            {t("bills.clear")}
          </TextButton>
        </Means>
      ) : (
        bills[list].length > 0 && (
          <Means>
            {t(
              list === "before" ? said("bills.before_means") : "bills.out_means"
            )}
          </Means>
        )
      )}
      {rows.length > 0 ? (
        <Rows
          aria-label={t(list === "before" ? said("bills.before") : "bills.out")}
        >
          {rows.slice(0, shown).map(bill => (
            <BillRow key={bill[0]} court={court} bill={bill} over={over} />
          ))}
        </Rows>
      ) : (
        <Empty>
          {bills[list].length === 0
            ? t(said(`bills.none_${list}`))
            : t("bills.empty")}{" "}
          {find.trim() && matched[other].length > 0 && (
            <TextButton type="button" onClick={() => choose(other)}>
              {t(`bills.in_${other}`, { count: matched[other].length })}
            </TextButton>
          )}
        </Empty>
      )}
      <ShowMore
        total={rows.length}
        shown={shown}
        step={STEP}
        onShow={setShown}
      />
    </div>
  )
}
