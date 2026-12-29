import {
  BILL_GROUPS,
  BILL_PAGE_STATES,
  BILL_PAGE_STEPS,
  BILL_STATES,
  BILL_STATUS_KEYS,
  BILL_STEPS,
  BILL_TRACKER_STAGES,
  ISSUE_OUTCOMES,
  ISSUE_STAGES,
  JOURNEY_STEPS,
  LEGISLATOR_STEPS,
  NAMED_STATUS_WORDS,
  PETITION_STATES,
  PROGRESS_STEPS,
  readStep,
  STATUS_WORDS,
  stepWords,
  WAITING_STEPS
} from "./billStatus"

// The wording the website reads. Cloud Functions are deployed without it, so
// the emails keep a copy (STATUS_WORDS), held to it here.
const site = require("../../../public/locales/en/billStatus.json")

describe("the one set of words for where a bill stands", () => {
  it("has wording for every step and state, and for nothing else", () => {
    expect(Object.keys(site.stage).sort()).toEqual([...BILL_STATUS_KEYS].sort())
    for (const key of BILL_STATUS_KEYS)
      expect(site.stage[key].trim()).not.toBe("")
  })

  it("names every step and state once", () => {
    expect(new Set(BILL_STATUS_KEYS).size).toBe(
      BILL_STEPS.length + BILL_STATES.length
    )
    const words = BILL_STATUS_KEYS.map(key => site.stage[key])
    expect(new Set(words).size).toBe(words.length)
  })

  it("has wording for every group of the lists", () => {
    expect(Object.keys(site.group).sort()).toEqual([...BILL_GROUPS].sort())
    // A session that is over has left "yet" behind.
    expect(site.group_over.waiting).toBeTruthy()
  })

  it("has wording for a bill still waiting, and for one that waited", () => {
    for (const step of WAITING_STEPS) {
      expect(site.waiting[step]).toBeTruthy()
      expect(site.over[step]).toBeTruthy()
    }
    // Where a page cannot tell whether a conference committee still sits.
    expect(site.named.wentToConference).toBeTruthy()
  })

  it("only refers to wording that is there", () => {
    const refers = (value: unknown): string[] =>
      typeof value === "string"
        ? [...value.matchAll(/\$t\(billStatus:([\w.]+)\)/g)].map(m => m[1])
        : Object.values(value as object).flatMap(refers)
    const paths = refers(site)
    expect(paths.length).toBeGreaterThan(0)
    for (const path of paths) {
      const found = path
        .split(".")
        .reduce((at: any, part: string) => at?.[part], site)
      expect(typeof found).toBe("string")
    }
  })
})

describe("the emails' copy of the wording", () => {
  it("says what the site says", () => {
    expect(STATUS_WORDS).toEqual(site.stage)
    expect(site.named).toMatchObject(NAMED_STATUS_WORDS)
  })
})

describe("what each page's own states are called", () => {
  const maps = {
    BILL_PAGE_STEPS,
    BILL_PAGE_STATES,
    BILL_TRACKER_STAGES,
    ISSUE_STAGES,
    ISSUE_OUTCOMES,
    JOURNEY_STEPS,
    LEGISLATOR_STEPS,
    PETITION_STATES,
    PROGRESS_STEPS
  }

  it.each(Object.entries(maps))("%s leads only to the one set", (_, map) => {
    for (const key of Object.values(map))
      expect(BILL_STATUS_KEYS).toContain(key)
  })

  it("the bill page's steps", () => {
    expect(BILL_PAGE_STEPS).toEqual({
      filed: "filed",
      inCommittee: "inCommittee",
      heard: "heard",
      reportedOut: "advanced",
      passedFirst: "passedOne",
      passedSecond: "passedBoth",
      toGovernor: "toGovernor",
      law: "law",
      toVoters: "toVoters"
    })
  })

  it("how the bill page says a bill ended or is held", () => {
    expect(BILL_PAGE_STATES).toEqual({
      law: "law",
      supersededBy: "continued",
      deadAtDissolution: "sessionEnded",
      sentToStudy: "study",
      placedOnFile: "onFile",
      adverseReport: "adverse",
      vetoed: "vetoed",
      returnedWithAmendment: "sentBack",
      inConference: "conference",
      sentToVoters: "toVoters",
      rejectedByVoters: "rejected",
      notOnBallot: "notOnBallot",
      noResult: "noResult"
    })
  })

  it("where an initiative petition stands", () => {
    expect(PETITION_STATES).toEqual({
      before: "inCommittee",
      toVoters: "toVoters",
      approved: "law",
      rejected: "rejected",
      notOnBallot: "notOnBallot",
      noResult: "noResult"
    })
  })

  it("the Bill Tracker's stages", () => {
    expect(BILL_TRACKER_STAGES).toEqual({
      "Bill Introduced": "filed",
      "First Committee": "inCommittee",
      "Second Committee": "secondCommittee",
      "First Chamber": "advanced",
      "Second Chamber": "passedOne",
      "Signed By Governor": "law"
    })
  })

  it("the issue pages' stages, outcomes, journey steps and counts", () => {
    expect(ISSUE_STAGES).toEqual({
      filed: "inCommittee",
      hearing: "heard",
      reported: "advanced",
      passedOne: "passedOne",
      passedBoth: "passedBoth",
      conference: "conference",
      toGovernor: "toGovernor",
      law: "law"
    })
    expect(ISSUE_OUTCOMES).toEqual({
      advanced: "advanced",
      continued: "continued",
      study: "study",
      adverse: "adverse"
    })
    expect(JOURNEY_STEPS).toEqual({
      hearing: "heard",
      reported: "advanced",
      passed: "passedOne",
      sentBack: "sentBack",
      law: "law",
      study: "study",
      adverse: "adverse",
      onFile: "onFile"
    })
    expect(PROGRESS_STEPS).toEqual({
      heard: "heard",
      reported: "advanced",
      passedOne: "passedOne",
      passedBoth: "passedBoth",
      law: "law",
      study: "study"
    })
  })

  it("a legislator's recent bills", () => {
    expect(LEGISLATOR_STEPS).toEqual({
      referred: "inCommittee",
      heard: "heard",
      reported: "advanced",
      passedFirst: "passedOne",
      passedSecond: "passedBoth",
      law: "law"
    })
  })
})

