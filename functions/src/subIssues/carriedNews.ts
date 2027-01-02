import { countBy } from "lodash"
import type {
  CarriedItem,
  CarriedNotificationFields
} from "../notifications/types"
import {
  CarriedValue,
  Carrier,
  CarrierNow,
  Check,
  InsideProposal,
  isWhole,
  Share
} from "../shared/omnibus"

/**
 * What there is to tell of the proposals in a bill that carries them, worked
 * out with no database in it (tellCarriedFollowers.ts reads and writes).
 *
 * It goes by any bill that is on file as carrying proposals beside others, and
 * not by whether MAPLE calls that bill an omnibus proposal.
 */

/** H4761 as people write it: "H.4761". */
const number = (id: string) => id.replace(/^([A-Z]+)(?=\d)/, "$1.")
const capital = (name: string) => name[0].toUpperCase() + name.slice(1)
/** "2025-11-25" as "Nov 25, 2025". */
const dateOf = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  })
const on = (day: string | null) => (day ? ` on ${dateOf(day)}` : "")

/** For how many days there is news of an event, from the day it happened or the
 * day its text was compared, whichever is later. Whoever follows a proposal
 * after that finds it on its page, and isn't told as news. */
export const NEWS_DAYS = 14

/** Something that happened to a bill that carries proposals. */
export type CarrierEvent = {
  /** Its part of the notice's place in a reader's feed, which keeps the same
   * news from being told twice. */
  id: string
  change: "posted" | "passed" | "agreed" | "law" | "inPart"
  /** The carrier's text it happened to. */
  bill: string
  /** The day it happened, by the Legislature's record. */
  day: string | null
  /** The day its text was compared with the session's other bills. */
  compared: string
  says: string
}

/** What has happened to a carrier, in the order that a later one is the news.
 * Of one that became law there is nothing to tell until its final text has been
 * compared: before that there is no saying what it kept. */
export function eventsOf(
  { name, versions, final }: Carrier,
  { ending, texts }: CarrierNow
): CarrierEvent[] {
  if (ending.how === "died") return []
  const ended = ending.how !== "undecided"
  if (final) {
    const bill = ended ? ending.bill : final.bill
    const named = `${name}, ${number(bill)},`
    const posted = texts.find(text => text.bill === final.bill)?.posted ?? null
    return [
      ending.how === "undecided"
        ? {
            id: "agreed",
            change: "agreed",
            bill,
            day: posted,
            compared: final.compared,
            says: `The House and Senate agreed on the final version of ${name}, ${number(
              bill
            )}${posted ? `, posted${on(posted)}` : ""}.`
          }
        : {
            id: "law",
            change: ending.how,
            bill,
            day: ending.date,
            compared: final.compared,
            says:
              ending.how === "law"
                ? `${capital(named)} became law${on(ending.date)}.`
                : `The Governor signed ${named}${on(
                    ending.date
                  )}, and vetoed parts of it. MAPLE hasn't checked which parts.`
          }
    ]
  }
  if (ended) return []
  const several = versions.length > 1
  return versions
    .flatMap(({ bill, branch, compared }): CarrierEvent[] => {
      const now = texts.find(text => text.bill === bill)
      const event = (
        change: "posted" | "passed",
        day: string | null | undefined,
        says: string
      ): CarrierEvent[] =>
        day
          ? [{ id: `${change}-${bill}`, change, bill, day, compared, says }]
          : []
      const its = several ? `the ${branch}'s version of ${name}` : name
      return [
        ...event(
          "posted",
          now?.posted,
          `${capital(its)}, ${number(bill)}, was posted${on(
            now?.posted ?? null
          )}.`
        ),
        ...event(
          "passed",
          now?.passed,
          `The ${branch} passed ${
            several ? "its version of " : ""
          }${name}, ${number(bill)},${on(now?.passed ?? null)}.`
        )
      ]
    })
    .sort(
      (a, b) =>
        a.day!.localeCompare(b.day!) ||
        Number(a.change === "passed") - Number(b.change === "passed")
    )
}

