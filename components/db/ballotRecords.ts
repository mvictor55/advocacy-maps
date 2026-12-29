import { collection, getDocs, query, where } from "firebase/firestore"
import type { BallotQuestion } from "functions/src/ballotQuestions/types"
import { BallotRecord, withResult } from "functions/src/shared"
import { firestore } from "../firebase"

const ballotQuestions = () => collection(firestore, "ballotQuestions")

const recordOf = (question: BallotQuestion): BallotRecord =>
  withResult({
    id: question.id,
    electionYear: question.electionYear,
    ballotStatus: question.ballotStatus,
    ballotQuestionNumber: question.ballotQuestionNumber ?? null
  })

/** What MAPLE's ballot question records say of the bills of a session, by
 * bill: how each question came out, where that is on record. */
export async function getBallotRecords(
  court: number
): Promise<Map<string, BallotRecord>> {
  const snap = await getDocs(
    query(ballotQuestions(), where("court", "==", court))
  )
  return new Map(
    snap.docs.flatMap(d => {
      const question = d.data() as BallotQuestion
      return question.billId ? [[question.billId, recordOf(question)]] : []
    })
  )
}

/** The same for one bill; null where no ballot question is on record for
 * it. */
export async function getBallotRecord(
  court: number,
  billId: string
): Promise<BallotRecord | null> {
  const snap = await getDocs(
    query(
      ballotQuestions(),
      where("court", "==", court),
      where("billId", "==", billId)
    )
  )
  const question = snap.docs[0]?.data() as BallotQuestion | undefined
  return question ? recordOf(question) : null
}
