import { useTranslation } from "next-i18next"
import type { ReactNode } from "react"
import styled, { css } from "styled-components"
import type { Difference } from "../../functions/src/shared"
import type { Differs } from "../../functions/src/shared/omnibus"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { compareHref } from "./address"
import { fateOf } from "./fates"
import { Part } from "./HearingThreads"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { ProposalBill, TextPair } from "./loadProposal"
import type { InCarrier } from "./omnibus"

/** From which width the columns fit side by side, by how many differences there
 * are. Narrower than that, and for a proposal with more, each bill is a block of
 * its own with the name of a column over what the bill says: a table that is cut
 * off hides its last columns. */
const sideBySide = (differences: number) =>
  differences <= 2
    ? "(min-width: 48rem)"
    : differences <= 4
    ? "(min-width: 75rem)"
    : null

const blocks = css`
  &,
  tbody,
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
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr));
    gap: 0.375rem 1.5rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  tbody th {
    grid-column: 1 / -1;
  }
`

const columns = css`
  th,
  td {
    padding: 0.625rem 1rem 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  thead th {
    border-top: 0;
    font-size: 0.875rem;
    color: var(--maple-text-strong);
  }
  tbody th {
    white-space: nowrap;
  }
  .name {
    display: none;
  }
`

const Table = styled.table<{ $side: string | null }>`
  position: relative;
  width: 100%;
  margin-top: 0.75rem;
  border-collapse: collapse;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  th,
  td {
    text-align: left;
    vertical-align: top;
  }

  ${({ $side }) =>
    $side
      ? css`
          @media not all and ${$side} {
            ${blocks}
          }
          @media ${$side} {
            ${columns}
          }
        `
      : blocks}
`

/** The name of a cell's column, where the columns are not side by side. */
const Name = styled.span.attrs({ className: "name", "aria-hidden": true })`
  display: block;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--maple-text-muted);
`

const Says = styled.span`
  color: var(--maple-text-strong);
`

export const Source = styled.p`
  max-width: 44rem;
  margin: 0.75rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);

  a {
    display: inline-block;
    padding: 0.25rem 0;
  }
`

/** The proposal's own bills side by side, word for word. */
export function CompareLinks({
  court,
  id,
  texts
}: {
  court: number
  /** The first of the proposal's bills, which its address names. */
  id: string
  texts: TextPair[]
}) {
  const { t } = useTranslation("issues")
  return (
    <>
      {texts
        .filter(pair => pair.same)
        .map(({ from, to }, i) => (
          <span key={to}>
            {i > 0 && " · "}
            <DottedInternal href={compareHref(court, id, from, to)}>
              {t("proposal.why.compare", {
                from: formatBillId(from),
                to: formatBillId(to)
              })}
            </DottedInternal>
          </span>
        ))}
    </>
  )
}

/** The most dates and amounts that are given for one text. */
const MOST_VALUES = 6

/** "Dates and amounts that differ: July 1, 2028, where H.1 says July 1, 2027". */
function OtherValues({ values }: Pick<Differs, "values">) {
  const { t } = useTranslation("issues")
  const all = values.flatMap(({ bill, list }) =>
    list.map(([theirs, mine]) =>
      t("carried.value", { theirs, mine, bill: formatBillId(bill) })
    )
  )
  if (all.length === 0) return null
  const rest = all.length - MOST_VALUES
  const list = [
    ...all.slice(0, MOST_VALUES),
    ...(rest > 0 ? [t("carried.values_more", { count: rest })] : [])
  ].join("; ")
  return <Line>{t("carried.values", { list })}</Line>
}

/** Bills side by side: a row for each, a column for each thing that differs, and
 * where the bill stands. The roles are written out because a table drawn as
 * blocks, as on a phone, is no table to some screen readers. */
export function BillTable({
  labelledBy,
  columns,
  rows
}: {
  labelledBy: string
  columns: string[]
  rows: { key: string; name: ReactNode; cells: string[]; status: string }[]
}) {
  const { t } = useTranslation("issues")
  const status = t("proposal.differences.status")
  return (
    <Table
      role="table"
      aria-labelledby={labelledBy}
      $side={sideBySide(columns.length)}
    >
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            {t("proposal.differences.bill")}
          </th>
          {columns.map(column => (
            <th key={column} role="columnheader" scope="col">
              {column}
            </th>
          ))}
          <th role="columnheader" scope="col">
            {status}
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(row => (
          <tr key={row.key} role="row">
            <th role="rowheader" scope="row">
              {row.name}
            </th>
            {row.cells.map((cell, i) => (
              <td key={columns[i]} role="cell">
                <Name>{columns[i]}</Name>
                <Says>{cell}</Says>
              </td>
            ))}
            <td role="cell">
              <Name>{status}</Name>
              {row.status}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

/**
 * How a proposal's bills differ: a row for each bill, a column for each
 * difference a reader would care about, and where the bill stands
 * (functions/src/shared/proposals/differences.ts). Under them, how the bills
 * that carry it beside others differ from it.
 */
export function Differences({
  court,
  id,
  bills,
  differences,
  inCarriers,
  texts,
  over
}: {
  court: number
  id: string
  bills: ProposalBill[]
  differences: Difference[]
  inCarriers: InCarrier[]
  texts: TextPair[]
  /** Whether the session is over. */
  over: boolean
}) {
  const { t, i18n } = useTranslation("issues")
  return (
    <Section id="differences" aria-labelledby="differences-title">
      <SectionTitle id="differences-title">
        {t("thread.nav.differences")}
      </SectionTitle>
      {differences.length > 0 && (
        <BillTable
          labelledBy="differences-title"
          columns={differences.map(({ what }) => what)}
          rows={bills.map(bill => ({
            key: bill.id,
            name: (
              <DottedInternal href={maple.bill({ court, id: bill.id })}>
                {formatBillId(bill.id)}
              </DottedInternal>
            ),
            cells: differences.map(({ says }) => says[bill.id]),
            status: fateOf(t, i18n.language, bill, over)
          }))}
        />
      )}
      {inCarriers.flatMap(({ carrier, differs }) =>
        differs.map(({ version, says, values }) => (
          <div key={version}>
            <Part as="h3">
              <DottedInternal href={maple.bill({ court, id: version })}>
                {formatBillId(version)}
              </DottedInternal>
              {`, ${carrier.name}`}
            </Part>
            {says.map(says => (
              <Line key={says}>{says}</Line>
            ))}
            <OtherValues values={values} />
          </div>
        ))
      )}
      <Source>
        {t("proposal.differences.who")}{" "}
        <CompareLinks court={court} id={id} texts={texts} />
      </Source>
    </Section>
  )
}
