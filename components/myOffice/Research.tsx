import { useTranslation } from "next-i18next"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { Form, Spinner } from "components/bootstrap"
import { BillBriefPanel } from "components/brief/BillBrief"
import { formatBillId } from "components/formatting"
import { byNumberDesc } from "components/LegislatorProfile/data/byNumberDesc"
import { currentGeneralCourt, generalCourts } from "functions/src/shared"
import { billsOf, findBills, FoundBill, RECENT } from "./findBills"
import { officeHref } from "./places"

const Wrap = styled.div`
  max-width: 860px;
  margin-top: 1.25rem;

  h2 {
    font-size: 1.375rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }

  h3 {
    margin: 1.25rem 0 0.5rem;
    font-size: 1rem;
    font-weight: 700;
  }
`

const Bills = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--maple-surface-base, #fff);
  border: 1px solid var(--maple-surface-border, #dee2e6);
  border-radius: 0.5rem;

  li + li {
    border-top: 1px solid var(--maple-surface-border, #dee2e6);
  }

  a {
    display: block;
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    text-decoration: none;
  }

  a:hover strong,
  a:focus-visible strong {
    text-decoration: underline;
  }

  span {
    display: block;
    color: var(--maple-text-body);
  }

  small {
    color: var(--maple-text-muted);
  }
`

const BillList = ({ bills, mine }: { bills: FoundBill[]; mine: string[] }) => {
  const { t } = useTranslation("myOffice")
  return (
    <Bills>
      {bills.map(({ number, title, primarySponsor }) => (
        <li key={number}>
          <Link href={officeHref("research", currentGeneralCourt, number)}>
            <strong>{formatBillId(number)}</strong>
            <span>{title}</span>
            {mine.includes(number) ? (
              <small>{t("research.yourBill")}</small>
            ) : (
              primarySponsor && (
                <small>{t("research.filedBy", { name: primarySponsor })}</small>
              )
            )}
          </Link>
        </li>
      ))}
    </Bills>
  )
}

const search = async (words: string) =>
  words ? findBills(currentGeneralCourt, words) : []

/** Find a bill to be briefed on: the member's own recent ones, until something
 * is typed. What is typed is not kept anywhere. */
function BillFinder({ filed }: { filed: string[] }) {
  const { t } = useTranslation("myOffice")
  const [typed, setTyped] = useState("")
  const [words, setWords] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setWords(typed.trim()), 250)
    return () => clearTimeout(timer)
  }, [typed])
  const recent = useMemo(
    () => [...filed].sort(byNumberDesc).slice(0, RECENT),
    [filed]
  )
  const own = useAsync(billsOf, [currentGeneralCourt, recent])
  const found = useAsync(search, [words])
  const { loading, error, result = [] } = words ? found : own
  const { FirstYear, SecondYear } = generalCourts[currentGeneralCourt]!
  // The member's own come first here too.
  const bills = [...result].sort(
    (a, b) => +filed.includes(b.number) - +filed.includes(a.number)
  )

  return (
    <>
      <h2>{t("research.title")}</h2>
      <p>{t("research.help")}</p>
      <Form role="search" onSubmit={e => e.preventDefault()}>
        <Form.Group controlId="office-bill">
          <Form.Label className="fw-bold">{t("research.label")}</Form.Label>
          <Form.Control
            type="search"
            value={typed}
            placeholder={t("research.example") ?? undefined}
            onChange={e => setTyped(e.target.value)}
          />
        </Form.Group>
      </Form>
      <div aria-live="polite">
        {error ? (
          <p className="mt-3">{t("research.failed")}</p>
        ) : loading ? (
          <p className="mt-3">
            <Spinner as="span" animation="border" size="sm" />{" "}
            {t("research.searching")}
          </p>
        ) : bills.length > 0 ? (
          <>
            <h3>{t(words ? "research.results" : "research.yours")}</h3>
            <BillList bills={bills} mine={filed} />
          </>
        ) : (
          words && (
            <p className="mt-3">
              {t("research.none", {
                words,
                years: `${FirstYear}–${SecondYear}`
              })}
            </p>
          )
        )}
      </div>
    </>
  )
}

/** The Research tab: find a bill, and read the brief on it in place. */
export function Research({
  bill,
  filed,
  askMaple
}: {
  bill: { court: number; id: string } | null
  /** The bills the member filed. */
  filed: string[]
  /** Whether Ask MAPLE is here to take a follow-up question. */
  askMaple: boolean
}) {
  const { t } = useTranslation("myOffice")
  return (
    <Wrap>
      {bill ? (
        <>
          <div className="d-flex flex-wrap gap-3">
            <Link href={officeHref("research")}>{t("research.back")}</Link>
            <Link href={`/bills/${bill.court}/${bill.id}`}>
              {t("research.billPage")}
            </Link>
          </div>
          <BillBriefPanel
            key={bill.id}
            court={bill.court}
            billId={bill.id}
            heading="h2"
            actions={
              askMaple && (
                <Link
                  href={`${officeHref("ask-maple", "new")}?about=${bill.id}`}
                  className="btn btn-primary mb-3"
                >
                  {t("research.followUp")}
                </Link>
              )
            }
          />
        </>
      ) : (
        <BillFinder filed={filed} />
      )}
    </Wrap>
  )
}
