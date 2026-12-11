import { z } from "zod"
import economicDevelopment194 from "../../conferences/194/money/economic-development.json"
import type { MoneyBillView } from "./types"

const Amount = z.number().nullable()
const Section = z.string().nullable()

const MoneyBillFile = z.object({
  conference: z.string(),
  court: z.number(),
  readOn: z.string(),
  sample: z.boolean(),
  lineItems: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      house: Amount,
      senate: Amount,
      note: z.string().nullable()
    })
  ),
  earmarks: z
    .object({
      lineItem: z.string(),
      rows: z.array(
        z.object({
          recipient: z.string(),
          project: z.string(),
          house: Amount,
          senate: Amount
        })
      )
    })
    .nullable(),
  settledExample: z
    .object({
      report: z.string(),
      house: z.string(),
      senate: z.string(),
      filed: z.string(),
      listed: z.number(),
      disputed: z.number(),
      neitherAmount: z.number(),
      earmarkAccounts: z.number(),
      earmarkAccountsCombined: z.number(),
      sameAmount: z.number(),
      sameAmountChanged: z.number()
    })
    .nullable(),
  policyGroups: z.array(
    z.object({
      heading: z.string(),
      note: z.string().nullable(),
      rows: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          cite: z.string(),
          house: Section,
          senate: Section,
          status: z.enum(["same", "differs", "houseOnly", "senateOnly"])
        })
      )
    })
  )
})

/** The money-bill files in conferences/<court>/money/, read as the build
 * makes them. The conference sync reads only the .yaml files beside them. */
const files = [economicDevelopment194].map(f => MoneyBillFile.parse(f))

/** The bill row by row for conference `id`, or null where it has no
 * money-bill file. */
export function moneyBillFor(court: number, id: string): MoneyBillView | null {
  const file = files.find(f => f.court === court && f.conference === id)
  if (!file) return null
  const { conference, court: _court, ...view } = file
  return view
}
