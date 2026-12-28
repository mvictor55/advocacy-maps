import { statusWords } from "components/issues/standing"
import { formatBillId } from "components/formatting"
import { Internal, maple } from "components/links"
import { sessionOver } from "components/issues/session"
import { ProposalNow, readProposalNow } from "components/issues/proposalNow"
import type { ThreadPointer } from "components/issues/threadOfBill"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { formatHistoryDate } from "./dates"

/**
 * The proposal the bill is one number of, read in the browser once the bill's
 * thread is known. Null until it has been read, and where the bill has no
 * proposal page or it can't be read: the page then says only where the bill
 * itself is, as it does for a bill of no proposal.
 */
export function useProposalNow(
  court: number,
  billId: string,
  thread: ThreadPointer | null
): ProposalNow | null {
  const [state, setState] = useState<{ of: string; is: ProposalNow | null }>()
  const eventId = thread?.eventId
  const of = `${court}/${billId}/${eventId}`
  useEffect(() => {
    if (eventId === undefined) return
    let current = true
    readProposalNow(court, eventId, billId)
      .catch(() => null)
      .then(is => current && setState({ of, is }))
    return () => {
      current = false
    }
  }, [court, billId, eventId, of])
  return state?.of === of ? state.is : null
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
 * For a bill whose proposal has moved on under another number: where this
 * number officially sits, and where the proposal is now, a line each.
 */
export function ProposalNowLines({
  billId,
  stands,
  proposal
}: {
  billId: string
  /** The bill's own status, in the page's words. */
  stands: string
  proposal: ProposalNow
}) {
  const { t } = useTranslation("billPage")
  const [before, after = ""] = t("header.proposalNow", {
    bill: formatBillId(proposal.billId)
  }).split(formatBillId(proposal.billId))
  return (
    <Lines data-testid="proposal-now">
      <div>
        <dt>{t("header.thisBill", { bill: formatBillId(billId) })}</dt>{" "}
        <dd>{stands}</dd>
      </div>
      <div>
        <dt>
          {before}
          <Internal
            href={maple.bill({ court: proposal.court, id: proposal.billId })}
          >
            {formatBillId(proposal.billId)}
          </Internal>
          {after}
        </dt>{" "}
        <dd>
          {t(
            statusWords(
              proposal.stage,
              proposal.end,
              sessionOver(proposal.court)
            )
          )}
        </dd>
        {proposal.last && (
          <span className="when"> · {formatHistoryDate(proposal.last)}</span>
        )}
      </div>
    </Lines>
  )
}

/** The bill testimony on a proposal goes to, where that isn't the one whose
 * page this is: the number that carries it, while there is still something
 * to say on it. */
export const writesOn = (proposal: ProposalNow | null) =>
  proposal?.moved && proposal.stage !== "law" && !sessionOver(proposal.court)
    ? { id: proposal.billId, court: proposal.court }
    : undefined
