import { useRouter } from "next/router"
import { z } from "zod"

export const FeatureFlags = z.object({
  /** Testimony diffing in the detail page */
  testimonyDiffing: z.boolean().default(false),
  /** Notifications and follows */
  notifications: z.boolean().default(false),
  /** Bill Tracker on Bill Details */
  billTracker: z.boolean().default(false),
  /** Follow button for organizations */
  followOrg: z.boolean().default(false),
  /** Lobbying Table */
  lobbyingTable: z.boolean().default(false),
  /** Hearings and Transcriptions **/
  hearingsAndTranscriptions: z.boolean().default(false),
  /** Phone Verification UI changes **/
  phoneVerificationUI: z.boolean().default(false),
  /** Ballot Questions feature */
  ballotQuestions: z.boolean().default(false),
  /** Legislators Page feature **/
  legislators: z.boolean().default(false),
  /** Conference committee pages and their links from bills and hearings */
  conferences: z.boolean().default(false),
  /** Conferences no longer taking input (report filed, enacted, dissolved):
   * off, they appear nowhere and their pages are not found */
  closedConferences: z.boolean().default(false),
  /** Ask MAPLE chat: its pages and API routes (no nav link). Needs the chat agent deployed */
  askMaple: z.boolean().default(false),
  /** Research briefs on bills for legislative staff (beta): the brief page, its API route and
   * the link on bill pages. Needs the chat agent deployed */
  legislatorBrief: z.boolean().default(false),
  /** The redesigned bill detail page (header, stat tiles and tabs) */
  billPageV2: z.boolean().default(false),
  /** On phones, the redesigned bill page as one long page with links that
   * jump to each section, in place of tabs. Wider screens keep the tabs */
  billPageJumpLinks: z.boolean().default(false),
  /** One tracker on the redesigned bill page: "Where it stands" alone, in
   * place of it and the Bill Tracker side by side. It is then also beside
   * the tabs other than the Overview, where the Bill Tracker was. A
   * document "Where it stands" has no steps for keeps the Bill Tracker. */
  oneBillTracker: z.boolean().default(false),
  /** How each legislator voted on a roll call, read from the votes
   * collection, which the dev project holds. Off in production. */
  billVotes: z.boolean().default(false),
  /** Issue pages, which group bills by the hearing they were heard at */
  issuePages: z.boolean().default(false),
  /** The 27 issues in place of the older topic tags: the homepage's topics
   * open the issues page, and a legislator's page lists priorities and bills
   * by issue. Needs issuePages. The topic tags stay stored either way. */
  issuesEverywhere: z.boolean().default(false),
  /** Guided sign-up at /get-started: a short tour that ends in an account */
  guidedSignUp: z.boolean().default(false),
  /** Find your legislators by typing your address, above the pickers */
  legislatorAddressLookup: z.boolean().default(false),
  /** "About This District" on a legislator's District tab: Census figures
   * for the district, shown once the district's profile has been built
   * (docs/district-profiles.md) */
  districtProfile: z.boolean().default(false),
  /** Cosign someone's testimony on a bill. Cloud Functions accept one only
   * where `BILL_COSIGNS` is "on" (functions/src/environment.ts). */
  billCosigns: z.boolean().default(false),
  /** On the last step of testifying on a bill, and in the cosign form, a box
   * already ticked that follows the proposal
   * (components/publish/useFollowOnTestify.ts). Needs notifications; with
   * issuePages off, it follows the bill alone. */
  followOnTestify: z.boolean().default(false),
  /** A letter several people sent word for word is listed once, with how many
   * sent it and who, on the redesigned bill page and the issue pages
   * (components/testimony/formLetters.ts) */
  formLetterGroups: z.boolean().default(false),
  /** Signing in from a Follow, Cosign or Write testimony button: the log-in
   * page says what it is for, offers a new account and a forgotten
   * password, and the reader is taken back with what they asked for done
   * (components/auth/signInResume.ts). Off, the log-in page is as before. */
  signInResume: z.boolean().default(false),
  /** A proposed plainer label for the button that opens an issue's menu of
   * hearings on a phone: "Hearings on this issue" for "Narrow by hearing".
   * Needs issuePages. */
  plainHearingMenuLabel: z.boolean().default(false),
  /** The Community Health page opens with what communities say they need,
   * counted from published assessments, and its hearings move to a page of
   * their own, Access to Care (docs/issue-pages.md). Needs issuePages. */
  issueNeeds: z.boolean().default(false),
  /** Small fixes to pages the live site shows today: plain words on the
   * search pages' filter tags, the BETA tag's colours and the grey of muted
   * text, the hearing page's title and bill numbers, and a page-not-found
   * page with ways on. Off there until they are released. */
  livePagePolish: z.boolean().default(false),
  /** Filter the bill search by topic, issue and sub-issue, in place
   * of the older topic tags, for the sessions whose bills have been placed
   * among the issues. The search index has to hold their places first
   * (docs/issue-pages.md, "The issue filter in bill search"); until it does
   * the search keeps the Topics filter, on or off. */
  issueFilter: z.boolean().default(false),
  /** Legislature Wrapped: a recap of the laws a session made */
  legislatureWrapped: z.boolean().default(false),
  /** A page for each committee that has bills, a list of them at
   * /committees, and committee names that open them (docs/committee-pages.md). */
  committeePages: z.boolean().default(false),
  /** My office: a page of tools for a legislator's approved account, in place
   * of "Tools for your office" on the page it claimed (docs/my-office.md).
   * Its tabs also need askMaple and legislatorBrief. */
  myOffice: z.boolean().default(false),
  /** Omnibus proposals, and every other bill that carries proposals: a page of
   * the proposals in each, a page for a proposal that no bill is just about,
   * and what happened to a proposal in them, at the top of its page
   * (docs/omnibus.md). */
  omnibusProposals: z.boolean().default(false),
  /** The amendments filed to a bill: a tab on the redesigned bill page, which
   * amendment added each section of a big bill, and where a proposal was offered
   * as one (docs/amendments.md). Needs billPageV2. */
  amendments: z.boolean().default(false),
  /** MAPLE sends testimony on a bill by email for its author, in place of
   * their own email program (docs/testimony-emails.md). Cloud Functions do so
   * only where `TESTIMONY_EMAILS` is "on" (functions/src/environment.ts), so
   * turn that on first. In the address, as `?testimonyEmails=enabled`, it
   * shows the pages as a test that sends nothing. */
  testimonyEmails: z.boolean().default(false),
  /** On a bill's page, "Follow this proposal" says that it covers any bill that
   * joins later. That is done by a morning job
   * (functions/src/subIssues/updateProposalFollowers.ts), which the website
   * can't see: turn this on only once that job is deployed with
   * `ISSUE_UPDATES` "on" for the same project. Needs issuePages. */
  proposalUpdates: z.boolean().default(false)
})

