// The issues are kept in functions/src/shared/issues.ts, where the server's
// daily job that works out each bill's issue reads them too.
export {
  isIssue,
  issueNow,
  issueOf,
  ISSUES,
  issuesOn
} from "../../functions/src/shared/issues"
export type { Issue, IssueKey } from "../../functions/src/shared/issues"