describe("readStep, for one line of a bill's history", () => {
  const said = (action: string, branch = "House") => {
    const read = readStep(action, branch)
    return read && stepWords(read)
  }

  it.each([
    ["Signed by the Governor, Chapter 114 of the Acts of 2024", "Became law"],
    [
      "Governor returned to the House with veto, for message see H4900",
      "Vetoed by the Governor"
    ],
    [
      "Governor returned to the Senate with recommendation of amendment",
      "Sent back by the Governor"
    ],
    ["Enacted and laid before the Governor", "Sent to the Governor"],
    [
      "Committee of conference appointed (Moran-Brady-Fattman)",
      "In a conference committee"
    ],
    ["Accompanied a study order, see H9000", "Sent to study"],
    ["Accompanied a new draft, see H4746", "Continues as H.4746"],
    ["Reported by H5350", "Continues as H.5350"],
    [
      "Bill reported favorably by committee and referred to the committee on House Ways and Means",
      "Advanced by a committee"
    ],
    [
      "Committee recommended ought NOT to pass",
      "A committee recommended against it"
    ],
    ["Placed on file", "Placed on file"],
    ["No further action taken", "Died when the session ended"],
    ["Referred to the committee on Housing", "In committee"],
    ["Referred to the committee on Senate Ways and Means", "Second committee"]
  ])("%s: %s", (action, words) => {
    expect(said(action)).toBe(words)
  })

  it("names the chamber that passed a bill", () => {
    expect(said("Passed to be engrossed", "House")).toBe("Passed the House")
    expect(said("Read third and passed to be engrossed", "Senate")).toBe(
      "Passed the Senate"
    )
    // No chamber on the line, no vote to name.
    expect(said("Passed to be engrossed", "")).toBeNull()
  })

  it.each([
    "Approved by people at state election, Chapter 282 of the Acts of 2026",
    "Approved by the people at the state election"
  ])("counts a law the voters approved: %s", action => {
    expect(said(action, "Joint")).toBe("Became law")
  })

  it("does not call an initiative petition's end what isn't one", () => {
    const petition = (action: string) => {
      const read = readStep(action, "House", true)
      return read && stepWords(read)
    }
    expect(petition("Placed on file")).toBe(
      "Not enacted by the Legislature; can still go to the voters"
    )
    expect(petition("No further action taken")).toBeNull()
    expect(petition("Referred to the committee on Housing")).toBe(
      "In committee"
    )
  })

  it("leaves a line that is no step in the Legislature's words", () => {
    for (const action of [
      "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-2",
      "Read second",
      "Senate concurred",
      "Amendment 12 adopted"
    ])
      expect(readStep(action, "House")).toBeNull()
  })

  it("reads through the markup a line can carry", () => {
    expect(said("Accompanied a study order, see <a href='/x'>H9000</a>")).toBe(
      "Sent to study"
    )
  })
})
