import { useEffect, useState } from "react"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { shortTitle } from "components/issues/shortTitle"
import { Internal, maple } from "components/links"
import { formatDate } from "./format"
import { LawIssues, lawKey } from "./stats"
import type { SessionLaw } from "./types"

const PAGE = 25

/** The laws the filters leave, a page at a time, each linked to its page. */
export function LawTable({
  court,
  laws,
  issues,
  issueName
}: {
  court: number
  laws: SessionLaw[]
  issues: LawIssues
  issueName: (key: string) => string
}) {
  const { t } = useTranslation("wrapped")
  const [shown, setShown] = useState(PAGE)
  // A new set of laws starts from its first page.
  useEffect(() => setShown(PAGE), [laws])

  if (laws.length === 0) return <None>{t("table.none")}</None>
  const rest = laws.length - shown

  return (
    <>
      <Table>
        <caption className="visually-hidden">{t("table.caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("table.law")}</th>
            <th scope="col">{t("table.approved")}</th>
            <th scope="col">{t("table.type")}</th>
            <th scope="col">{t("table.issue")}</th>
            <th scope="col" className="count">
              {t("table.numbers")}
            </th>
          </tr>
        </thead>
        <tbody>
          {laws.slice(0, shown).map(law => {
            const issue = issues[lawKey(law)]
            return (
              <tr key={lawKey(law)}>
                <td className="law">
                  <Internal href={maple.law({ court, ...law })}>
                    {law.person ? law.title : shortTitle(law.title)}
                  </Internal>
                  <span>
                    {[
                      t("table.actLabel", {
                        year: law.year,
                        chapter: law.chapter
                      }),
                      ...law.places
                    ].join(" · ")}
                  </span>
                </td>
                <td className="date" data-label={t("table.approved")}>
                  {formatDate(law.approved)}
                </td>
                <td data-label={t("table.type")}>{t(`types.${law.type}`)}</td>
                <td data-label={t("table.issue")}>
                  {issue && issueName(issue)}
                </td>
                <td className="count" data-label={t("table.numbers")}>
                  {law.numbers.length}
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
      {rest > 0 && (
        <More>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setShown(shown + PAGE)}
          >
            {t("table.more", { count: Math.min(PAGE, rest) })}
          </button>
          <button
            type="button"
            className="btn btn-link"
            onClick={() => setShown(laws.length)}
          >
            {t("table.all", { count: laws.length })}
          </button>
        </More>
      )}
    </>
  )
}

/** On a phone each law is a block: its title, then its facts, each with the
 * column's name. */
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;

  th,
  td {
    text-align: left;
    vertical-align: top;
    padding: 0.625rem 0.75rem 0.625rem 0;
    border-bottom: 1px solid var(--maple-card-edge);
  }

  th {
    font-weight: 700;
    color: var(--maple-text-strong);
  }

  td.law {
    width: 48%;
    font-size: 0.95rem;
    line-height: 1.4;

    a {
      font-weight: 600;
    }
    span {
      display: block;
      font-size: 0.8125rem;
      color: var(--maple-text-muted);
    }
  }
  td.date {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .count {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 47.99rem) {
    &,
    tbody,
    tr,
    td {
      display: block;
    }
    thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    tr {
      padding: 0.75rem 0;
      border-bottom: 1px solid var(--maple-card-edge);
    }
    td,
    td.law,
    td.count {
      width: auto;
      padding: 0;
      border: 0;
      text-align: left;
    }
    td[data-label]:not(:empty)::before {
      content: attr(data-label) ": ";
      color: var(--maple-text-muted);
    }
  }
`

const More = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
`

const None = styled.p`
  margin: 0;
  color: var(--maple-text-muted);
`
