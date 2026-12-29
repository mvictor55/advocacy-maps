import type { BallotRecord } from "./initiativePetition"

/**
 * How the ballot questions of a state election came out, from the Secretary
 * of the Commonwealth's results:
 * https://electionstats.state.ma.us/ballot_questions/search/year_from:2026/year_to:2026
 *
 * Each question has a file in /ballotQuestions, which someone with access
 * loads into the database (docs/updating-ballot-questions.md). Until that is
 * done the database still expects the question on the ballot, and the site
 * reads its result here. A test holds this list to the files.
 */
type Result = Pick<BallotRecord, "ballotStatus" | "ballotQuestionNumber">

const accepted = (question: number): Result => ({
  ballotStatus: "accepted",
  ballotQuestionNumber: question
})
const rejected = (question: number): Result => ({
  ballotStatus: "rejected",
  ballotQuestionNumber: question
})
const notOnBallot: Result = {
  ballotStatus: "failedToAppear",
  ballotQuestionNumber: null
}

/** By the question's id. */
export const BALLOT_RESULTS: Record<string, Result> = {
  // November 3, 2026: yes and no votes.
  "25-14": accepted(1), // H5004, 2,272,677 to 373,149
  "25-22": accepted(2), // H5009, 1,680,008 to 933,380
  "25-12": rejected(3), // H5003, 1,036,345 to 1,613,458
  "25-08": accepted(4), // H5001, 1,503,168 to 1,147,939
  "25-17": rejected(5), // H5006, 1,245,557 to 1,371,170
  "25-15": accepted(6), // H5005, 1,603,716 to 1,023,039
  "25-03": rejected(7), // H5000, 1,303,375 to 1,321,207
  "25-10": rejected(8), // H5002, 650,351 to 2,021,388
  // A yes vote kept the law.
  "24-firearms-referendum": accepted(9), // 1,815,693 to 868,201
  // Not among the nine questions of the election.
  "25-18": notOnBallot, // H5007
  "25-21": notOnBallot, // H5008
  "25-37": notOnBallot // H5010
}

/** A ballot question's record, with its result where the record is behind. */
export const withResult = <T extends Result & { id: string }>(record: T): T =>
  record.ballotStatus === "expectedOnBallot"
    ? { ...record, ...BALLOT_RESULTS[record.id] }
    : record
