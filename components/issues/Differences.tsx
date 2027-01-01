import { useTranslation } from "next-i18next"
import styled, { css } from "styled-components"
import type { Difference } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { compareHref } from "./address"
import { fateOf } from "./fates"
import { Section, SectionTitle } from "./IssueDetails"
import type { ProposalBill, TextPair } from "./loadProposal"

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

const Source = styled.p`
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

/**
 * How a proposal's bills differ: a row for each bill, a column for each
 * difference a reader would care about, and where the bill stands
 * (functions/src/shared/proposals/differences.ts). The roles are written out
 * because a table drawn as blocks, as on a phone, is no table to some screen
 * readers.
 */
export function Differences({
  court,
  id,
  bills,
  differences,
  texts,
  over
}: {
  court: number
  id: string
  bills: ProposalBill[]
  differences: Difference[]
  texts: TextPair[]
  /** Whether the session is over. */
  over: boolean
}) {
  const { t, i18n } = useTranslation("issues")
  const status = t("proposal.differences.status")
  return (
    <Section id="differences" aria-labelledby="differences-title">
      <SectionTitle id="differences-title">
        {t("thread.nav.differences")}
      </SectionTitle>
      <Table
        role="table"
        aria-labelledby="differences-title"
        $side={sideBySide(differences.length)}
      >
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              {t("proposal.differences.bill")}
            </th>
            {differences.map(({ what }) => (
              <th key={what} role="columnheader" scope="col">
                {what}
              </th>
            ))}
            <th role="columnheader" scope="col">
              {status}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {bills.map(bill => (
            <tr key={bill.id} role="row">
              <th role="rowheader" scope="row">
                <DottedInternal href={maple.bill({ court, id: bill.id })}>
                  {formatBillId(bill.id)}
                </DottedInternal>
              </th>
              {differences.map(({ what, says }) => (
                <td key={what} role="cell">
                  <Name>{what}</Name>
                  <Says>{says[bill.id]}</Says>
                </td>
              ))}
              <td role="cell">
                <Name>{status}</Name>
                {fateOf(t, i18n.language, bill, over)}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Source>
        {t("proposal.differences.who")}{" "}
        <CompareLinks court={court} id={id} texts={texts} />
      </Source>
    </Section>
  )
}
