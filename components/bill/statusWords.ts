import type {
  BillGroup,
  BillStatusKey,
  Chamber,
  Petition,
  WaitingStep
} from "functions/src/shared"

/**
 * The one set of words for where a bill stands, as the pages say them. The
 * keys and what each page's own reading maps to are in
 * functions/src/shared/billStatus.ts; the words are in
 * public/locales/en/billStatus.json, which a page that shows them loads
 * beside its own.
 *
 * Each function here gives a translation key with its namespace, so any
 * page's `t` reads it: `t(stageWords("advanced"))`.
 */
export const STATUS_NAMESPACE = "billStatus"

type Translate = (key: string, options?: Record<string, unknown>) => string

const key = (path: string) => `${STATUS_NAMESPACE}:${path}`

/** A step or a state: "Advanced by a committee". */
export const stageWords = (stage: BillStatusKey) => key(`stage.${stage}`)

/** A group of a proposal list. Once a session is over, what was still
 * waiting was never decided. */
export const groupWords = (group: BillGroup, over = false) =>
  key(over && group === "waiting" ? `group_over.${group}` : `group.${group}`)

/** A step a bill is still waiting at, and what it is waiting for: "In
 * committee, no hearing yet"; once its session is over, "In committee, no
 * hearing held". */
export const waitingWords = (step: WaitingStep, over = false) =>
  key(`${over ? "over" : "waiting"}.${step}`)

/** A conference committee, where a page knows a bill went to one and not
 * whether it is still sitting: "Went to a conference committee". */
export const wentToConferenceWords = key("named.wentToConference")

/** An order, which one branch adopts. */
export const adoptedWords = key("order.adopted")

/** "Passed the House". */
export const passedBy = (t: Translate, chamber: Chamber) =>
  t(key("named.passedBy"), { chamber: t(key(`chamber.${chamber}`)) })

/** A step and the committee it is at: "In committee (Housing)". */
export const atCommittee = (
  t: Translate,
  stage: BillStatusKey,
  committee: string
) => t(key("named.committee"), { stage: t(stageWords(stage)), committee })

/** "Continues as H.4746". */
export const continuesAs = (t: Translate, bill: string) =>
  t(key("named.continuesAs"), { bill })

/** "Still alive as S.1999": beside a bill that was set aside, where its
 * proposal goes on. Once the session is over, "Went further as S.1999". */
export const aliveAsWords = (t: Translate, bill: string, over = false) =>
  t(key(over ? "named.wentOnAs" : "named.aliveAs"), { bill })

/** "Second committee: House Ways and Means". */
export const secondCommittee = (t: Translate, committee: string) =>
  t(key("named.secondCommittee"), { committee })

/** "In a conference committee since Jul 29, 2026". */
export const conferenceSince = (t: Translate, date: string) =>
  t(key("named.conferenceSince"), { date })

/** "Sent back by the Governor with an amendment". */
export const sentBackAmended = key("named.sentBackAmended")

/** A document that is not a bill, a resolve or an order, and takes none of
 * the steps: "Recorded as “Amendment”", in the Legislature's name for it. */
export const recordedAs = (t: Translate, type: string) =>
  t(key("named.recordedAs"), { type })

/** Signed in part: "Became law (in part)". */
export const inPartWords = key("named.inPart")

/** The last step of an initiative petition's path: "Approved by voters",
 * "Rejected by voters", or, until that is known, the two together. */
export const voteWords = ({ standing }: Petition) =>
  standing === "approved"
    ? key("petition.approved")
    : standing === "rejected"
    ? stageWords("rejected")
    : key("petition.undecided")

/** "Approved by voters on Nov 3, 2026"; without the day where the
 * Legislature's record has not given it. */
export const approvedOn = (t: Translate, date: string) =>
  date ? t(key("petition.approvedOn"), { date }) : t(key("petition.approved"))

/** What an initiative petition is, and that MAPLE can't say how it came
 * out. */
export const petitionUnknownWords = key("petition.unknown")

/** "Became law, approved by voters": the two in one line. */
export const lawByVotersWords = key("petition.lawByVoters")

/** "Question 4, November 2026"; "On the November 2026 ballot" where the
 * question's number is not on record; nothing where the year is not. */
export const questionWords = (
  t: Translate,
  { question, year }: Pick<Petition, "question" | "year">
) =>
  year === null
    ? null
    : question === null
    ? t(key("petition.ballot"), { year })
    : t(key("petition.question"), { number: question, year })
