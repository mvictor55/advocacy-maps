import {
  BILL_GROUPS,
  BILL_PAGE_STATES,
  BILL_PAGE_STEPS,
  BILL_STATUS_KEYS,
  BILL_TRACKER_STAGES,
  ISSUE_OUTCOMES,
  ISSUE_STAGES,
  JOURNEY_STEPS,
  LEGISLATOR_STEPS,
  NAMED_STATUS_WORDS,
  PROGRESS_STEPS,
  STATUS_WORDS,
  WAITING_STEPS
} from "functions/src/shared/billStatus"
import type { PetitionStanding } from "functions/src/shared/initiativePetition"
import i18next from "i18next"
import { Stage as TrackerStage } from "../db/useBillStatus"
import { JOURNEY_KINDS } from "../issues/journey"
import { OUTCOMES, outcomeWords } from "../issues/outcome"
import { STAGES } from "../issues/stage"
import { statusWords } from "../issues/standing"
import { STEPS } from "../LegislatorProfile/data/billStage"
import {
  adoptedWords,
  approvedOn,
  atCommittee,
  conferenceSince,
  continuesAs,
  groupWords,
  inPartWords,
  lawByVotersWords,
  passedBy,
  petitionUnknownWords,
  questionWords,
  recordedAs,
  secondCommittee,
  sentBackAmended,
  stageWords,
  STATUS_NAMESPACE,
  voteWords,
  waitingWords,
  wentToConferenceWords
} from "./statusWords"
import { MILESTONES, StatusKey } from "./whereItStands"

// The wording as the site reads it: the real file, through the real
// translator, so a key that is missing or misspelled shows as itself.
const wording = require("public/locales/en/billStatus.json")
const issues = require("public/locales/en/issues.json")

const i18n = i18next.createInstance()
const t = (key: string, options?: Record<string, unknown>) =>
  i18n.t(key, options) as string

beforeAll(() =>
  i18n.init({
    lng: "en",
    resources: { en: { [STATUS_NAMESPACE]: wording, issues } },
    interpolation: { escapeValue: false }
  })
)

/** Whether a key came back as words, not as itself. */
const said = (key: string) => {
  const words = t(key)
  expect(words).not.toContain(STATUS_NAMESPACE)
  expect(words).not.toContain("$t(")
  expect(words.trim()).not.toBe("")
  return words
}

describe("the one set of words for where a bill stands", () => {
  it("has words for every step and state", () => {
    for (const key of BILL_STATUS_KEYS) said(stageWords(key))
  })

  it("has words for every group, waiting step and special case", () => {
    for (const group of BILL_GROUPS) {
      said(groupWords(group))
      said(groupWords(group, true))
    }
    for (const step of WAITING_STEPS) {
      said(waitingWords(step))
      said(waitingWords(step, true))
    }
    for (const key of [
      adoptedWords,
      inPartWords,
      sentBackAmended,
      wentToConferenceWords
    ])
      said(key)
  })

  it("tells how a vote on an initiative petition came out", () => {
    const petition = (standing: PetitionStanding, question: number | null) => ({
      standing,
      question,
      year: 2026
    })
    expect(t(voteWords(petition("approved", 4)))).toBe("Approved by voters")
    expect(t(voteWords(petition("rejected", 7)))).toBe("Rejected by voters")
    expect(t(voteWords(petition("toVoters", 7)))).toBe(
      "Approved or rejected by voters"
    )
    expect(t(lawByVotersWords)).toBe("Became law, approved by voters")
    expect(approvedOn(t, "Nov 3, 2026")).toBe(
      "Approved by voters on Nov 3, 2026"
    )
    expect(approvedOn(t, "")).toBe("Approved by voters")
    expect(questionWords(t, petition("approved", 4))).toBe(
      "Question 4, November 2026"
    )
    expect(questionWords(t, petition("toVoters", null))).toBe(
      "On the November 2026 ballot"
    )
    expect(questionWords(t, { question: null, year: null })).toBeNull()
    said(petitionUnknownWords)
  })

  it("fills in the chamber, committee, bill and date", () => {
    expect(passedBy(t, "House")).toBe("Passed the House")
    expect(passedBy(t, "Senate")).toBe("Passed the Senate")
    expect(atCommittee(t, "inCommittee", "Housing")).toBe(
      "In committee (Housing)"
    )
    expect(atCommittee(t, "heard", "Housing")).toBe(
      "Heard in committee (Housing)"
    )
    expect(continuesAs(t, "H.4746")).toBe("Continues as H.4746")
    expect(secondCommittee(t, "House Ways and Means")).toBe(
      "Second committee: House Ways and Means"
    )
    expect(conferenceSince(t, "Jul 29, 2026")).toBe(
      "In a conference committee since Jul 29, 2026"
    )
    expect(recordedAs(t, "Amendment")).toBe("Recorded as “Amendment”")
    expect(t(sentBackAmended)).toBe(
      "Sent back by the Governor with an amendment"
    )
  })

  it("is what the emails say too", () => {
    for (const key of BILL_STATUS_KEYS)
      expect(STATUS_WORDS[key]).toBe(t(stageWords(key)))
    expect(NAMED_STATUS_WORDS.passedBy.replace("{{chamber}}", "Senate")).toBe(
      passedBy(t, "Senate")
    )
    expect(NAMED_STATUS_WORDS.continuesAs.replace("{{bill}}", "S.5")).toBe(
      continuesAs(t, "S.5")
    )
  })
})

