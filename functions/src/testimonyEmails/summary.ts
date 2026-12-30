/** The one email MAPLE sends a committee before each of its hearings: the
 * public testimony on MAPLE on each bill to be heard. It is modeled on the
 * weekly update to conferees (conferenceUpdates/). */

import * as fs from "fs"
import * as handlebars from "handlebars"
import { DateTime } from "luxon"
import * as path from "path"
import { timeZone } from "../malegislature"
import type { BillPosition } from "../testimony/types"
import { billNumber } from "./letter"
import type { NoticeSubject } from "./notice"

const TEMPLATE = "../email/hearingSummaryEmail.handlebars"
const SITE = "https://mapletestimony.org"

/** The most people named under one position on one bill. The rest are a number
 * and a link to the bill's page. Oldest first, for everybody. */
export const NAMED = 50

/** The most bills named in the subject line. The email has them all. */
const IN_SUBJECT = 10

const POSITIONS: { position: BillPosition; label: string; short: string }[] = [
  { position: "endorse", label: "In support", short: "support" },
  { position: "oppose", label: "Opposed", short: "oppose" },
  { position: "neutral", label: "Neutral", short: "neutral" }
]

export type SummaryTestimony = {
  uid: string
  author: string
  position: BillPosition
  cosigns: number
}

/** A bill on the agenda, and its testimony, oldest first. */
export type SummaryBill = {
  court: number
  id: string
  title: string
  testimony: SummaryTestimony[]
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

const cosignsOf = (testimony: SummaryTestimony[]) =>
  testimony.reduce((sum, t) => sum + t.cosigns, 0)

/** "3 testimonies, 12 co-signs" */
const countOf = (testimony: SummaryTestimony[]) => {
  const cosigns = cosignsOf(testimony)
  return [
    plural(testimony.length, "testimony", "testimonies"),
    ...(cosigns ? [plural(cosigns, "co-sign", "co-signs")] : [])
  ].join(", ")
}

export type HearingSummaryEmail = {
  committee: string
  hearingLabel: string
  sentLabel: string
  noticeUrl: string
  total: string
  bills: {
    number: string
    title: string
    url: string
    count: string
    positions: {
      label: string
      count: string
      testimony: { author: string; url: string; cosigns: string }[]
      more: string
    }[]
  }[]
}

/** What the email shows. Bills keep the agenda's order. */
export function buildHearingSummary({
  committee,
  hearingAt,
  noticeUrl,
  bills,
  now
}: {
  committee: string
  hearingAt: number
  noticeUrl: string
  bills: SummaryBill[]
  now: number
}): HearingSummaryEmail {
  const day = (at: number) =>
    DateTime.fromMillis(at, { zone: timeZone }).toFormat("cccc, LLLL d, yyyy")
  return {
    committee,
    hearingLabel: day(hearingAt),
    sentLabel: day(now),
    noticeUrl,
    total: countOf(bills.flatMap(b => b.testimony)),
    bills: bills.map(({ court, id, title, testimony }) => ({
      number: billNumber(id),
      title: title.trim(),
      url: `${SITE}/bills/${court}/${id}`,
      count: countOf(testimony),
      positions: POSITIONS.flatMap(({ position, label }) => {
        const held = testimony.filter(t => t.position === position)
        if (!held.length) return []
        const more = held.length - NAMED
        return [
          {
            label,
            count: countOf(held),
            testimony: held.slice(0, NAMED).map(t => ({
              author: t.author || "Anonymous",
              url: `${SITE}/testimony/${t.uid}/${court}/${id}`,
              cosigns: t.cosigns ? plural(t.cosigns, "co-sign", "co-signs") : ""
            })),
            more: more > 0 ? `And ${more} more on the bill’s page` : ""
          }
        ]
      })
    }))
  }
}

/** The subject line. Many notices ask for the word testimony and the bill's
 * number, and some for the position, so it has them for as many as fit. */
export function hearingSummarySubject(
  bills: SummaryBill[],
  notice?: NoticeSubject
) {
  if (notice?.whole) return notice.text
  const each = bills.slice(0, IN_SUBJECT).map(({ id, testimony }) => {
    const sides = POSITIONS.flatMap(({ position, short }) => {
      const n = testimony.filter(t => t.position === position).length
      return n ? [`${n} ${short}`] : []
    })
    return `${billNumber(id)} (${sides.join(", ")})`
  })
  const more = bills.length - each.length
  const ours = `Testimony on MAPLE: ${each.join(", ")}${
    more > 0 ? ` and ${plural(more, "more bill", "more bills")}` : ""
  }`
  return notice ? `${notice.text} – ${ours}` : ours
}

let template: HandlebarsTemplateDelegate<HearingSummaryEmail> | undefined

export const renderHearingSummary = (data: HearingSummaryEmail) =>
  (template ??= handlebars.compile(
    fs.readFileSync(path.join(__dirname, TEMPLATE), "utf8")
  ))(data)

const INTRO =
  "MAPLE sends one summary before each hearing, on the bills to be heard. Everything in it is testimony posted publicly on MAPLE. Some of these authors may have written to you as well."

/** The same summary as plain text. */
export const renderHearingSummaryText = (d: HearingSummaryEmail) =>
  [
    [
      `To: ${d.committee}`,
      `Hearing: ${d.hearingLabel}`,
      `Sent: ${d.sentLabel}`
    ].join("\n"),
    "Public testimony on MAPLE before your hearing",
    INTRO,
    `In all: ${d.total}`,
    ...d.bills.map(b =>
      [
        `${b.number}: ${b.title}`,
        b.count,
        b.url,
        ...b.positions.flatMap(p => [
          "",
          `${p.label}: ${p.count}`,
          ...p.testimony.map(
            t => `- ${t.author}${t.cosigns ? ` (${t.cosigns})` : ""}: ${t.url}`
          ),
          ...(p.more ? [`${p.more}: ${b.url}`] : [])
        ])
      ].join("\n")
    ),
    "How this is compiled. Counts and positions are from testimony posted on MAPLE when this was sent. A co-sign is a person who added their name to someone else's testimony. Positions are the authors' own, not MAPLE's view.",
    `MAPLE is nonpartisan and takes no position on these or any bills. This went to the address in the hearing notice: ${d.noticeUrl}`,
    "Questions, or a reply to this email: info@mapletestimony.org."
  ].join("\n\n")
