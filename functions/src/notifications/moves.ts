import {
  aliveAsWords,
  GroupRecord,
  groupName,
  groupPath,
  groupThrough,
  readStep,
  stepWords
} from "../shared"
import {
  BiggerBillNewsDigest,
  MovedStep,
  MovesDigest,
  NewNumbersDigest,
  SubIssueNewsDigest
} from "./emailTypes"
import {
  BiggerBillNotificationFields,
  BillHistoryUpdateNotificationFields,
  NewNumbersNotificationFields,
  SubIssueNotificationFields
} from "./types"

/**
 * What a digest says of the bills that moved: under each thing the reader
 * follows, the steps its bills took, those that took the same step together.
 * A committee can send forty bills to study in one order, and that is one
 * line, not forty.
 */

const GROUPS_SHOWN = 4
const STEPS_SHOWN = 4
const BILLS_SHOWN = 3

const SITE = "https://mapletestimony.org"

type BillMove = BillHistoryUpdateNotificationFields["notification"]

/** The steps to tell of each bill: its latest, and what a committee did with
 * it before that. The feed has an entry for every time a bill's history
 * changed, and the latest alone can be a formality that followed the news. */
function stepsToTell(moves: BillMove[]) {
  const told = new Map<string, BillMove>()
  const keep = (key: string, move: BillMove) => {
    const known = told.get(key)
    if (!known || known.timestamp.toMillis() <= move.timestamp.toMillis())
      told.set(key, move)
  }
  const billOf = (move: BillMove) => `${move.court}/${move.billId}`
  for (const move of moves) keep(billOf(move), move)
  const latest = new Set(told.values())
  for (const move of moves)
    if (move.billChange && !latest.has(move))
      keep(
        `${billOf(move)}/${move.billChange.kind}/${move.billChange.newBillId}`,
        move
      )
  return [...told.values()]
}

const billsIn = (moves: BillMove[]) =>
  new Set(moves.map(({ court, billId }) => `${court}/${billId}`)).size

/** What a committee did, in the words the site uses for where a bill
 * stands. */
const changeWords = ({
  kind,
  newBillId
}: NonNullable<BillMove["billChange"]>): string =>
  stepWords(
    kind === "newNumber"
      ? { key: "continued", bill: newBillId ?? undefined }
      : { key: kind === "favorable" ? "advanced" : kind }
  )

const inOrder = (a: BillMove, b: BillMove) =>
  a.billId.localeCompare(b.billId, "en", { numeric: true })

function stepsOf(moves: BillMove[]): MovedStep[] {
  const steps = new Map<string, BillMove[]>()
  for (const move of moves) {
    const step = `${move.subheader}\n${move.bodyText.trim()}\n${
      move.isPetition ?? false
    }\n${move.billChange?.kind}\n${move.billChange?.newBillId}`
    steps.set(step, [...(steps.get(step) ?? []), move])
  }
  return [...steps.values()]
    .sort(
      (a, b) =>
        Math.max(...b.map(m => m.timestamp.toMillis())) -
        Math.max(...a.map(m => m.timestamp.toMillis()))
    )
    .map(same => {
      const sorted = [...same].sort(inOrder)
      const { bodyText, subheader, isPetition, billChange, court } = same[0]
      const read = readStep(bodyText, subheader, isPetition)
      return {
        branch: subheader,
        action: bodyText.trim(),
        words: billChange ? changeWords(billChange) : read && stepWords(read),
        newBill: billChange?.newBillId
          ? {
              billId: billChange.newBillId,
              billCourt: court,
              billName: billChange.newBillTitle
            }
          : null,
        bills: sorted.slice(0, BILLS_SHOWN).map(move => ({
          billId: move.billId,
          billCourt: move.court,
          billName: move.header,
          ...(move.billChange?.aliveAs && {
            alive: aliveAsWords(move.billChange.aliveAs)
          })
        })),
        moreBills: Math.max(0, same.length - BILLS_SHOWN)
      }
    })
}

