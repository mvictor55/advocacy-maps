import type { HomeRuleBasis } from "./homeRule"
import type { StoredApart } from "./proposals/saved"
import type { Picked } from "./picks"
import type { BallotRecord } from "./initiativePetition"
import { corrected } from "./recordCorrections"

/**
 * Lineage: how the legislature's own record passes one proposal from a bill
 * number to another. An action in a bill's history names another bill as its
 * new draft, its substitute, the bill it accompanied or the text it became
 * ("Accompanied a new draft, see H4746", "Accompanied S43", "New draft of
 * S29, S33 and S45", "Reprinted, as amended, see S2619"). A conference
 * committee's report is a bill of its own too, and the one that becomes law
 * ("Reported by H5350" on the bill it settles, "Reported on H4206" on the
 * report).
 *
 * The issue pages join bills into threads by it (components/issues/
 * threads.ts), and the daily job follows it for the followers of proposals
 * and hearings (functions/src/subIssues), so it is read here once for both.
 */

/** A bill as the reader needs it: its id, its title, and the legislature's
 * actions on it, oldest first. */
export type ThreadBill = {
  id: string
  title: string
  actions: string[]
  /** The date of its latest action, to tell which bill is furthest along. */
  lastDate?: string | null
  /** The date of each action, where the reader has them. */
  dates?: (string | null)[]
  /** The branch that took each action ("House", "Senate", "Joint"), where
   * the reader has them: what tells one chamber's vote from the other's
   * (stage.ts). */
  branches?: string[]
  /** How many pieces of testimony on MAPLE the bill has, where read. */
  testimony?: number
  /** Co-signs of that testimony, counted apart. */
  cosigns?: number
  /** The city or town the Legislature lists the bill under, for a bill about
   * one place; none for any other bill, or where it was not read. */
  city?: string | null
  /** The code of the committee that has the bill now, where read and where
   * one does. */
  committee?: string | null
  /** For an initiative petition, the record of its ballot question, where
   * read and where MAPLE has one. */
  ballot?: BallotRecord | null
  /** The bills whose text is nearly the same as this one's, itself among them,
   * by number (proposals/). One that says nothing is a proposal by itself. */
  proposal?: readonly string[] | null
  /** Bills with nearly the same text that were told apart from it, where the
   * daily job stored them. */
  apart?: readonly StoredApart[] | null
  /** The sub-issues AI picked when it was filed (picks.ts), where read. */
  picked?: Picked | null
  /** Whether its own record says that a city or town approved it, and how
   * (homeRule.ts), where read. */
  approval?: HomeRuleBasis | null
}

/** Why two bills are in one thread. A lineage link quotes the action that
 * makes it, as the bill `from` has it. */
export type ThreadLink =
  | { kind: "lineage"; from: string; to: string; action: string }
  | { kind: "title"; from: string; to: string }

/**
 * Actions that name another bill without making it the same policy. A study
 * order gathers unrelated bills a committee set aside, so the bills in one
 * are not a thread. A bill "reported on a part of" a larger one shares only
 * that larger bill with its siblings. The rest point at reports, messages,
 * hearings and votes.
 */
const NOT_LINEAGE =
  /study order|for (the )?(majority|minority) report|for message|reported on (a part|the residue) of|hearing|roll call|yea and nay/i

/** The vote at the end of a line that says something else first: "Amended by
 * substitution of bill with the same title, see H5478 - 150 YEAS to 0 NAYS
 * (See YEA and NAY No. 206)". */
const VOTE_AT_END = /\s*-+\s*(?:see roll call|\d+ yeas to)\b.*$/i

/** The wordings that pass a policy from one bill number to another. */
const LINEAGE = [
  /^accompanied (by )?[HS]\.?\s?\d/i,
  /new draft/i,
  /substitut/i,
  /reprinted|published as amended/i,
  /consolidated with/i,
  /^also based on/i,
  /text of/i,
  /^see [HS]\.?\s?\d+$/i,
  // A whole bill reported by a conference committee. A committee that reports
  // on part of one ("Reported, in part, by H4000") is another matter.
  /^reported (by |on )?[HS]\.?\s?\d+\.?$/i
]

/** On a conference committee's report, the bill it settles. */
const REPORT_ON = /^reported on [HS]\.?\s?\d+\.?$/i

/** On a bill that went to conference, the committee's report. */
const REPORTED_BY = /^reported (?:by )?[HS]\.?\s?\d+\.?$/i

/** A budget's conference committee reports it "in part", though nothing is
 * left of it to report: "Reported, in part, by H4240" on the bill, "Reported
 * on a part of H4001" on the report. A joint committee says the same of a
 * part that really is one, so these count only on a bill that was in
 * conference (conferenceLine). */
const PART_REPORTED_BY = /^reported,? \(?in part\)?,? by [HS]\.?\s?\d+\.?$/i
const PART_REPORT_ON = /^reported on a part of [HS]\.?\s?\d+\.?$/i
const WENT_TO_CONFERENCE = /committee of conference appointed/i
const FROM_CONFERENCE =
  /^reported (?:\(in part\) )?from (?:the|a) committee\s+of conference/i