describe("each page's own states, in the one set of words", () => {
  it("the bill page's steps (was Filed, In committee, Reported out of committee ...)", () => {
    expect(MILESTONES.map(m => t(stageWords(BILL_PAGE_STEPS[m])))).toEqual([
      "Filed",
      "In committee",
      "Heard in committee",
      "Advanced by a committee",
      // On the page, the chamber is named: "Passed the House".
      "Passed one chamber",
      "Passed both chambers",
      "Sent to the Governor",
      "Became law"
    ])
  })

  it("how the bill page says a bill ended or is held", () => {
    // Every state the page reads, with the words it had before.
    const now: Record<StatusKey, string> = {
      law: "Became law", // Signed into law
      supersededBy: "Continues in another bill", // Continues as H.4746
      sentToStudy: "Sent to study", // Sent to study (presumed dead)
      deadAtDissolution: "Died when the session ended", // Died when the 194th General Court ended
      placedOnFile: "Placed on file",
      adverseReport: "A committee recommended against it", // Reported "ought not to pass"
      vetoed: "Vetoed by the Governor",
      returnedWithAmendment: "Sent back by the Governor", // Returned by the Governor with an amendment
      inConference: "In a conference committee", // In conference committee since ...
      // An initiative petition's own.
      sentToVoters: "Sent to the voters",
      rejectedByVoters: "Rejected by voters",
      notOnBallot: "Did not go on the ballot",
      noResult: "Initiative petition: MAPLE doesn't have the result"
    }
    for (const [state, words] of Object.entries(now))
      expect(t(stageWords(BILL_PAGE_STATES[state as StatusKey]))).toBe(words)
    expect(Object.keys(BILL_PAGE_STATES).sort()).toEqual(
      Object.keys(now).sort()
    )
  })

  it("the Bill Tracker's stages (was Bill Introduced, First Committee ...)", () => {
    expect(
      Object.values(TrackerStage).map(s =>
        t(stageWords(BILL_TRACKER_STAGES[s]))
      )
    ).toEqual([
      "Filed", // Bill Introduced
      "In committee", // First Committee
      "Second committee", // Second Committee
      "Advanced by a committee", // First Chamber
      "Passed one chamber", // Second Chamber
      "Became law" // Signed By Governor
    ])
  })

  it("the issue pages' track (was Heard, Out of committee, Passed one chamber, Passed both, Law)", () => {
    expect(STAGES.map(s => t(stageWords(ISSUE_STAGES[s])))).toEqual([
      "In committee",
      "Heard in committee",
      "Advanced by a committee",
      "Passed one chamber",
      "Passed both chambers",
      "In a conference committee",
      "Sent to the Governor",
      "Became law"
    ])
  })

  it("where a proposal stands on the issue pages", () => {
    const now = (over: boolean) =>
      STAGES.map(s => t(statusWords(s, null, over)))
    expect(now(false)).toEqual([
      "In committee, no hearing yet", // No hearing yet
      "Heard in committee, no decision yet", // Heard, no decision yet
      "Advanced by a committee",
      "Passed one chamber",
      "Passed both chambers",
      // True still where MAPLE's record is behind the committee's report.
      "Went to a conference committee",
      "Sent to the Governor",
      "Became law"
    ])
    expect(now(true).slice(0, 2)).toEqual([
      "In committee, no hearing held", // No hearing held
      "Heard in committee, never decided" // Heard, never decided
    ])
    expect(now(true).slice(2)).toEqual(now(false).slice(2))
    expect(t(statusWords("reported", "study", false))).toBe("Sent to study")
    expect(t(statusWords("hearing", "adverse", false))).toBe(
      "A committee recommended against it" // Committee recommended against
    )
  })

  it("the groups a list of proposals is narrowed by", () => {
    expect(BILL_GROUPS.map(g => t(groupWords(g)))).toEqual([
      "Became law",
      "Passed a chamber",
      "Advanced by a committee", // Advanced by committee
      "No decision yet",
      "Petition, result not known",
      "Set aside"
    ])
    expect(t(groupWords("waiting", true))).toBe("Never decided")
  })

  it("a bill's outcome on an issue's page", () => {
    expect(OUTCOMES.map(o => t(outcomeWords(o)))).toEqual([
      "Advanced by a committee",
      "Continues in another bill", // Continued in another bill
      "No decision yet", // No committee decision recorded
      "Sent to study",
      "A committee recommended against it" // Committee recommended against
    ])
    expect(t(outcomeWords("pending", true))).toBe("Never decided")
    for (const outcome of OUTCOMES)
      if (outcome !== "pending")
        expect(BILL_STATUS_KEYS).toContain(ISSUE_OUTCOMES[outcome])
  })

  it("counts an issue's bills in the same words", () => {
    const counted = (outcome: string, count: number) =>
      t(`issues:outcome.${outcome}.count`, { count })
    expect(counted("advanced", 3)).toBe("3 advanced by a committee")
    expect(counted("study", 3)).toBe("3 sent to study")
    expect(counted("continued", 1)).toBe("1 continues in another bill")
    expect(counted("continued", 3)).toBe("3 continue in another bill")
    expect(counted("pending", 3)).toBe("3 with no decision yet")
  })

  it("the steps of a proposal's record", () => {
    const shared = JOURNEY_KINDS.filter(
      (kind): kind is keyof typeof JOURNEY_STEPS => kind in JOURNEY_STEPS
    )
    expect(
      Object.fromEntries(
        shared.map(kind => [kind, t(stageWords(JOURNEY_STEPS[kind]))])
      )
    ).toEqual({
      hearing: "Heard in committee", // Heard by the committee
      reported: "Advanced by a committee",
      passed: "Passed one chamber", // Passed by a chamber; with one, "Passed the House"
      sentBack: "Sent back by the Governor",
      law: "Became law",
      study: "Sent to study",
      adverse: "A committee recommended against it",
      onFile: "Placed on file"
    })
    // The rest are events on the way, which keep the page's own words.
    const own = JOURNEY_KINDS.filter(kind => !(kind in JOURNEY_STEPS))
    expect(own).toEqual([
      "moved",
      "enacted",
      "conference",
      "conferenceReport",
      "notEnacted"
    ])
    for (const kind of own)
      expect(t(`issues:thread.kind.${kind}_plain`)).not.toContain("thread.kind")
  })

  it("how far a session's bills got", () => {
    expect(
      Object.values(PROGRESS_STEPS).map(key => t(stageWords(key)))
    ).toEqual([
      "Heard in committee", // Heard by a committee
      "Advanced by a committee",
      "Passed one chamber",
      "Passed both chambers",
      "Became law",
      "Sent to study"
    ])
  })

  it("a legislator's recent bills (was Referred to committee, Reported by committee ...)", () => {
    expect(STEPS.map(s => t(stageWords(LEGISLATOR_STEPS[s])))).toEqual([
      "In committee", // Referred to committee
      "Heard in committee",
      "Advanced by a committee", // Reported by committee
      // On the page, the chamber is named: "Passed the House".
      "Passed one chamber",
      "Passed both chambers", // Passed the Senate
      "Became law" // Signed into law
    ])
  })
})