/**
 * The moved bills under what the reader follows them through, the most first,
 * then those followed on their own. `groups` is what the reader follows that
 * stands for many bills.
 */
export function digestMoves(
  notifications: BillMove[],
  groups: GroupRecord[]
): { moves: MovesDigest[]; numBillsMoved: number; numMoreMoves: number } {
  const moved = stepsToTell(notifications)
  const under = new Map<GroupRecord | null, BillMove[]>()
  for (const move of moved) {
    const through = groupThrough(groups, Number(move.court), move.billId)
    under.set(through, [...(under.get(through) ?? []), move])
  }
  const sorted = [...under].sort(
    ([a, x], [b, y]) =>
      Number(a === null) - Number(b === null) || billsIn(y) - billsIn(x)
  )
  const moves = sorted.map(([group, own]): MovesDigest => {
    const steps = stepsOf(own)
    return {
      name: group && groupName(group),
      url: group ? SITE + groupPath(group) : null,
      billCount: billsIn(own),
      steps: steps.slice(0, STEPS_SHOWN),
      moreSteps: Math.max(0, steps.length - STEPS_SHOWN)
    }
  })
  return {
    moves: moves.slice(0, GROUPS_SHOWN),
    numBillsMoved: billsIn(moved),
    numMoreMoves: Math.max(0, moves.length - GROUPS_SHOWN)
  }
}

/** News of the sub-issues themselves, the latest first. */
export const digestSubIssues = (
  notifications: SubIssueNotificationFields["notification"][]
): SubIssueNewsDigest[] =>
  [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(({ change, header, court, issueId, subIssueId, billCount }) => ({
      name: header,
      url:
        change === "closed"
          ? `${SITE}/issues/${court}/${issueId}`
          : `${SITE}/issues/${court}/${issueId}/${subIssueId}`,
      carried: change === "carried",
      closed: change === "closed",
      billCount
    }))

/** News of the proposals and hearings that moved to new bill numbers, the
 * latest first. */
export const digestNewNumbers = (
  notifications: NewNumbersNotificationFields["notification"][]
): NewNumbersDigest[] =>
  [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(({ group, header, court, path, bills, billCount }) => {
      const shown = bills.slice(0, BILLS_SHOWN)
      return {
        name: header,
        url: SITE + path,
        hearing: group === "hearing",
        bills: shown.map(({ id }) => ({ billId: id, billCourt: court })),
        moreBills: Math.max(0, billCount - shown.length),
        billCount
      }
    })

type BiggerBillNews = BiggerBillNotificationFields["notification"]

/** The site's sentences (common.json, newsfeed.bigger_bill), for the email. */
export const biggerBillSays = ({
  change,
  result,
  biggerBill: name
}: Pick<BiggerBillNews, "change" | "result" | "biggerBill">): string => {
  switch (change) {
    case "confirmed":
      return `A person has checked that this proposal is also in the ${name}.`
    case "died":
      return `The session ended before the ${name} became law, so this proposal did not become law in it.`
    case "law":
      return result === "leftOut"
        ? `The ${name} became law. This proposal was left out of the final version.`
        : `The ${name} became law. This proposal is in the final version${
            result === "changed" ? ", with changes or only in part" : ""
          }.`
    case "inPart":
      return result === "leftOut"
        ? `The Governor signed the ${name} and vetoed parts of it. This proposal was left out of the final version before that.`
        : `The Governor signed the ${name} and vetoed parts of it. This proposal was in the final version${
            result === "changed" ? ", with changes or only in part" : ""
          }. MAPLE hasn't checked whether it was vetoed.`
  }
}

/** News of followed proposals inside bigger bills, the latest first. */
export const digestBiggerBills = (
  notifications: BiggerBillNews[]
): BiggerBillNewsDigest[] =>
  [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(news => ({
      name: news.header,
      url: SITE + news.path,
      says: biggerBillSays(news),
      bills: news.bills.map(({ id }) => ({
        billId: id,
        billCourt: news.court
      }))
    }))
