import { approvedByVoters } from "./initiativePetition"

/**
 * The one set of words for where a bill stands.
 *
 * The bill page, the issue and proposal pages, a legislator's bills, the Bill
 * Tracker and the digest emails each read a bill's record in their own way,
 * and each used to name what they found in their own words: "Reported out of
 * committee" on one page was "Advanced by a committee" on another and "First
 * Chamber" beside it. Each still reads the record its own way. What it finds
 * it now names with a key from this file, so the same step is said in the
 * same words wherever it is shown.
 *
 * The website's wording for each key is in public/locales/en/billStatus.json.
 * Cloud Functions are deployed without that file, so the emails use the copy
 * at the foot of this one, and a test on each side holds the two equal.
 */

/** The steps on a bill's way to becoming law, in the order it takes them. */
export const BILL_STEPS = [
  "filed",
  "inCommittee",
  "heard",
  "advanced",
  "passedOne",
  "passedBoth",
  "toGovernor",
  "law"
] as const
export type BillStep = (typeof BILL_STEPS)[number]

/** What else the record can say of a bill: where it is held, or how it
 * stopped. These are not steps on the way, so they have no order. */
export const BILL_STATES = [
  "secondCommittee",
  "conference",
  "sentBack",
  "vetoed",
  "continued",
  "study",
  "adverse",
  "onFile",
  "sessionEnded",
  // An initiative petition's own (initiativePetition.ts).
  "toVoters",
  "rejected",
  "notOnBallot",
  "noResult"
] as const
export type BillState = (typeof BILL_STATES)[number]

export type BillStatusKey = BillStep | BillState
export const BILL_STATUS_KEYS: readonly BillStatusKey[] = [
  ...BILL_STEPS,
  ...BILL_STATES
]

/** The groups a list of proposals is narrowed by, the furthest along first
 * (components/issues/standing.ts says which proposal is in which). */
export const BILL_GROUPS = [
  "law",
  "passed",
  "advanced",
  "waiting",
  // An initiative petition whose result MAPLE does not have.
  "petition",
  "aside"
] as const
export type BillGroup = (typeof BILL_GROUPS)[number]

/** A step some bills are still waiting at, which a list says more about:
 * "In committee, no hearing yet". */
export const WAITING_STEPS = ["inCommittee", "heard"] as const
export type WaitingStep = (typeof WAITING_STEPS)[number]

export type Chamber = "House" | "Senate"

/*
 * Each page's own reading, and the key that names it. The words in the
 * comments are what the page said before there was one set.
 */

/** The steps of "Where it stands" on the bill page
 * (components/bill/whereItStands.ts). */
export const BILL_PAGE_STEPS = {
  filed: "filed", // Filed
  inCommittee: "inCommittee", // In committee
  heard: "heard", // a note under "In committee": Hearing Mar 16, 2026
  reportedOut: "advanced", // Reported out of committee
  passedFirst: "passedOne", // Passed the House, Passed the Senate
  passedSecond: "passedBoth", // Passed the Senate, Passed the House
  toGovernor: "toGovernor", // Sent to the Governor
  law: "law", // Signed into law
  // An initiative petition's own. The step is the vote; how it came out is
  // said by its status.
  toVoters: "toVoters"
} as const

/** What "Where it stands" says is true of the bill now. */
export const BILL_PAGE_STATES = {
  law: "law", // Signed into law
  supersededBy: "continued", // Continues as H.4746
  deadAtDissolution: "sessionEnded", // Died when the 194th General Court ended
  sentToStudy: "study", // Sent to study (presumed dead)
  placedOnFile: "onFile", // Placed on file
  adverseReport: "adverse", // Reported “ought not to pass”
  vetoed: "vetoed", // Vetoed by the Governor
  returnedWithAmendment: "sentBack", // Returned by the Governor with an amendment
  inConference: "conference", // In conference committee since Jul 29, 2026
  sentToVoters: "toVoters",
  rejectedByVoters: "rejected",
  notOnBallot: "notOnBallot",
  noResult: "noResult"
} as const

/**
 * The rungs of the team's Bill Tracker (functions/src/analysis/types.ts). It
 * names where a bill is, and the one set names what the bill has done, so a
 * bill in its "First Chamber" is one a committee advanced, and a bill in its
 * "Second Chamber" is one that passed the first.
 */
export const BILL_TRACKER_STAGES = {
  "Bill Introduced": "filed",
  "First Committee": "inCommittee",
  "Second Committee": "secondCommittee",
  "First Chamber": "advanced",
  "Second Chamber": "passedOne",
  "Signed By Governor": "law"
} as const

