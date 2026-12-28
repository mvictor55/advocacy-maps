import { BillHistory } from "components/db"
import {
  approvedByVoters,
  BallotRecord,
  Petition,
  petitionCommitteeIn,
  readPetition
} from "functions/src/shared"
import { isRollCall, parseRollCallLine, RollCall } from "./rollCalls"
import { oneLineActionText } from "./v2/actionText"
import { todayInMassachusetts } from "./v2/dates"
import { isChamberCommittee } from "./v2/documentKind"
import {
  hearingDatesFromHistory,
  hearingsFromHistory
} from "./v2/hearingHistory"

/**
 * "Where it stands": the milestones a bill's text has reached and what is
 * true about it now, read from the Legislature's history lines with the
 * patterns in docs/bill-tracker-status-model.md §4. It is a reading of the
 * record, not a prediction: every milestone and status carries the line it
 * came from, for the tooltip.
 */

export type Branch = "House" | "Senate"

export const MILESTONES = [
  "filed",
  "inCommittee",
  "heard",
  "reportedOut",
  "passedFirst",
  "passedSecond",
  "toGovernor",
  "law"
] as const

/**
 * An initiative petition's own path. It is filed, a special committee hears
 * it, and it goes to the voters: it takes no step in either chamber or with
 * the Governor. One a chamber did vote on has that vote as well.
 */
export const PETITION_MILESTONES = [
  "filed",
  "heard",
  "passedFirst",
  "passedSecond",
  "toVoters",
  "voted"
] as const

export type MilestoneKey =
  | (typeof MILESTONES)[number]
  | (typeof PETITION_MILESTONES)[number]

export type Milestone = {
  key: MilestoneKey
  reached: boolean
  /** The history line's date, as recorded. */
  date?: string | null
  /** The line the milestone was read from, as recorded. */
  action?: string
  branch?: string
  /** For `inCommittee`: the committee's name. For a petition's `heard`: the
   * special committee's, in full. */
  committee?: string
  /** For the two floor milestones: which branch. */
  passedBranch?: Branch
  /** Index of the line in the bill's history. */
  historyIndex?: number
  /** The roll call the Legislature cites on this line, if any. */
  rollCall?: RollCall
}

export type StatusKey =
  | "law"
  | "supersededBy"
  | "deadAtDissolution"
  | "sentToStudy"
  | "placedOnFile"
  | "adverseReport"
  | "vetoed"
  | "returnedWithAmendment"
  | "inConference"
  // An initiative petition's own.
  | "sentToVoters"
  | "rejectedByVoters"
  | "notOnBallot"
  | "noResult"

export type Status = {
  key: StatusKey
  /** The line the status was read from, as recorded. None for what the
   * record of a petition's ballot question says, or for what neither does. */
  action?: string
  date?: string | null
  /** `supersededBy`: the number the text continues under; `sentToStudy`:
   * the study order's number. */
  billId?: string
  /** `law`: "Chapter 20 of the Acts of 2026". */
  chapter?: string
  /** `law`: signed in part (budget item vetoes). */
  inPart?: boolean
  /** `law`: approved by the voters, not signed by the Governor. */
  byVoters?: boolean
}

export type WhereItStands = {
  /** The branch the bill started in. */
  origin: Branch
  milestones: Milestone[]
  /** The furthest milestone reached. */
  furthest: MilestoneKey
  status?: Status
  /** For an initiative petition: where it stands with the voters. */
  petition?: Petition
  /** The committee of one branch (House Ways and Means, say) the bill was
   * first sent to after a joint committee had it: its second committee. */
  secondCommittee?: {
    committee: string
    date: string | null
    action: string
    historyIndex: number
  }
}

/** When the record is read, and what the page knows beside the history. */
export type ReadAt = {
  /** "2026-03-18": a hearing counts as held once its day has come. */
  today?: string
  /** The day of the bill's hearing from its hearing document, as
   * "YYYY-MM-DD", where the page has one. The history's notices are read
   * as well. */
  hearingDate?: string
  /** For an initiative petition: the record of its ballot question. */
  ballot?: BallotRecord | null
}