const daysSince = (day: string, today: string) =>
  (Date.parse(today) - Date.parse(day)) / 86_400_000

/** Whether there is still news of an event. */
export const isNews = ({ day, compared }: CarrierEvent, today: string) => {
  const age = daysSince(day && day > compared ? day : compared, today)
  return age >= 0 && age <= NEWS_DAYS
}

/** The event to tell a proposal's followers of today: the latest one of a text
 * that has it, or of the final text, which can have left it out. */
export function newsOf(
  events: readonly CarrierEvent[],
  shares: readonly Share[],
  { final }: Pick<Carrier, "final">,
  today: string
): CarrierEvent | null {
  if (shares.length === 0) return null
  const last = events
    .filter(
      ({ bill }) => final || shares.some(({ version }) => version === bill)
    )
    .pop()
  return last && isNews(last, today) ? last : null
}

/** The most dates and amounts an alert lists. */
const MOST_VALUES = 3

/** "December 15, 2030, where H.432 says December 15, 2027". */
function valuesSay(values: readonly CarriedValue[], bill: string) {
  if (values.length === 0) return ""
  const rest = values.length - MOST_VALUES
  return `Dates and amounts that differ: ${[
    ...values
      .slice(0, MOST_VALUES)
      .map(([theirs, mine]) => `${theirs}, where ${number(bill)} says ${mine}`),
    ...(rest > 0 ? [`${rest} more`] : [])
  ].join("; ")}.`
}

const WHOSE = { House: "the House's version", Senate: "the Senate's version" }

/** The text that says how much of a proposal there is to tell of: the one the
 * event happened to, or where the final one leaves it out, the one that had the
 * most of it. */
const toldOf = (
  { final }: Pick<Carrier, "final">,
  event: CarrierEvent,
  shares: readonly Share[]
) => {
  const there = shares.find(
    ({ version }) => version === (final ? final.bill : event.bill)
  )
  const [most] = [...shares].sort((a, b) => b.found / b.of - a.found / a.of)
  return { share: there ?? most, isOut: !there }
}

/** How much of a proposal the bill has, and what differs there, with the text
 * that it goes by. `read` is a proposal that was read from the carrier itself. */
export function shareSays(
  carrier: Carrier,
  event: CarrierEvent,
  shares: readonly Share[],
  read?: Pick<InsideProposal, "would" | "texts">
): Pick<CarriedItem, "says" | "differs" | "about" | "isOut"> & {
  share: Share
} {
  const { name, versions, final } = carrier
  const { share, isOut } = toldOf(carrier, event, shares)
  const { bill, version, found, of } = share
  const whole = isWhole(share)
  if (isOut) {
    const branch = versions.find(one => one.bill === version)?.branch
    return {
      share,
      isOut,
      says: `The final version of ${name} leaves this out.${
        branch
          ? ` ${capital(WHOSE[branch])}, ${number(version)}, had ${
              whole ? "it" : "part of it"
            }.`
          : ""
      }`,
      differs: "",
      about: ""
    }
  }
  return {
    share,
    isOut,
    says: whole
      ? `This is in ${name}${of > 1 ? `: all ${of} sections` : ""}.`
      : `Part of this is in ${name}: ${found} of ${of} sections.`,
    differs: bill
      ? [share.differs, valuesSay(share.values, bill)].filter(Boolean).join(" ")
      : "",
    // What one version says of it can lean on the others, which an alert doesn't
    // show. Only the final one's stands for the proposal as it ended.
    about: !read
      ? ""
      : final && read.texts[final.bill]
      ? `What the final version has: ${read.texts[final.bill].says}`
      : read.would
  }
}

/** A match, as an alert keeps it so that a person who rules it out can have
 * everyone who got the alert told. For a proposal with no bill of its own, `bill`
 * is what its page goes by. */
export const refOfMatch = (court: number, bill: string, version: string) =>
  `${court}/${bill}/${version}`