/** Whether a line is a conference committee's report coming out of it. */
export const fromConference = (action: string) =>
  FROM_CONFERENCE.test(action.trim())

const BILL_NUMBER = /\b([HS])\.?\s?(\d+)\b/g

/**
 * The bills a lineage action names, as bill ids ("H4746"). Empty for an
 * action that names none, or that names a bill for another reason.
 */
export function lineageRefs(action: string): string[] {
  const text = action.trim().replace(VOTE_AT_END, "")
  if (NOT_LINEAGE.test(text) || !LINEAGE.some(l => l.test(text))) return []
  return numbersIn(text)
}

const numbersIn = (text: string) =>
  Array.from(
    new Set(Array.from(text.matchAll(BILL_NUMBER), m => `${m[1]}${m[2]}`))
  )

/** Whether a line of a bill's history is about a conference committee's report
 * on "a part" of a budget: the line at `at`, and those before it. */
const conferenceLine = (actions: string[], at: number) => {
  const text = actions[at].trim()
  const said = PART_REPORTED_BY.test(text)
    ? WENT_TO_CONFERENCE
    : PART_REPORT_ON.test(text)
    ? FROM_CONFERENCE
    : null
  return (
    said !== null && actions.slice(0, at).some(line => said.test(line.trim()))
  )
}

/** Whether a line on a conference committee's report names the bill it
 * settles, which the report then carries on. */
export const reportsOn = (action: string) =>
  REPORT_ON.test(action.trim()) || PART_REPORT_ON.test(action.trim())

/** Whether a lineage action sends its bill on to the bills it names ("see
 * S2608", "Accompanied S43", "Reported by H5350") rather than naming where it
 * came from ("New draft of S29", "Accompanied by S36", "Reported on H4206"). */
export const sendsOn = (action: string) =>
  /\bsee\b/i.test(action) ||
  /^accompanied [HS]\.?\s?\d/i.test(action.trim()) ||
  REPORTED_BY.test(action.trim()) ||
  PART_REPORTED_BY.test(action.trim())

/** A committee's recommendation of a new draft, and the line that says which
 * draft the chamber then took. */
const RECOMMENDED = /^(?:committee )?recommended\b.*\bsubstituting\b.*\bsee\b/i
const SUBSTITUTED = /^new draft substituted\b.*\bsee\b/i

/** Every lineage link a bill's actions make, in the order it took them.
 * Where the draft a committee recommended and the one the chamber took have
 * different numbers, the record's first number is a slip, and the bill went
 * to the second. */
export function lineageLinks(bill: ThreadBill): ThreadLink[] {
  const taken = new Set(
    bill.actions.filter(a => SUBSTITUTED.test(a.trim())).flatMap(lineageRefs)
  )
  const slip = (action: string, to: string) =>
    taken.size > 0 && !taken.has(to) && RECOMMENDED.test(action.trim())
  return bill.actions.flatMap((action, i) =>
    corrected(
      bill.id,
      action,
      conferenceLine(bill.actions, i) ? numbersIn(action) : lineageRefs(action)
    )
      .filter(to => to !== bill.id && !slip(action, to))
      .map(
        (to): ThreadLink => ({
          kind: "lineage",
          from: bill.id,
          to,
          action: action.trim().replace(/\s+/g, " ")
        })
      )
  )
}

/** The links that send a bill on to another number: where its proposal
 * went, and not the bills it came from or took in. */
export const onwardLinks = (bill: ThreadBill): ThreadLink[] =>
  lineageLinks(bill).filter(
    link => link.kind === "lineage" && sendsOn(link.action)
  )

/**
 * The conference reports among the bills at hand, by the bill each settles.
 * That bill's own record can be weeks behind its report's, so the report is
 * followed from its end of the link as well.
 */
function reportsAmong(bills: Iterable<ThreadBill>): Map<string, string[]> {
  const reports = new Map<string, string[]>()
  for (const bill of bills) {
    // Few bills of a session are reports, and this is asked of all of them.
    if (!bill.actions.some(reportsOn)) continue
    for (const link of lineageLinks(bill))
      if (link.kind === "lineage" && reportsOn(link.action))
        reports.set(link.to, [...(reports.get(link.to) ?? []), bill.id])
  }
  return reports
}

/**
 * The titles of the bills in conference whose reports are not among the bills
 * at hand and that no record of theirs names. The Legislature's record of such
 * a bill can stop at its conference committee, weeks after the report that
 * settles it became law, and only the report says whose it is. A report has the
 * title of the bill it settles, so it can be asked for by that.
 */
export function titlesOfUnfoundReports(
  bills: Map<string, ThreadBill>
): string[] {
  const reports = reportsAmong(bills.values())
  const titles = [...bills.values()].flatMap(({ id, title, actions }) =>
    actions.some(action => WENT_TO_CONFERENCE.test(action)) &&
    !reports.has(id) &&
    !actions.some(
      (action, i) =>
        REPORTED_BY.test(action.trim()) || conferenceLine(actions, i)
    )
      ? [title.trim()]
      : []
  )
  return Array.from(new Set(titles)).filter(Boolean)
}