const ADOPTED = /^adopted|read and adopted|order adopted|^report accepted/i

/** An Order's two steps: filed, then adopted (docs/bill-tracker-status-model.md §4.2). */
export function whereAnOrderStands(history: BillHistory): {
  adopted?: { date: string | null; action: string }
} {
  for (const h of history) {
    const text = clean(h.Action)
    if (ADOPTED.test(text)) return { adopted: { date: h.Date, action: text } }
  }
  return {}
}

const clean = (action: string) => oneLineActionText(action)

const REFERRAL =
  /(?:referred|discharged) to the (?:special joint )?committee on\s+(.+?)(?:,|$)/i
/** The committees of one branch whose names have a comma, where REFERRAL
 * stops. */
const NAMED_WITH_COMMA =
  /(?:house|senate) steering, policy and scheduling|rules of the two branches, acting concurrently/i
const REPORTED_OUT =
  /reported favorably|committee recommended ought to pass|^reported from the committee on|^new draft of|committee reported that the matter be placed/i
const ENGROSSED = /passed to be engrossed|and engrossed\b/i
const ENACTED = /^(?:re-)?enacted|^again enacted|^resolve passed/i
const LAID_BEFORE = /laid before the governor/i
const SIGNED =
  /signed(?: \(in part\))? by the (?:lieutenant )?governor|^chapter\s*\d+\s*of the (?:acts|resolves)/i
const CHAPTER = /chapter\s*(\d+)\s*of the (acts|resolves) of (\d{4})/i
const STUDY = /accompanied a study order(?:.*?see ([HS]\d+))?/i
const NEW_DRAFT_POINTER =
  /accompanied a new draft,?\s*see ([HS]\d+)|new draft substituted[^,]*,?\s*see ([HS]\d+)|amended by substitution of (?:a )?bill[^,]*,?\s*(?:see )?([HS]\d+)|published as amended,?\s*see ([HS]\d+)/i
const ADVERSE = /ought not to pass/i
const PLACED_ON_FILE = /^placed on file/i
const NFA = /^no further action taken/i
const CONFERENCE_APPOINTED =
  /committee of conference appointed|committee on conference .* appointed/i
const CONFERENCE_DONE = /conference report accepted|receded from its amendment/i
const VETO = /governor returned to the (?:house|senate) with vetoe?s?\b/i
const RETURNED_AMENDMENT =
  /governor returned to the (?:house|senate) with (?:recommendation of |an? )?amendment/i
const RETURN_RESOLVED =
  /governor'?s? amendment (?:adopted|rejected)|^re-enacted/i

