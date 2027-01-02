const PRODUCTION_PROJECT = "digital-testimony-prod"

export const isProduction = () =>
  process.env.GCLOUD_PROJECT === PRODUCTION_PROJECT

/**
 * The server-side switch for what MAPLE 3.0 sends to followers: bills that
 * moved, and news of sub-issues and proposals, in the email digests
 * (notifications/deliverNotifications.ts), what a committee did with a bill,
 * in plain words, among its followers' notifications
 * (notifications/billNews.ts), and the daily job that moves followers along
 * when a bill is replaced or attached (subIssues/).
 * The website's feature flags do not reach the functions, so these have
 * their own.
 *
 * On only where `ISSUE_UPDATES=on` is set for the project, in
 * `functions/.env.<project>`. Anywhere else, the digests report new
 * testimony alone, as they did before, and the job does nothing.
 */
export const issueUpdatesEnabled = () => process.env.ISSUE_UPDATES === "on"

/**
 * Whether followers of a proposal, and of its sub-issues, are told when another
 * bill carries it, such as a budget: that it was posted, passed a chamber,
 * became law or dropped the proposal (subIssues/tellCarriedFollowers.ts). It
 * needs `ISSUE_UPDATES` too. The website's switch for the same pages is
 * `omnibusProposals`. Set per project in `functions/.env.<project>` as
 * `OMNIBUS`; anything but "on" and the job reads and writes nothing.
 */
export const omnibusEnabled = () =>
  issueUpdatesEnabled() && process.env.OMNIBUS === "on"

/**
 * Whether the daily job works out each bill's issues and parts of them and
 * stores them on the bill, for the bill search's issue filter
 * (billIssues/updateBillIssues.ts). The website's feature flags do not reach
 * Cloud Functions, so this is set per project in `functions/.env.<project>`
 * as `BILL_ISSUES`. Anything but "on" and the job reads and writes nothing.
 */
export const billIssuesEnabled = () => process.env.BILL_ISSUES === "on"

/**
 * Whether the daily job works out which bills of a session are one proposal,
 * by their texts, and stores it on them (proposals/updateProposals.ts). The
 * pages show each bill of a new session by itself until it has run. Set per
 * project in `functions/.env.<project>` as `PROPOSALS`; anything but "on" and
 * the job reads and writes nothing.
 */
export const proposalsEnabled = () => process.env.PROPOSALS === "on"

/**
 * Whether a person may cosign testimony on a bill, as they already can on a
 * committee of conference. The website's feature flags do not reach Cloud
 * Functions, so this is set per project in `functions/.env.<project>` as
 * `BILL_COSIGNS`. Anything but "on" keeps cosigning to conferences only.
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
 * Whether MAPLE sends testimony on a bill by email for its author: to their
 * own legislators, and to the committee where its hearing notice gives an
 * address, which then also gets one summary before the hearing
 * (testimonyEmails/, docs/testimony-emails.md). The website's switch
 * for the same is `testimonyEmails`. Set per project in
 * `functions/.env.<project>` as `TESTIMONY_EMAILS`; anything but "on" and
 * nothing is taken or sent.
 */
export const testimonyEmailsEnabled = () =>
  process.env.TESTIMONY_EMAILS === "on"
