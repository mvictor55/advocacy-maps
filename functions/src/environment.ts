const PRODUCTION_PROJECT = "digital-testimony-prod"

export const isProduction = () =>
  process.env.GCLOUD_PROJECT === PRODUCTION_PROJECT

/**
 * The server-side switch for what MAPLE 3.0 sends to followers: bills that
 * moved, and news of sub-issues, proposals and hearings, in the email digests
 * (notifications/deliverNotifications.ts), and the daily job that keeps the
 * followers of sub-issues, proposals and hearings up to date (subIssues/).
 * The website's feature flags do not reach the functions, so these have
 * their own.
 *
 * On only where `ISSUE_UPDATES=on` is set for the project, in
 * `functions/.env.<project>`. Anywhere else, the digests report new
 * testimony alone, as they did before, and the job does nothing.
 */
export const issueUpdatesEnabled = () => process.env.ISSUE_UPDATES === "on"

/**
 * Whether the daily job works out each bill's issues and parts of them and
 * stores them on the bill, for the bill search's issue filter
 * (billIssues/updateBillIssues.ts). The website's feature flags do not reach
 * Cloud Functions, so this is set per project in `functions/.env.<project>`
 * as `BILL_ISSUES`. Anything but "on" and the job reads and writes nothing.
 */
export const billIssuesEnabled = () => process.env.BILL_ISSUES === "on"

/**
 * Whether a person may cosign testimony on a bill, as they already can on a
 * committee of conference, and withdraw that cosign. The website's feature
 * flags do not reach Cloud Functions, so this is set per project in
 * `functions/.env.<project>` as `BILL_COSIGNS`. Anything but "on" keeps
 * cosigning to conferences only.
 */
export const billCosignsEnabled = () => process.env.BILL_COSIGNS === "on"

/**
 * Whether a finished hearing transcript is also split into segments for
 * search by meaning (hearings/transcriptSegments.ts), which the vector-index
 * trigger then embeds. Set per project in `functions/.env.<project>` as
 * `TRANSCRIPT_SEGMENTS`. Anything but "on" leaves transcripts as they were:
 * Ask MAPLE's transcript search then matches words, as it does for any
 * hearing without segments.
 */
export const transcriptSegmentsEnabled = () =>
  process.env.TRANSCRIPT_SEGMENTS === "on"

/**
 * Whether a person with published testimony on a bill is told when a
 * committee changes it: the bill is carried on by a new number, or reported
 * favorably, adversely or to a study
 * (notifications/alertTestifiersOfBillChanges.ts), and whether the email
 * digests report it (notifications/deliverNotifications.ts). The website's
 * feature flags do not reach Cloud Functions, so this is set per project in
 * `functions/.env.<project>` as `BILL_CHANGE_ALERTS`. Anything but "on" and
 * nothing is read, written or sent.
 */
export const billChangeAlertsEnabled = () =>
  process.env.BILL_CHANGE_ALERTS === "on"
