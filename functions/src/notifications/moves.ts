import {
  aliveAsWords,
  FEEDBACK_URL,
  throughOne,
  GroupRecord,
  groupName,
  groupPath,
  groupThrough,
  readStep,
  stepWords
} from "../shared"
import {
  CarriedDigest,
  MovedOnDigest,
  MovedStep,
  MovesDigest,
  SubIssueNewsDigest,
  TakenOutDigest
} from "./emailTypes"
import {
  BillHistoryUpdateNotificationFields,
  CarriedNotificationFields,
  MovedOn,
  MovedOnNotificationFields,
  SubIssueNotificationFields,
  TakenOut,
  TakenOutNotificationFields
} from "./types"

/** H1508 as people write it: "H.1508". */
const billNumber = (id: string) => id.replace(/^([A-Z]+)(?=\d)/i, "$1.")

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

/** What a bill is to the thing a reader follows it through. */
const PART_OF = {
  thread: "Part of a proposal you follow",
  subIssue: "Under a sub-issue you follow"
} as const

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
      why: group && PART_OF[group.type],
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

const all = (ids: readonly string[]) =>
  ids.length < 2
    ? ids.join("")
    : `${ids.slice(0, -1).join(", ")} and ${ids[ids.length - 1]}`

/** What happened to the bills that moved, up to the number they went into. The
 * site's sentences (common.json, newsfeed.moved_on), for the email. */
export const movedOnSays = ({
  from,
  how,
  drafted
}: Pick<MovedOn, "from" | "how" | "drafted">): string => {
  const bills = all(from.map(billNumber))
  const were = from.length > 1 ? "were" : "was"
  if (how === "attached") return `${bills} ${were} attached to`
  if (how === "text")
    return `The text of ${bills} was printed under another number,`
  return `${bills} ${were} replaced by${drafted ? " a new draft," : ""}`
}

const WHY = {
  thread: "You follow this proposal",
  subIssue: "You follow this sub-issue",
  bill: "You follow the bill that moved"
} as const

/** News of followed bills that went into others, the latest first. */
export const digestMovedOn = (
  notifications: MovedOnNotificationFields["notification"][]
): MovedOnDigest[] =>
  [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(({ group, header, court, path, moves, moveCount }) => ({
      name: header,
      url: SITE + path,
      why: WHY[group],
      moves: moves.map(move => ({
        says: movedOnSays(move),
        billId: move.to,
        billNumber: billNumber(move.to),
        billCourt: court,
        billName: move.title,
        action: move.action
      })),
      moreMoves: Math.max(0, moveCount - moves.length),
      several: new Set(moves.map(({ to }) => to)).size > 1
    }))

/** Who took a bill out of a proposal. The site's sentences (common.json,
 * newsfeed.taken_out), for the email. */
const decidedBy = ({ by, checked }: Pick<TakenOut, "by" | "checked">) =>
  by === "person"
    ? "A person at MAPLE decided this."
    : checked
    ? "AI decided this, and a person has checked it."
    : "AI decided this, and no person has checked it."

/** News of bills taken out of followed proposals, the latest first. */
export const digestTakenOut = (
  notifications: TakenOutNotificationFields["notification"][]
): TakenOutDigest[] =>
  [...notifications]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(({ header, path, takenOut }) => ({
      name: header,
      url: SITE + path,
      takenOut: takenOut.map(({ bills, title, path, why, ...told }) => ({
        says: `${all(bills.map(billNumber))} ${
          bills.length > 1
            ? "were taken out of this proposal. They are now in a separate one,"
            : "was taken out of this proposal. It is now in a separate one,"
        }`,
        name: title,
        url: SITE + path,
        who: decidedBy(told),
        why
      })),
      several: takenOut.length > 1
    }))

type CarriedNotice = CarriedNotificationFields["notification"]

const CORRECTS = "corrects "

/** News of bills that carry proposals the reader follows, the latest first. An
 * alert that is corrected in the same digest is left out with its correction:
 * the reader never had it by email. */
export const digestCarried = (
  notifications: CarriedNotice[]
): CarriedDigest[] => {
  const corrected = new Set(
    notifications.flatMap(({ change, refs }) =>
      change === "wrong" ? refs.map(ref => ref.slice(CORRECTS.length)) : []
    )
  )
  const sent = new Set(
    notifications.flatMap(({ change, refs }) =>
      change === "wrong" ? [] : refs
    )
  )
  return notifications
    .filter(({ change, refs }) =>
      change === "wrong"
        ? !refs.some(ref => sent.has(ref.slice(CORRECTS.length)))
        : // One that tells of other proposals too is kept, with the correction.
          refs.length === 0 || !refs.every(ref => corrected.has(ref))
    )
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map(news => {
      const more = news.itemCount - news.items.length
      const through = throughOne(news.items)
      return {
        says: news.bodyText,
        isWrong: news.change === "wrong",
        name: news.header,
        url: SITE + news.path,
        billId: billNumber(news.billId),
        billUrl: `${SITE}/bills/${news.court}/${news.billId}`,
        through,
        items: news.items.map(item => ({
          ...item,
          isSaid: through !== null,
          url: SITE + item.path,
          checked: item.checked && news.items.some(({ checked }) => !checked)
        })),
        more,
        moreUrl: SITE + news.morePath,
        who: news.who,
        reportUrl: FEEDBACK_URL
      }
    })
}
