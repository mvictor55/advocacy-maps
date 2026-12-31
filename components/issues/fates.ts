import type { BillStatus } from "../../functions/src/shared"
import { formatBillId } from "../formatting"
import type { Stage } from "./stage"
import {
  End,
  Standing,
  STANDINGS,
  standingOf,
  statusKey,
  statusWords
} from "./standing"

/**
 * What happened to each bill of a proposal, in words.
 *
 * Bills with the same text are decided one by one: a House bill can be sent to
 * study while the Senate bill goes on. So a proposal has no status of its own.
 * A list says it in a line, "S.1196 advanced · H.1744 sent to study", and once
 * where every bill fared alike: "Both bills were sent to study".
 */

/** Where one bill of a proposal stands. */
export type BillFate = {
  id: string
  stage: Stage
  /** How it was set aside or, for an initiative petition, where it stands with
   * the voters. */
  end: End | null
  /** Where it went, for one a new draft replaced or that was attached to
   * another bill. */
  went: BillStatus["went"]
}

type Translate = (key: string, options?: Record<string, unknown>) => string

/** Said for a petition the Legislature still has, or that voters made law: how
 * far it got, as for any other bill. */
const keyOf = ({ stage, end, went }: BillFate): string =>
  went.length > 0 ? went[0].how : statusKey(stage, end)

const WAITING = ["filed", "hearing"]

const wordKey = (group: "short" | "together", key: string, over: boolean) =>
  `billStatus:${group}.${key}${over && WAITING.includes(key) ? "_over" : ""}`

const listOf = (bills: readonly string[], language: string) =>
  new Intl.ListFormat(language, { type: "conjunction" }).format(
    bills.map(formatBillId)
  )

const wentTo = ({ went }: BillFate) =>
  went.filter(({ how }) => how === went[0].how).map(({ to }) => to)

/** What tells one outcome from another. */
const outcomeOf = (bill: BillFate) =>
  [keyOf(bill), ...(bill.went.length > 0 ? wentTo(bill) : [])].join(" ")

/** The groups of the lists a proposal's bills stand in. */
export const standingOfBill = ({ stage, end }: BillFate): Standing =>
  standingOf(stage, end)

const byProgress = (a: BillFate, b: BillFate) =>
  STANDINGS.indexOf(standingOfBill(a)) - STANDINGS.indexOf(standingOfBill(b)) ||
  Number(a.went.length > 0) - Number(b.went.length > 0)

/** One bill's status by itself: "Sent to study", "Became H.4746". */
export const fateOf = (
  t: Translate,
  language: string,
  bill: BillFate,
  over: boolean
): string =>
  bill.went.length > 0
    ? t(`billStatus:went.${bill.went[0].how}`, {
        bills: listOf(wentTo(bill), language)
      })
    : t(statusWords(bill.stage, bill.end, over))

/** Whether some bills fared alike. */
export const allAlike = (bills: readonly BillFate[]) =>
  new Set(bills.map(outcomeOf)).size <= 1

/** The status of a proposal's bills in one line, the furthest along first. */
export function fatesOf(
  t: Translate,
  language: string,
  bills: readonly BillFate[],
  over: boolean
): string {
  if (bills.length === 0) return ""
  if (bills.length === 1) return fateOf(t, language, bills[0], over)
  if (allAlike(bills)) {
    const count = bills.length
    const who = count === 2 ? "both" : "all"
    const [first] = bills
    return t(wordKey("together", keyOf(first), over), {
      who: t(`billStatus:together.${who}`, { count }),
      these: t(`billStatus:together.${who}_in`, { count }),
      bills: first.went.length > 0 ? listOf(wentTo(first), language) : ""
    })
  }
  const groups = new Map<string, BillFate[]>()
  for (const bill of [...bills].sort(byProgress))
    groups.set(outcomeOf(bill), [...(groups.get(outcomeOf(bill)) ?? []), bill])
  return [...groups.values()]
    .map(own => {
      const [first] = own
      return `${listOf(
        own.map(({ id }) => id),
        language
      )} ${t(wordKey("short", keyOf(first), over), {
        bills: first.went.length > 0 ? listOf(wentTo(first), language) : ""
      })}`
    })
    .join(" · ")
}