/** How far a proposal got on the issue pages (components/issues/stage.ts). */
export const ISSUE_STAGES = {
  filed: "inCommittee", // No hearing yet
  hearing: "heard", // Heard; Heard, no decision yet; Heard by a committee
  reported: "advanced", // Out of committee; Advanced by a committee
  passedOne: "passedOne", // Passed one chamber
  passedBoth: "passedBoth", // Passed both; Passed both chambers
  // Went to a conference committee: said so, as MAPLE's copy of the record
  // can be behind the committee's report.
  conference: "conference",
  toGovernor: "toGovernor", // Sent to the Governor
  law: "law" // Law; Became law
} as const

/** The counts of "How far this session's bills got"
 * (components/issues/progress.ts). */
export const PROGRESS_STEPS = {
  heard: "heard", // Heard by a committee
  reported: "advanced", // Advanced by a committee
  passedOne: "passedOne", // Passed one chamber
  passedBoth: "passedBoth", // Passed both chambers
  law: "law", // Became law
  study: "study" // Sent to study
} as const

/** What a bill's latest action says of it on the issue pages
 * (components/issues/outcome.ts). One with no committee decision yet is
 * named by its group, "waiting". */
export const ISSUE_OUTCOMES = {
  advanced: "advanced", // Advanced by a committee
  continued: "continued", // Continued in another bill
  study: "study", // Sent to study
  adverse: "adverse" // Committee recommended against
} as const

/** Where an initiative petition stands, on the issue pages
 * (components/issues/standing.ts). They name one still before the Legislature
 * by the step it reached, as they do any bill. */
export const PETITION_STATES = {
  before: "inCommittee",
  toVoters: "toVoters",
  approved: "law",
  rejected: "rejected",
  notOnBallot: "notOnBallot",
  noResult: "noResult"
} as const

/** The steps of a proposal's record that are steps of the one set
 * (components/issues/journey.ts). The rest are events on the way, such as a
 * final vote or a conference committee's report, and keep their own words. */
export const JOURNEY_STEPS = {
  hearing: "heard", // Heard by the committee
  reported: "advanced", // Advanced by a committee
  passed: "passedOne", // Passed by the House; Passed by a chamber
  sentBack: "sentBack", // Sent back by the Governor
  law: "law", // Became law
  study: "study", // Sent to study
  adverse: "adverse", // A committee recommended against it
  onFile: "onFile" // Placed on file
} as const

/** The tracker beside a legislator's bills
 * (components/LegislatorProfile/data/billStage.ts). */
export const LEGISLATOR_STEPS = {
  referred: "inCommittee", // Referred to committee
  heard: "heard", // Heard in committee
  reported: "advanced", // Reported by committee
  passedFirst: "passedOne", // Passed the House
  passedSecond: "passedBoth", // Passed the Senate
  law: "law" // Signed into law
} as const

/*
 * One line of a bill's history, for the emails, which have the latest line
 * and not the whole record.
 */

const LAW =
  /signed(?: \(in part\))? by the (?:lieutenant )?governor|^chapter\s*\d+\s*of the (?:acts|resolves)/i
const VETOED = /governor returned to the (?:house|senate) with vetoe?s?\b/i
const SENT_BACK = /governor returned to the (?:house|senate) with/i
const TO_GOVERNOR = /laid before the governor/i
const CONFERENCE =
  /committee of conference appointed|committee on conference .* appointed/i
const ENGROSSED = /passed to be engrossed|and engrossed\b/i
const STUDY = /accompanied a study order/i
const NEW_NUMBER =
  /accompanied a new draft,?\s*see ([HS]\d+)|new draft substituted[^,]*,?\s*see ([HS]\d+)|amended by substitution of (?:a )?bill[^,]*,?\s*(?:see )?([HS]\d+)|published as amended,?\s*see ([HS]\d+)|^reported (?:by )?([HS]\d+)$/i
const ADVERSE = /ought not to pass|reported adversely/i
const ON_FILE = /^placed on file/i
const SESSION_ENDED = /^no further action taken/i
const ADVANCED =
  /reported favorably|ought to pass|^reported from the committee on|^new draft of/i
const REFERRED =
  /^(?:read; and )?referred to the (?:special joint )?committee on\s+(.+?)(?:,|$)/i
/** Committees of one branch, and the joint housekeeping committees. */
const SECOND_COMMITTEE =
  /^(house|senate)\b|^rules of the two branches|^bills in the third reading|^joint rules$|^rules$/i