export function whereItStands(
  history: BillHistory,
  billId: string,
  { today = todayInMassachusetts(), hearingDate, ballot }: ReadAt = {}
): WhereItStands {
  const lines = history.map((h, i) => ({
    text: clean(h.Action),
    date: h.Date,
    branch: h.Branch,
    index: i
  }))

  // The branch the bill started in: where it was first referred to a joint
  // committee; for a committee-created document, where its first action
  // was recorded; otherwise the branch its number says.
  const isBranch = (b: string | undefined): b is Branch =>
    b === "House" || b === "Senate"
  const firstJointReferral = lines.find(l => {
    const m = REFERRAL.exec(l.text)
    return m && !isChamberCommittee(m[1])
  })
  const firstLine = lines.find(l => isBranch(l.branch))
  const origin: Branch = isBranch(firstJointReferral?.branch)
    ? firstJointReferral.branch
    : isBranch(firstLine?.branch)
    ? firstLine.branch
    : billId.startsWith("S")
    ? "Senate"
    : "House"

  const reached = new Map<MilestoneKey, Milestone>()
  const set = (key: MilestoneKey, l: (typeof lines)[number], extra = {}) => {
    if (reached.has(key)) return
    const cited = parseRollCallLine(l.text, l.index, l.date, l.branch)
    reached.set(key, {
      key,
      reached: true,
      date: l.date,
      action: l.text,
      branch: l.branch,
      historyIndex: l.index,
      rollCall: cited && isRollCall(cited) && !cited.quorum ? cited : undefined,
      ...extra
    })
  }
  reached.set("filed", { key: "filed", reached: true })

  // Heard once the day of a hearing has come: the latest such day among the
  // notices still standing in the history and the hearing document's.
  const held = [...hearingDatesFromHistory(history), hearingDate]
    .filter((day): day is string => !!day && day <= today)
    .sort()
    .pop()
  if (held) {
    const notice = hearingsFromHistory(history)
      .reverse()
      .find(n => n.date === held)
    reached.set("heard", {
      key: "heard",
      reached: true,
      date: held,
      action: notice?.action,
      historyIndex: notice?.historyIndex
    })
  }

  let secondCommittee: WhereItStands["secondCommittee"]
  const enactedBy = new Set<string>()
  let status: Status | undefined
  const setStatus = (s: Status) => {
    status = s
  }
  let conference: Status | undefined
  let returned: Status | undefined

  for (const l of lines) {
    const t = l.text
    const referral = REFERRAL.exec(t)
    if (referral && !isChamberCommittee(referral[1])) {
      set("inCommittee", l, { committee: referral[1].trim() })
      secondCommittee = undefined
    }
    if (REPORTED_OUT.test(t) && !ADVERSE.test(t)) set("reportedOut", l)
    // A second committee follows a first: a bill sent straight to a
    // committee of one branch, or held in Rules on its way in, has none.
    // It is the first one the bill was sent to; the page's header names
    // the committee that has the bill now.
    if (
      referral &&
      !secondCommittee &&
      isChamberCommittee(referral[1]) &&
      (reached.has("inCommittee") || reached.has("reportedOut"))
    )
      secondCommittee = {
        committee: (NAMED_WITH_COMMA.exec(t)?.[0] ?? referral[1]).trim(),
        date: l.date,
        action: t,
        historyIndex: l.index
      }
    if (ENGROSSED.test(t) && (l.branch === "House" || l.branch === "Senate")) {
      const key: MilestoneKey =
        l.branch === origin ? "passedFirst" : "passedSecond"
      set(key, l, { passedBranch: l.branch })
    }
    if (ENACTED.test(t)) enactedBy.add(l.branch)
    if (LAID_BEFORE.test(t) || enactedBy.size === 2) set("toGovernor", l)
    if (SIGNED.test(t)) {
      set("law", l)
      setStatus({
        key: "law",
        action: t,
        date: l.date,
        chapter: chapterIn(t),
        inPart: /\(in part\)/i.test(t)
      })
    }

    const pointer = NEW_DRAFT_POINTER.exec(t)
    if (pointer && status?.key !== "law")
      setStatus({
        key: "supersededBy",
        action: t,
        date: l.date,
        billId: (
          pointer[1] ??
          pointer[2] ??
          pointer[3] ??
          pointer[4]
        ).toUpperCase()
      })
    if (NFA.test(t) && status?.key !== "law")
      setStatus({ key: "deadAtDissolution", action: t, date: l.date })
    if (PLACED_ON_FILE.test(t) && !status)
      setStatus({ key: "placedOnFile", action: t, date: l.date })
    if (ADVERSE.test(t) && !status)
      setStatus({ key: "adverseReport", action: t, date: l.date })
    if (CONFERENCE_APPOINTED.test(t))
      conference = { key: "inConference", action: t, date: l.date }
    if (CONFERENCE_DONE.test(t)) conference = undefined
    if (VETO.test(t) && status?.key !== "law")
      setStatus({ key: "vetoed", action: t, date: l.date })
    if (RETURNED_AMENDMENT.test(t) && !VETO.test(t))
      returned = { key: "returnedWithAmendment", action: t, date: l.date }
    if (RETURN_RESOLVED.test(t)) returned = undefined
  }

  // "Sent to study" only when the study order is the last recorded action:
  // a later action means the bill came back.
  const last = lines[lines.length - 1]
  const study = last && STUDY.exec(last.text)
  if (study && status?.key !== "law" && status?.key !== "supersededBy")
    status = {
      key: "sentToStudy",
      action: last.text,
      date: last.date,
      billId: study[1]?.toUpperCase()
    }
  // An adverse report that was followed by more progress is not the status.
  if (
    status?.key === "adverseReport" &&
    (reached.has("passedFirst") || reached.has("reportedOut"))
  ) {
    const adverseIndex = lines.findIndex(l => ADVERSE.test(l.text))
    const later = [...reached.values()].some(
      m => (m.historyIndex ?? -1) > adverseIndex
    )
    if (later) status = undefined
  }
  if (!status && returned) status = returned
  if (!status && conference) status = conference

  const petition = readPetition(
    lines.map(l => l.text),
    ballot,
    today
  )
  if (petition) return whereAPetitionStands(petition, lines, reached, origin)

  const milestones: Milestone[] = MILESTONES.map(
    key => reached.get(key) ?? { key, reached: false }
  )
  const furthest =
    [...MILESTONES].reverse().find(k => reached.has(k)) ?? "filed"
  return { origin, milestones, furthest, status, secondCommittee }
}

