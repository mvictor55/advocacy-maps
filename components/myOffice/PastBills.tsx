import { useTranslation } from "next-i18next"
import Link from "next/link"
import { useState } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { Button, Spinner } from "components/bootstrap"
import { formatHistoryDate } from "components/bill/v2/dates"
import { formatBillId } from "components/formatting"
import { lastDayOf, sessionOver, sessionYears } from "components/issues/session"
import { statusWords } from "components/issues/standing"
import { PastBill, readPastBills } from "./readPastBills"
import { officeHref } from "./places"

const Wrap = styled.div`
  max-width: 860px;
  margin-top: 1.25rem;

  h2 {
    font-size: 1.375rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }

  h2:not(:first-child) {
    margin-top: 2rem;
    font-size: 1.125rem;
  }
`

const Rows = styled.ul`
  margin: 0 0 1rem;
  padding: 0;
  list-style: none;
  background: var(--maple-surface-base, #fff);
  border: 1px solid var(--maple-surface-border, #dee2e6);
  border-radius: 0.5rem;

  li {
    padding: 0.75rem 1rem;
  }

  li + li {
    border-top: 1px solid var(--maple-surface-border, #dee2e6);
  }

  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.4;
  }

  p {
    margin: 0.25rem 0 0;
    color: var(--maple-text-body);
  }

  .status {
    font-weight: 600;
    color: var(--maple-text-strong);
  }

  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1rem;
    font-size: 0.9rem;
  }
`

const SHOWN = 25

function Row({
  bill,
  court,
  briefs
}: {
  bill: PastBill
  court: number
  briefs: boolean
}) {
  const { t } = useTranslation(["myOffice", "billStatus"])
  const { id, title, last, ended, wentOnAs, alone, alsoNumbered } = bill
  const status = t(statusWords(ended.stage, ended.end, sessionOver(court)))
  const [before, after = ""] = wentOnAs
    ? t(
        !wentOnAs.known
          ? "past.wentOnUnknown"
          : wentOnAs.sent
          ? "past.wentOn"
          : "past.wentFurther",
        { bill: "\n", status }
      ).split("\n")
    : []
  return (
    <li>
      <h3>
        <Link href={`/bills/${court}/${id}`}>{title}</Link>
      </h3>
      <p className="status">
        {wentOnAs ? (
          <>
            {before}
            {wentOnAs.known ? (
              <Link href={`/bills/${court}/${wentOnAs.id}`}>
                {formatBillId(wentOnAs.id)}
              </Link>
            ) : (
              formatBillId(wentOnAs.id)
            )}
            {after}
          </>
        ) : (
          status
        )}
      </p>
      {alone && (
        <p>
          {t("past.own", {
            bill: formatBillId(id),
            status: t(statusWords(alone.stage, alone.end, sessionOver(court)))
          })}
        </p>
      )}
      <p className="more">
        <span>{formatBillId(id)}</span>
        {alsoNumbered.length > 0 && (
          <span>
            {t("past.also", {
              bills: alsoNumbered.map(formatBillId).join(", ")
            })}
          </span>
        )}
        <span>
          {last
            ? t("past.last", { date: formatHistoryDate(last) })
            : t("past.noAction")}
        </span>
        {briefs && (
          <Link href={officeHref("research", court, id)}>
            {t("past.brief")}{" "}
            <span className="visually-hidden">
              {t("past.of", { bill: formatBillId(id) })}
            </span>
          </Link>
        )}
      </p>
    </li>
  )
}

function List(props: { bills: PastBill[]; court: number; briefs: boolean }) {
  const { t } = useTranslation("myOffice")
  const [all, setAll] = useState(false)
  const { bills, ...rest } = props
  return (
    <>
      <Rows>
        {bills.slice(0, all ? undefined : SHOWN).map(bill => (
          <Row key={bill.id} bill={bill} {...rest} />
        ))}
      </Rows>
      {!all && bills.length > SHOWN && (
        <Button variant="outline-primary" onClick={() => setAll(true)}>
          {t("past.all", { count: bills.length })}
        </Button>
      )}
    </>
  )
}

/** The Past bills tab: what the member filed that session that did not become
 * law, and how each one ended. It keeps nothing for the office. */
export function PastBills({
  court,
  filed,
  loading,
  briefs
}: {
  court: number
  /** The bills the member filed that session. */
  filed: string[]
  /** Whether that is still being read. */
  loading: boolean
  /** Whether the Research tab is here to open a brief in. */
  briefs: boolean
}) {
  const { t } = useTranslation("myOffice")
  const { result, error } = useAsync(readPastBills, [court, filed.join(" ")])
  const years = sessionYears(court)
  const over = sessionOver(court)
  if (error)
    return (
      <Wrap role="alert">
        <p>{t("past.failed")}</p>
      </Wrap>
    )
  if (loading || !result)
    return (
      <Wrap role="status">
        <Spinner as="span" animation="border" size="sm" /> {t("past.loading")}
      </Wrap>
    )
  const { notLaw, lawAsAnother } = result
  if (notLaw.length + lawAsAnother.length === 0)
    return (
      <Wrap>
        <p>{t("past.none", { years })}</p>
      </Wrap>
    )
  return (
    <Wrap>
      {notLaw.length > 0 && (
        <>
          <h2>{t(over ? "past.title" : "past.title_open", { years })}</h2>
          <p>
            {t(over ? "past.lead" : "past.lead_open", {
              day: lastDayOf(court)?.toFormat("LLLL d, yyyy")
            })}
          </p>
          <List bills={notLaw} court={court} briefs={briefs} />
        </>
      )}
      {lawAsAnother.length > 0 && (
        <>
          <h2>{t("past.lawTitle")}</h2>
          <p>{t("past.lawLead")}</p>
          <List bills={lawAsAnother} court={court} briefs={briefs} />
        </>
      )}
    </Wrap>
  )
}
