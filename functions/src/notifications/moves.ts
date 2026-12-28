import {
  GroupRecord,
  groupName,
  groupPath,
  groupThrough,
  isCurrentCourt,
  readStep,
  stepWords
} from "../shared"
import {
  BillChangeDigest,
  MovedStep,
  MovesDigest,
  NewNumbersDigest,
  SubIssueNewsDigest
} from "./emailTypes"
import {
  BillChangeNotificationFields,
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
const CHANGES_SHOWN = 6

const SITE = "https://mapletestimony.org"

type BillMove = BillHistoryUpdateNotificationFields["notification"]

/** The latest step of each bill. The feed has one entry for every time a
 * bill's history changed, each with the last action then. */
function latestSteps(moves: BillMove[]) {
  const latest = new Map<string, BillMove>()
  for (const move of moves) {
    const key = `${move.court}/${move.billId}`
    const known = latest.get(key)
    if (!known || known.timestamp.toMillis() <= move.timestamp.toMillis())
      latest.set(key, move)
  }
  return [...latest.values()]
}

const inOrder = (a: BillMove, b: BillMove) =>
  a.billId.localeCompare(b.billId, "en", { numeric: true })

function stepsOf(moves: BillMove[]): MovedStep[] {
  const steps = new Map<string, BillMove[]>()
  for (const move of moves) {
    const step = `${move.subheader}\n${move.bodyText.trim()}\n${
      move.isPetition ?? false
    }`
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
      const read = readStep(
        same[0].bodyText,
        same[0].subheader,
        same[0].isPetition
      )
      return {
        branch: same[0].subheader,
        action: same[0].bodyText.trim(),
        words: read && stepWords(read),
        bills: sorted.slice(0, BILLS_SHOWN).map(move => ({
          billId: move.billId,
          billCourt: move.court,
          billName: move.header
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
  const moved = latestSteps(notifications)
  const under = new Map<GroupRecord | null, BillMove[]>()
  for (const move of moved) {
    const through = groupThrough(groups, Number(move.court), move.billId)
    under.set(through, [...(under.get(through) ?? []), move])
  }
  const sorted = [...under].sort(
    ([a, x], [b, y]) =>
      Number(a === null) - Number(b === null) || y.length - x.length
  )
  const moves = sorted.map(([group, own]): MovesDigest => {
    const steps = stepsOf(own)
    return {
      name: group && groupName(group),
      url: group ? SITE + groupPath(group) : null,
      billCount: own.length,
      steps: steps.slice(0, STEPS_SHOWN),
      moreSteps: Math.max(0, steps.length - STEPS_SHOWN)
    }
  })
  return {
    moves: moves.slice(0, GROUPS_SHOWN),
    numBillsMoved: moved.length,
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

/** What committees did with the bills the reader testified on, the latest
 * first. */
export function digestBillChanges(
  notifications: BillChangeNotificationFields["notification"][]
): { billChanges: BillChangeDigest[]; numMoreBillChanges: number } {
  const changes = [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(
      ({
        billChange,
        billId,
        court,
        header,
        bodyText,
        newBillId,
        newBillTitle
      }): BillChangeDigest => ({
        billId,
        billCourt: court,
        billName: header,
        action: bodyText,
        newNumber:
          billChange === "newNumber" && newBillId
            ? { billId: newBillId, billName: newBillTitle ?? null }
            : null,
        favorable: billChange === "favorable",
        adverse: billChange === "adverse",
        study: billChange === "study",
        open: isCurrentCourt(Number(court))
      })
    )
  return {
    billChanges: changes.slice(0, CHANGES_SHOWN),
    numMoreBillChanges: Math.max(0, changes.length - CHANGES_SHOWN)
  }
}