/** "Chapter 20 of the Acts of 2026", as a line of the record has it. */
function chapterIn(text: string): string | undefined {
  const chapter = CHAPTER.exec(text)
  return chapter
    ? `Chapter ${chapter[1]} of the ${
        chapter[2][0].toUpperCase() + chapter[2].slice(1).toLowerCase()
      } of ${chapter[3]}`
    : undefined
}

const PETITION_STATUS: Record<
  Exclude<Petition["standing"], "before">,
  StatusKey
> = {
  toVoters: "sentToVoters",
  approved: "law",
  rejected: "rejectedByVoters",
  notOnBallot: "notOnBallot",
  noResult: "noResult"
}

/**
 * An initiative petition, on its own path. "Placed on file" and the special
 * committee's report end the Legislature's part, not the petition, so neither
 * is where it stands.
 */
function whereAPetitionStands(
  petition: Petition,
  lines: { text: string; date: string | null }[],
  reached: Map<MilestoneKey, Milestone>,
  origin: Branch
): WhereItStands {
  const { standing } = petition
  const approval = lines.find(l => approvedByVoters(l.text))
  const committee = lines
    .map(l => petitionCommitteeIn(l.text))
    .find((name): name is string => !!name)
  const voted = standing === "approved" || standing === "rejected"
  const milestones = PETITION_MILESTONES.flatMap((key): Milestone[] => {
    const known = reached.get(key)
    if (key === "heard")
      return [{ ...(known ?? { key, reached: false }), committee }]
    if (key === "toVoters" || key === "voted") {
      // One that did not go on the ballot has neither step to take.
      if (standing === "notOnBallot") return []
      return [
        key === "toVoters"
          ? { key, reached: voted || standing === "toVoters" }
          : voted
          ? { key, reached: true, date: approval?.date, action: approval?.text }
          : { key, reached: false }
      ]
    }
    return known ? [known] : []
  })
  return {
    origin,
    milestones,
    furthest: milestones.filter(m => m.reached).pop()?.key ?? "filed",
    petition,
    status:
      standing === "before"
        ? undefined
        : {
            key: PETITION_STATUS[standing],
            ...(standing === "approved" && {
              byVoters: true,
              action: approval?.text,
              date: approval?.date,
              chapter: approval && chapterIn(approval.text)
            })
          }
  }
}

/** Which branch each floor milestone names, given the origin. */
export function floorBranch(
  key: "passedFirst" | "passedSecond",
  origin: Branch
): Branch {
  const other: Branch = origin === "House" ? "Senate" : "House"
  return key === "passedFirst" ? origin : other
}
