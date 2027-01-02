import { formatBillId } from "../formatting"
import type { ProposalRef } from "./loadProposal"
import { shortTitle } from "./shortTitle"

/** What a proposal is called: a short form of its furthest bill's title. */
export const proposalTitle = ({ id, title }: ProposalRef) =>
  title ? shortTitle(title) : formatBillId(id)
