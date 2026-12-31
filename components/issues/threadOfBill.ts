import { issueOfBill, ThreadPointer } from "../../functions/src/shared"
import type { FeatureFlags } from "../featureFlags"

// A bill's thread and its issue are found in
// functions/src/shared/threadOfBill.ts, where the server's daily job works
// them out for every bill of the session, by the same rule.
export {
  committeeIssueOf,
  hostCommittee,
  issueOfBill,
  threadOfBill
} from "../../functions/src/shared"
export type {
  BillForThread,
  HeardAt,
  HearingHost,
  ThreadPointer,
  ThreadReaders
} from "../../functions/src/shared"

/**
 * Whether a bill's page shows the bill's older topic tags. Where the issues
 * stand in for the tags (the issuesEverywhere flag), a bill whose page names
 * its issue leaves them out. A bill with no issue has nothing in their
 * place, and keeps them: shown once its thread has been read (`read`) and
 * has given no issue either, so they never show and then go.
 */
export const keepsTopicTags = (
  {
    issuePages,
    issuesEverywhere
  }: Pick<FeatureFlags, "issuePages" | "issuesEverywhere">,
  bill: { currentCommittee?: { id?: string } },
  thread: ThreadPointer | null,
  read: boolean
) => !(issuePages && issuesEverywhere) || (read && !issueOfBill(bill, thread))
