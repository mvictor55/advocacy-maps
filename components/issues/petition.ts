import {
  isInitiativePetition,
  Petition,
  readPetition
} from "../../functions/src/shared"
import { todayInMassachusetts } from "../bill/v2/dates"
import { getBallotRecords } from "../db/ballotRecords"
import type { ThreadBill } from "../../functions/src/shared"

/** Where a bill stands as an initiative petition; null for any other bill
 * (functions/src/shared/initiativePetition.ts). */
export const petitionOf = (
  bill: Pick<ThreadBill, "actions" | "ballot"> | undefined,
  now = Date.now()
): Petition | null =>
  // Asked of every bill of a session, few of them petitions.
  bill && isInitiativePetition(bill.actions)
    ? readPetition(
        bill.actions,
        bill.ballot,
        todayInMassachusetts(new Date(now))
      )
    : null

/**
 * Gives the initiative petitions among some bills what the records of their
 * ballot questions say. Most lists have none, and then nothing is read. Where
 * the records can't be read, a petition is told by its bill's history alone.
 */
export async function addBallotRecords(
  court: number,
  bills: Iterable<ThreadBill>
) {
  const petitions = [...bills].filter(b => isInitiativePetition(b.actions))
  if (petitions.length === 0) return
  const records = await getBallotRecords(court).catch(() => null)
  for (const bill of petitions) bill.ballot = records?.get(bill.id) ?? null
}
