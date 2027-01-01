import { fateOf } from "components/issues/fates"
import { formatBillId } from "components/formatting"
import { Internal, maple } from "components/links"
import { sessionOver } from "components/issues/session"
import { ProposalNow, readProposalNow } from "components/issues/proposalNow"
import { useTranslation } from "next-i18next"
import { ReactNode, useEffect, useState } from "react"
import styled from "styled-components"
import { formatHistoryDate } from "./dates"

/**
 * The proposal the bill is of, read in the browser after the page has loaded.
 * Undefined until it has been read. Null where the bill has none (`enabled`) or
 * it can't be read: the page then says only where the bill itself is.
 */
export function useProposalNow(
  court: number,
  billId: string,
  enabled: boolean | undefined
): ProposalNow | null | undefined {
  const [state, setState] = useState<{ of: string; is: ProposalNow | null }>()
  const of = `${court}/${billId}`
  useEffect(() => {
    if (!enabled) return
    let current = true
    readProposalNow(court, billId)
      .catch(() => null)
      .then(is => current && setState({ of, is }))
    return () => {
      current = false
    }
  }, [court, billId, enabled, of])
  if (enabled === false) return null
  return enabled && state?.of === of ? state.is : undefined
}

const Lines = styled.dl`
  margin: 0;
  padding: var(--maple-space-sm) var(--maple-space-md);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-left: 4px solid var(--bs-secondary);
  border-radius: var(--maple-radius-md);
  font-size: 0.95rem;
  line-height: 1.4;
  color: var(--maple-text-strong);

  div + div {
    margin-top: var(--maple-space-xs);
  }

  dt,
  dd {
    display: inline;
    margin: 0;
  }

  dt {
    font-weight: 400;
    color: var(--maple-text-body);
  }

  dd {
    font-weight: 600;
  }

  a {
    color: var(--maple-brand-primary);
  }

  .when {
    font-weight: 400;
    color: var(--maple-text-muted);
    white-space: nowrap;
  }
`

/**
 * For a bill that went into another, or one with the same text is further
 * along: where this one officially sits, and where that one stands, a line
 * each.
 */
export function ProposalNowLines({
  billId,
  stands,
  proposal
}: {
  billId: string
  /** The bill's own status, in the page's words. */
  stands: ReactNode
  proposal: ProposalNow
}) {
  const { t, i18n } = useTranslation("billPage")
  const { now } = proposal
  const [before, after = ""] = t(
    proposal.sameText ? "header.sameText" : "header.proposalNow",
    { bill: formatBillId(now.id) }
  ).split(formatBillId(now.id))
  return (
    <Lines data-testid="proposal-now">
      <div>
        <dt>{t("header.thisBill", { bill: formatBillId(billId) })}</dt>{" "}
        <dd>{stands}</dd>
      </div>
      <div>
        <dt>
          {before}
          <Internal href={maple.bill({ court: proposal.court, id: now.id })}>
            {formatBillId(now.id)}
          </Internal>
          {after}
        </dt>{" "}
        <dd>{fateOf(t, i18n.language, now, sessionOver(proposal.court))}</dd>
        {proposal.last && (
          <span className="when"> · {formatHistoryDate(proposal.last)}</span>
        )}
      </div>
    </Lines>
  )
}

/** The bill testimony goes to, where that isn't the one whose page this is:
 * the one that has the proposal now, while there is still something to say on
 * it. */
export const writesOn = (proposal?: ProposalNow | null) =>
  proposal?.moved &&
  proposal.now.stage !== "law" &&
  !sessionOver(proposal.court)
    ? { id: proposal.now.id, court: proposal.court }
    : undefined