/** Whether a bill is a conference committee's report on one at hand. */
export const isReportOnOneOf = (
  bill: ThreadBill,
  bills: Map<string, ThreadBill>
) =>
  bill.actions.some(
    action => reportsOn(action) && numbersIn(action).some(id => bills.has(id))
  )

/** A study order as its own record titles it: "Study Order", or an order
 * "authorizing the joint committee on … to make an investigation and study".
 * A resolve "providing for an investigation and study" is a bill like any
 * other. */
const STUDY_ORDER_TITLE =
  /^study order$|authorizing the (joint )?committees? on .+ to make an investigation and study/i

/**
 * The study orders among the bills at hand, and those they name: a bill
 * another's record sends to "a study order", or one titled as a study order.
 *
 * A study order's own record names every bill it gathered in the words
 * lineage uses ("Accompanied by H1581"), and a bill sent to one sometimes
 * names it that way too. Followed, one study order would join every bill its
 * committee set aside, so wherever lineage is followed a study order is
 * neither reached nor followed.
 */
export function studyOrders(bills: Iterable<ThreadBill>): Set<string> {
  const orders = new Set<string>()
  for (const bill of bills) {
    if (STUDY_ORDER_TITLE.test(bill.title.trim())) orders.add(bill.id)
    for (const action of bill.actions) {
      if (!/study order/i.test(action)) continue
      for (const m of action.matchAll(BILL_NUMBER)) {
        if (`${m[1]}${m[2]}` !== bill.id) orders.add(`${m[1]}${m[2]}`)
      }
    }
  }
  return orders
}

/** The study orders a line of a bill's history sends it to: the bill
 * numbers a line about a study order names. */
export const studyOrderRefs = (action: string): string[] =>
  /study order/i.test(action)
    ? Array.from(action.matchAll(BILL_NUMBER), m => `${m[1]}${m[2]}`)
    : []

/** The bills not yet known that the known bills' lineage names: the next
 * bills to fetch when following lineage forward. `linksOf` is the links to
 * follow: every one, or those that send a bill on (onwardLinks). */
export function unknownRefs(
  known: Map<string, ThreadBill>,
  linksOf = lineageLinks
): string[] {
  const orders = studyOrders(known.values())
  const refs = new Set<string>()
  for (const bill of known.values()) {
    if (orders.has(bill.id)) continue
    for (const link of linksOf(bill)) {
      if (!known.has(link.to) && !orders.has(link.to)) refs.add(link.to)
    }
  }
  return [...refs]
}

/** Lineage followed outward from the heard bills, through every bill at hand
 * that it reaches. */
export function followLineage(heard: string[], bills: Map<string, ThreadBill>) {
  const orders = studyOrders(bills.values())
  const reports = reportsAmong(bills.values())
  const links: ThreadLink[] = []
  const reached = new Set(heard)
  const queue = [...heard]
  const reach = (id: string) => {
    if (reached.has(id)) return
    reached.add(id)
    queue.push(id)
  }
  for (let next = 0; next < queue.length; next++) {
    const bill = bills.get(queue[next])
    if (!bill || orders.has(bill.id)) continue
    for (const link of lineageLinks(bill)) {
      if (orders.has(link.to)) continue
      links.push(link)
      reach(link.to)
    }
    // The report's own record has the link.
    reports.get(bill.id)?.forEach(reach)
  }
  return { links, reached }
}

/**
 * A bill's own lineage: the bill, then the bill numbers its record leads to
 * through the bills at hand. The study orders are found once, so this can be
 * asked of every bill of a session. `linksOf` is the links to follow: every
 * one, or those that send a bill on (onwardLinks), which lead only to the
 * numbers that carry the bill's proposal forward.
 */
export function lineageReach(
  bills: Map<string, ThreadBill>,
  linksOf = lineageLinks
) {
  const orders = studyOrders(bills.values())
  const reports = reportsAmong(bills.values())
  const next = new Map<string, string[]>()
  const nextOf = (id: string) => {
    let to = next.get(id)
    if (!to) {
      const bill = bills.get(id)
      to =
        bill && !orders.has(id)
          ? [
              ...linksOf(bill).map(link => link.to),
              ...(reports.get(id) ?? [])
            ].filter(id => !orders.has(id))
          : []
      next.set(id, to)
    }
    return to
  }
  return (id: string): string[] => {
    const reached = [id]
    const seen = new Set(reached)
    for (let at = 0; at < reached.length; at++) {
      for (const to of nextOf(reached[at])) {
        if (seen.has(to)) continue
        seen.add(to)
        reached.push(to)
      }
    }
    return reached
  }
}

/**
 * The bill numbers the heard bills' lineage leads to that are not among
 * them, in the order the record leads to them. `bills` holds the heard bills
 * and any further bills the caller fetched by following lineage; a bill
 * named but not fetched is still counted, by number alone.
 */
export function laterNumbers(
  heard: string[],
  bills: Map<string, ThreadBill>
): string[] {
  const own = new Set(heard)
  return [...followLineage(heard, bills).reached].filter(id => !own.has(id))
}
