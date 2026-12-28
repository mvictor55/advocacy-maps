import { createContext, useContext } from "react"
import type { BallotRecord } from "functions/src/shared"

/**
 * The record of the ballot question a bill became, for an initiative
 * petition. The page reads it with the bill, so the header, the steps and the
 * page's description all say how the vote came out, from the first.
 */
const BallotRecordContext = createContext<BallotRecord | null>(null)

export const BallotRecordProvider = BallotRecordContext.Provider

/** Null for a bill that is no petition, and for a petition MAPLE has no
 * ballot question record of. */
export const useBallotRecord = () => useContext(BallotRecordContext)