/** Where an alert comes from, and whether a person has checked it. */
export function whoFound(
  items: readonly Pick<CarriedItem, "checked" | "found" | "differs">[]
): string {
  if (items.every(({ checked }) => checked)) return "A person has checked this."
  const open = items.filter(({ checked }) => !checked)
  const [matched, read] = (["compared", "read"] as const).map(how =>
    open.some(({ found }) => found === how)
  )
  return [
    matched && read
      ? "Found by comparing the bills' texts, or by AI, which read this bill."
      : matched
      ? "Found by comparing the bills' texts."
      : "Found by AI, which read this bill.",
    open.length < items.length
      ? "Not checked by a person yet, except where it says so."
      : "Not checked by a person yet.",
    ...(matched && open.some(({ differs }) => differs)
      ? ["AI says what differs."]
      : [])
  ].join(" ")
}

type Notice = CarriedNotificationFields["notification"]
export type CarriedNews = Omit<Notice, "timestamp" | "delivered">

/** How many proposals an alert names; it counts the rest. */
export const ITEMS_SHOWN = 5

/** A proposal to tell of, with what the alert goes by. */
export type CarriedNewsItem = CarriedItem & {
  /** Its bill, for one that has its own. */
  bill: string | null
  /** How much of it is there: 1 for all. */
  part: number
  ref: string
}

/** One alert: what happened to a bill, and each proposal in it that a reader
 * follows, or that is associated with a sub-issue they follow. */
export function carriedNews(
  court: number,
  carrier: Carrier,
  event: CarrierEvent,
  all: readonly CarriedNewsItem[]
): CarriedNews {
  // Two proposals can have the same title, and then the numbers tell them apart.
  const names = countBy(all, "name")
  const items = all
    .map(item =>
      names[item.name] > 1 && item.bill
        ? { ...item, name: `${item.name} (${number(item.bill)})` }
        : item
    )
    .sort(
      (a, b) =>
        // What they follow itself comes first.
        Number(!!a.through) - Number(!!b.through) ||
        Number(a.isOut) - Number(b.isOut) ||
        // Then those with the most in it.
        b.part - a.part ||
        a.name.localeCompare(b.name)
    )
  const page = `/issues/${court}/omnibus/${carrier.key}`
  const shown = items.slice(0, ITEMS_SHOWN)
  return {
    type: "carried",
    change: event.change,
    header:
      items.length === 1
        ? items[0].name
        : `${capital(carrier.name)}: news of ${items.length} proposals`,
    path: items.length === 1 ? items[0].path : page,
    bodyText: event.says,
    court: String(court),
    billId: event.bill,
    items: shown.map(({ ref, bill, part, ...item }) => item),
    itemCount: items.length,
    morePath: page,
    who: whoFound(shown),
    // Of all of them: the rest are counted in the alert, and on the page.
    refs: items.map(({ ref }) => ref)
  }
}

/** What someone who got an alert is told once a person has ruled out a match
 * that it told of. `bill` is null for a proposal with no bill of its own. */
export function correction(
  court: number,
  { name: carrier, versions }: Pick<Carrier, "name" | "versions">,
  { version }: Pick<Check, "version">,
  bill: string | null,
  { name, path }: Pick<CarriedItem, "name" | "path">,
  ref: string
): CarriedNews {
  const branch = versions.find(one => one.bill === version)?.branch
  const whose = branch ? `${WHOSE[branch]} of` : "the final version of"
  return {
    type: "carried",
    change: "wrong",
    header: name,
    path,
    bodyText: `A correction: we told you that ${number(
      version
    )}, ${whose} ${carrier}, has all or part of ${
      bill ? number(bill) : "this proposal"
    }. That was a mistake. ${
      bill
        ? "A person has compared the two since, and they don't match."
        : "A person has read that bill since, and it isn't there."
    }`,
    court: String(court),
    billId: version,
    items: [],
    itemCount: 0,
    morePath: "",
    who: "",
    refs: [`corrects ${ref}`]
  }
}
