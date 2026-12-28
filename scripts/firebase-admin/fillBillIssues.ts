import { z } from "zod"
import {
  FIRST_PLACED,
  updatePlaces
} from "../../functions/src/billIssues/updateBillIssues"
import { currentGeneralCourt } from "../../functions/src/shared"
import { parseArgs } from "./args"
import { Script } from "./types"

const Args = z.object({
  court: z.coerce.number().int().min(FIRST_PLACED).default(currentGeneralCourt),
  write: z.boolean().default(false)
})

/**
 * Works out the issues of every bill of a session and stores them on the
 * bills (`issuePlaces`), as the daily job does for the current session
 * (functions/src/billIssues/updateBillIssues.ts), whether or not that job is
 * switched on. The bill search's issue filter reads them, through the search
 * index: docs/issue-pages.md, "The issue filter in bill search", says when to
 * run this.
 *
 * It says what it would write, and writes nothing without --write. Safe to run
 * again: only bills whose issues changed are written.
 *
 *   yarn firebase-admin run-script fillBillIssues --env dev
 *   yarn firebase-admin run-script fillBillIssues --env dev --write
 *   yarn firebase-admin run-script fillBillIssues --env dev --court 194 --write
 */
export const script: Script = async ({ args }) => {
  const { court, write } = parseArgs(Args, args)
  const { bills, placed, withoutPart, changed } = await updatePlaces(court, {
    dryRun: !write
  })
  console.log(
    `Session ${court}: ${bills} bills, ${placed} under an issue ` +
      `(${withoutPart} of them under no part of it), ${
        bills - placed
      } under none`
  )
  console.log(
    write
      ? `Wrote the issues of ${changed} bills`
      : `Would write the issues of ${changed} bills; add --write to write them`
  )
}
