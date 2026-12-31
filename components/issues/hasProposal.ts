import {
  goesBySubIssues,
  isProposal,
  sortedByNumber
} from "../../functions/src/shared"

type BillDocument = {
  court: number
  id: string
  content?: { Title?: string; LegislationTypeName?: string }
}

/**
 * Whether a document of the bills collection has a proposal's page: a bill of
 * some kind, of a session with issue pages, and not an order, a report or an
 * amendment. What was sorted is one, whatever the record calls it.
 */
export const hasProposal = async ({
  court,
  id,
  content
}: BillDocument): Promise<boolean> =>
  goesBySubIssues(court) &&
  (isProposal(content?.LegislationTypeName ?? "", content?.Title ?? "") ||
    (await sortedByNumber(court)
      .then(({ places, many }) => places.has(id) || many.has(id))
      .catch(() => false)))
