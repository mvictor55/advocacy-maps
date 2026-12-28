/**
 * Initiative petitions: laws proposed by voters, not by a legislator.
 *
 * Under Article 48 of the state constitution a petition with enough
 * signatures goes to the Legislature, which sends it to a Special Joint
 * Committee on Initiative Petitions. If the Legislature does not enact it, it
 * goes to the voters at the next state election once more signatures are in.
 * So the end of its bill's record is not the end of the petition: the House
 * places the bill on file, and the question is then on the ballot. If voters
 * approve it, the Legislature adds a line to the record ("Approved by people
 * at state election, Chapter 282 of the Acts of 2026"), sometimes weeks
 * later. It adds none for a petition voters rejected, or that never went on
 * the ballot.
 *
 * What the bill's record leaves out, MAPLE's record of the ballot question
 * may have (functions/src/ballotQuestions). Where neither says, there is no
 * result, and the pages say so.
 */

const REFERRED =
  /referred to the (special joint committee on initiative petitions)/i
const APPROVED = /^approved by (?:the )?people at (?:the )?state election/i
/** The Legislature is done with it. Its committee's report is not that: the
 * Legislature may still enact it. */
const DONE = /^placed on file|^no further action taken/i
/** The Legislature enacted it itself, as it may. */
const ENACTED = /signed(?: \(in part\))? by the (?:lieutenant )?governor/i

/** Whether a line of a bill's history says the voters approved it. */
export const approvedByVoters = (action: string) => APPROVED.test(action.trim())

/** The committee petitions are sent to, as the line that sends one there
 * names it. */
export const petitionCommitteeIn = (action: string): string | null =>
  REFERRED.exec(action)?.[1] ?? null

/** Whether a bill is an initiative petition, by its own record: it was sent
 * to that committee, or the voters approved it. (Sessions before the 193rd
 * sent petitions to the committee on their subject.) */
export const isInitiativePetition = (actions: string[]) =>
  actions.some(a => petitionCommitteeIn(a) !== null || approvedByVoters(a))

/** What the record of a ballot question says of how it came out
 * (functions/src/ballotQuestions/types.ts). */
export type BallotRecord = {
  id: string
  electionYear: number
  ballotStatus: "expectedOnBallot" | "failedToAppear" | "rejected" | "accepted"
  ballotQuestionNumber: number | null
}

/**
 * Where a petition stands.
 *
 * - before: the Legislature has it.
 * - toVoters: it is to be on the ballot at an election still to come.
 * - approved, rejected: by the voters.
 * - notOnBallot: it never went to them.
 * - noResult: the Legislature is done with it, and neither record says what
 *   became of it. It may have been approved, rejected or left off the ballot.
 */
export const PETITION_STANDINGS = [
  "before",
  "toVoters",
  "approved",
  "rejected",
  "notOnBallot",
  "noResult"
] as const
export type PetitionStanding = (typeof PETITION_STANDINGS)[number]

export type Petition = {
  standing: PetitionStanding
  /** Its number on the ballot and the year of the election, as the ballot
   * question's record has them. No year for one that was not on the ballot,
   * or that MAPLE can't say was. */
  question: number | null
  year: number | null
}

/** The day of a state election: the Tuesday after the first Monday of
 * November, as "2026-11-03". */
export function stateElectionDay(year: number): string {
  const first = new Date(Date.UTC(year, 10, 1)).getUTCDay()
  const monday = 1 + ((1 - first + 7) % 7)
  return `${year}-11-${String(monday + 1).padStart(2, "0")}`
}

/**
 * Where a petition stands, from its bill's history and the record of its
 * ballot question where there is one. Null for a bill that is not a petition,
 * and for one the Legislature enacted itself, which is read as any other law
 * is. `today` is the day in Massachusetts, "2026-12-28".
 */
export function readPetition(
  actions: string[],
  ballot: BallotRecord | null | undefined,
  today: string
): Petition | null {
  if (!isInitiativePetition(actions)) return null
  if (actions.some(a => ENACTED.test(a))) return null
  const voted = (standing: PetitionStanding): Petition => ({
    standing,
    question: ballot?.ballotQuestionNumber ?? null,
    year: ballot?.electionYear ?? null
  })
  const without = (standing: PetitionStanding): Petition => ({
    standing,
    question: null,
    year: null
  })
  // The bill's own record comes first: the other is kept by hand.
  if (actions.some(approvedByVoters)) return voted("approved")
  if (ballot?.ballotStatus === "accepted") return voted("approved")
  if (ballot?.ballotStatus === "rejected") return voted("rejected")
  if (ballot?.ballotStatus === "failedToAppear") return without("notOnBallot")
  const done = actions.some(a => DONE.test(a.trim()))
  if (!ballot) return without(done ? "noResult" : "before")
  // Expected on a ballot. Once that election is over, that is no result.
  if (today > stateElectionDay(ballot.electionYear)) return without("noResult")
  return done ? voted("toVoters") : without("before")
}