export type FeatureFlags = z.infer<typeof FeatureFlags>

const Env = z.union([
  z.literal("development"),
  z.literal("test"),
  z.literal("production")
])
type Env = z.infer<typeof Env>

const defaults: Record<Env, FeatureFlags> = {
  development: {
    testimonyDiffing: false,
    notifications: true,
    billTracker: true,
    followOrg: true,
    lobbyingTable: true,
    hearingsAndTranscriptions: true,
    phoneVerificationUI: true,
    ballotQuestions: false,
    legislators: true,
    conferences: true,
    closedConferences: true,
    askMaple: true,
    legislatorBrief: true,
    billPageV2: true,
    billPageJumpLinks: true,
    oneBillTracker: true,
    billVotes: true,
    issuePages: true,
    issuesEverywhere: true,
    guidedSignUp: true,
    legislatorAddressLookup: true,
    districtProfile: true,
    billCosigns: true,
    followOnTestify: true,
    signInResume: true,
    plainHearingMenuLabel: true,
    issueNeeds: true,
    livePagePolish: true,
    issueFilter: false,
    formLetterGroups: true,
    legislatureWrapped: true,
    committeePages: true,
    myOffice: true,
    omnibusProposals: true,
    amendments: true,
    testimonyEmails: false,
    proposalUpdates: false
  },
  production: {
    testimonyDiffing: false,
    notifications: true,
    billTracker: false,
    followOrg: true,
    lobbyingTable: true,
    hearingsAndTranscriptions: true,
    phoneVerificationUI: false,
    ballotQuestions: false,
    legislators: false,
    conferences: true,
    closedConferences: true,
    askMaple: true,
    legislatorBrief: false,
    billPageV2: false,
    billPageJumpLinks: false,
    oneBillTracker: false,
    billVotes: false,
    issuePages: false,
    issuesEverywhere: false,
    guidedSignUp: false,
    legislatorAddressLookup: false,
    districtProfile: false,
    billCosigns: false,
    followOnTestify: false,
    signInResume: false,
    plainHearingMenuLabel: false,
    issueNeeds: false,
    livePagePolish: false,
    issueFilter: false,
    formLetterGroups: false,
    legislatureWrapped: false,
    committeePages: false,
    myOffice: false,
    omnibusProposals: false,
    amendments: false,
    testimonyEmails: false,
    proposalUpdates: false
  },
  test: {
    testimonyDiffing: false,
    notifications: true,
    billTracker: false,
    followOrg: true,
    lobbyingTable: true,
    hearingsAndTranscriptions: true,
    phoneVerificationUI: true,
    ballotQuestions: false,
    legislators: false,
    conferences: true,
    closedConferences: true,
    askMaple: true,
    legislatorBrief: false,
    billPageV2: false,
    billPageJumpLinks: false,
    oneBillTracker: false,
    billVotes: false,
    issuePages: true,
    issuesEverywhere: false,
    guidedSignUp: false,
    legislatorAddressLookup: false,
    districtProfile: false,
    billCosigns: false,
    followOnTestify: false,
    signInResume: false,
    plainHearingMenuLabel: false,
    issueNeeds: false,
    livePagePolish: false,
    issueFilter: false,
    formLetterGroups: false,
    legislatureWrapped: true,
    committeePages: false,
    myOffice: false,
    omnibusProposals: false,
    amendments: false,
    testimonyEmails: false,
    proposalUpdates: false
  }
}

const envName = Env.parse(
  process.env.NEXT_PUBLIC_ENV_NAME ?? process.env.NODE_ENV
)
const values = FeatureFlags.parse(defaults[envName])

// Add a function call of indirection to allow reloading values in the future
export const flags = () => values

/** Whether this is the development site or somebody's own copy of it. */
export const inDevelopment = () => envName === "development"

export function useFlags() {
  const router = useRouter()
  const { query } = router

  return FeatureFlags.keyof().options.reduce((acc, flagName) => {
    if (flagName in query) {
      acc[flagName] = query[flagName] === "enabled"
    }
    return acc
  }, FeatureFlags.parse(defaults[envName]))
}