export type StepRead = {
  key: BillStatusKey
  /** For a chamber's vote: which chamber. */
  chamber?: Chamber
  /** For a bill that continues under another number: that number. */
  bill?: string
  /** For a bill placed on file: whether it is an initiative petition. */
  petition?: boolean
}

/**
 * The step one line of a bill's history records, read from its wording as
 * the pages read it. Only wordings whose meaning is settled are read: a line
 * of any other kind (a hearing notice, a reading, an amendment) is null, and
 * is shown in the Legislature's words alone.
 *
 * `petition` is whether the bill is an initiative petition. Placing one on
 * file ends the Legislature's part and not the petition, which can go on to
 * the voters (initiativePetition.ts).
 */
export function readStep(
  action: string,
  branch = "",
  petition = false
): StepRead | null {
  const text = action
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (LAW.test(text) || approvedByVoters(text)) return { key: "law" }
  if (VETOED.test(text)) return { key: "vetoed" }
  if (SENT_BACK.test(text)) return { key: "sentBack" }
  if (TO_GOVERNOR.test(text)) return { key: "toGovernor" }
  if (CONFERENCE.test(text)) return { key: "conference" }
  const chamber = branch.trim().toLowerCase()
  if (ENGROSSED.test(text) && (chamber === "house" || chamber === "senate"))
    return {
      key: "passedOne",
      chamber: chamber === "house" ? "House" : "Senate"
    }
  if (STUDY.test(text)) return { key: "study" }
  const moved = NEW_NUMBER.exec(text)
  if (moved)
    return {
      key: "continued",
      bill: (moved.slice(1).find(Boolean) as string).toUpperCase()
    }
  if (ADVERSE.test(text)) return { key: "adverse" }
  if (petition && SESSION_ENDED.test(text)) return null
  if (petition && ON_FILE.test(text)) return { key: "onFile", petition }
  if (ON_FILE.test(text)) return { key: "onFile" }
  if (SESSION_ENDED.test(text)) return { key: "sessionEnded" }
  if (ADVANCED.test(text)) return { key: "advanced" }
  const referred = REFERRED.exec(text)
  if (referred)
    return {
      key: SECOND_COMMITTEE.test(referred[1].trim())
        ? "secondCommittee"
        : "inCommittee"
    }
  return null
}

/*
 * The emails' copy of the wording. Keep it word for word what
 * public/locales/en/billStatus.json says: tests fail when they differ.
 */

/** billStatus.json, "stage". */
export const STATUS_WORDS: Record<BillStatusKey, string> = {
  filed: "Filed",
  inCommittee: "In committee",
  heard: "Heard in committee",
  advanced: "Advanced by a committee",
  passedOne: "Passed one chamber",
  passedBoth: "Passed both chambers",
  toGovernor: "Sent to the Governor",
  law: "Became law",
  secondCommittee: "Second committee",
  conference: "In a conference committee",
  sentBack: "Sent back by the Governor",
  vetoed: "Vetoed by the Governor",
  continued: "Continues in another bill",
  study: "Sent to study",
  adverse: "A committee recommended against it",
  onFile: "Placed on file",
  sessionEnded: "Died when the session ended",
  toVoters: "Sent to the voters",
  rejected: "Rejected by voters",
  notOnBallot: "Did not go on the ballot",
  noResult: "Initiative petition: MAPLE doesn't have the result"
}

/** billStatus.json, the same names under "named". */
export const NAMED_STATUS_WORDS = {
  passedBy: "Passed the {{chamber}}",
  continuesAs: "Continues as {{bill}}",
  aliveAs: "Still alive as {{bill}}",
  petitionOnFile: "Not enacted by the Legislature; can still go to the voters"
}

/** H4746 as the site writes it: H.4746. */
const dotted = (bill: string) => bill.replace(/^(\D+)(\d+)$/, "$1.$2")

/** "Still alive as S.1999", for an email that tells of a bill set aside. */
export const aliveAsWords = (bill: string) =>
  NAMED_STATUS_WORDS.aliveAs.replace("{{bill}}", dotted(bill))

/** A step in the one set of words, for an email. */
export function stepWords({ key, chamber, bill, petition }: StepRead): string {
  if (key === "onFile" && petition) return NAMED_STATUS_WORDS.petitionOnFile
  if (key === "passedOne" && chamber)
    return NAMED_STATUS_WORDS.passedBy.replace("{{chamber}}", chamber)
  if (key === "continued" && bill)
    return NAMED_STATUS_WORDS.continuesAs.replace("{{bill}}", dotted(bill))
  return STATUS_WORDS[key]
}
