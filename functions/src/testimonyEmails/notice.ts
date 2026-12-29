/** Where a hearing notice says to send written testimony on one bill.
 *
 * It answers only when the notice is plain about it. Anything it can't
 * account for, such as two different addresses, a deadline it can't read or a
 * phone number it would have to supply, makes the notice unclear, and MAPLE
 * then sends the committee nothing and shows the reader the notice instead.
 * Pure, so the page and the server read a notice the same way. */

import { DateTime } from "luxon"

const zone = "America/New_York"

/** Why no email can go to the committee from this notice. */
export type NoticeProblem =
  /** The text has no instructions for testimony, as when it is the topic. */
  | "noInstructions"
  /** It takes testimony but gives no email address for it. */
  | "noAddress"
  /** An address in it is broken, as by a stray space. */
  | "brokenAddress"
  /** It gives different addresses and doesn't say which is for this bill. */
  | "differentAddresses"
  /** It has an address for the other chamber's bills only. */
  | "otherChamberOnly"
  /** It asks for a phone number or a street address, which MAPLE lacks. */
  | "asksForDetails"
  /** It asks for the testimony as an attached file. */
  | "asksForAttachment"
  /** It sets a subject line MAPLE can't write. */
  | "asksForSubject"
  /** It mentions a deadline that can't be read. */
  | "deadlineUnclear"

/** A date in a notice. `at` is in milliseconds; `timed` is false when the
 * notice gives the day alone, which is taken to end at 5 p.m. */
export type NoticeDate = { at: number; timed: boolean }

/** The subject line a notice sets: words to put first, or the whole of it. */
export type NoticeSubject = { text: string; whole: boolean }

export type NoticeReading =
  | {
      clear: true
      to: string[]
      subject?: NoticeSubject
      /** When it starts to take testimony, where it says. */
      opens?: NoticeDate
      deadline?: NoticeDate
      /** It takes testimony until the committee acts on the bill. */
      untilActedOn: boolean
    }
  | { clear: false; why: NoticeProblem }

/** The notice as text, a paragraph or list item to a line. */
export const noticeText = (html: string) =>
  html
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;|\u00a0|\u202f/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/[\u200b\u200c\u200d\ufeff]/g, "")
    .split("\n")
    .map(line => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")

const ADDRESS =
  /[a-z0-9._%+&'-]+@(?:[a-z0-9-]+\.)+(?:gov|com|org|net|edu|us)\b/gi

const addressesIn = (s: string) => s.match(ADDRESS) ?? []

/** What a full stop follows without ending a sentence: an abbreviation, an
 * initial, or the number of a list item. */
const ABBREVIATED = /^\d{1,2}$|\b(?:Sen|Rep|St|Rm|Dr|Mr|Ms|Mrs|No|[A-Z])$/

/** The notice in sentences and list items, with a sentence that runs over a
 * line end put back together. */
function segmentsOf(text: string) {
  const lines: string[] = []
  for (const line of text.split("\n")) {
    const last = lines[lines.length - 1]
    const runsOn =
      last !== undefined &&
      (/^[a-z]/.test(line) ||
        /(?:,|\b(?:at|to|is|by|the|from|for|of|and|or|via|written))$/i.test(
          last
        ))
    if (runsOn) lines[lines.length - 1] = `${last} ${line}`
    else lines.push(line)
  }
  return lines.flatMap(line =>
    line
      .replace(/([.:!?])\s+(?=[A-Z“"(])/g, (gap, mark, at) =>
        mark === "." && ABBREVIATED.test(line.slice(0, at)) ? gap : `${mark}\n`
      )
      .split("\n")
      .map(s => s.trim())
      .filter(Boolean)
  )
}

const TESTIMONY = /testimony|statements in writing/i
const SUBMIT = /submi|\bsen[dt]\b|e-?mail|electronically/i
/** Sentences about something else: speaking, signing up, asking questions. */
const ELSEWHERE =
  /sign(?:ing)?[- ]?ups?\b|\bto register\b|\bregister(?:ed|ing)?\b|\bquestions?\b|\bcontact\b|inquir|in confidence|do(?:es)? not (?:have|wish)|accommodat/i
const SPOKEN = /in-person|remote|virtual|\boral\b/i
const WRITTEN = /written|writing|electronic/i

const aboutWritten = (s: string) =>
  !ELSEWHERE.test(s) && (WRITTEN.test(s) || !SPOKEN.test(s))

type Chamber = "H" | "S"
const CHAMBER =
  /\b(house|senate)(?:\s+(?:and|or|&)\s+(house|senate))?(?:\s+filed)?\s+(?:bills?|matters?)\b/gi

/** The chambers' bills a sentence names, with where it does. "House and
 * Senate bills" is every bill, so it names neither. */
const chambersIn = (s: string) =>
  [...s.matchAll(CHAMBER)]
    .filter(m => !m[2])
    .map(m => ({
      at: m.index ?? 0,
      chamber: (m[1][0].toUpperCase() === "H" ? "H" : "S") as Chamber
    }))

type Found = { addresses: string[]; chamber?: Chamber }

/** The addresses one sentence gives for testimony, apart for each chamber's
 * bills where it says so. Of "A or B" it takes A: either will do. */
function addressesOf(s: string): Found[] {
  const named = chambersIn(s)
  const matches = [...s.matchAll(ADDRESS)]
  // "For House bills, A" names the bills first; "A for House bills" after.
  const before = !!named.length && named[0].at < (matches[0].index ?? 0)
  const found: Found[] = []
  for (const [i, m] of matches.entries()) {
    const at = m.index ?? 0
    const chamber = named.length
      ? before
        ? named.filter(n => n.at < at).pop()?.chamber
        : named.find(n => n.at > at)?.chamber
      : undefined
    const group = found.find(f => f.chamber === chamber)
    if (!group) {
      found.push({ addresses: [m[0]], chamber })
      continue
    }
    const last = matches[i - 1]
    const between = s.slice((last.index ?? 0) + last[0].length, at)
    if (!/\bor\b/i.test(between)) group.addresses.push(m[0])
  }
  return found
}

const sameAddresses = (a: string[], b: string[]) => {
  const key = (l: string[]) => [...new Set(l.map(x => x.toLowerCase()))].sort()
  return key(a).join() === key(b).join()
}

const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December"
const DATE = new RegExp(
  `(?:(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\\s*,?\\s+)?(${MONTHS})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,+\\s*(\\d{4}))?`,
  "i"
)
const TIME = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s?m\b/i

const timeIn = (s: string) => {
  const m = s.match(TIME)
  if (m)
    return {
      hour: (Number(m[1]) % 12) + (m[3].toLowerCase() === "p" ? 12 : 0),
      minute: Number(m[2] ?? 0)
    }
  return /\bnoon\b/i.test(s) ? { hour: 12, minute: 0 } : undefined
}

/** The date in a phrase, or nothing where it can't be sure of one: none is
 * there, or the weekday isn't that date's. A date with no year is the one
 * nearest the hearing. */
function dateIn(s: string, hearing: DateTime): NoticeDate | undefined {
  const m = s.match(DATE)
  if (!m) return undefined
  const time = timeIn(s)
  const on = (year: number) =>
    DateTime.fromObject(
      {
        year,
        month: MONTHS.toLowerCase().split("|").indexOf(m[2].toLowerCase()) + 1,
        day: Number(m[3]),
        ...(time ?? { hour: 17 })
      },
      { zone }
    )
  const away = (d: DateTime) => Math.abs(d.diff(hearing, "days").days)
  const date = m[4]
    ? on(Number(m[4]))
    : [hearing.year - 1, hearing.year, hearing.year + 1]
        .map(on)
        .sort((a, b) => away(a) - away(b))[0]
  if (!date.isValid) return undefined
  const weekday = m[1]?.toLowerCase()
  if (
    weekday &&
    !date.setLocale("en").toFormat("cccc").toLowerCase().startsWith(weekday)
  )
    return undefined
  return { at: date.toMillis(), timed: !!time }
}

const NUMBERS = ["one", "two", "three", "four", "five", "six"]

/** "53 days from the date of the hearing", "two (2) weeks following". */
function afterHearing(s: string, hearing: DateTime): NoticeDate | undefined {
  const m = s.match(
    /(\d+|one|two|three|four|five|six)(?:\s*\(\d+\))?\s+(day|week)s?\s+(?:from|following|after)\b[^.]*\bhearing/i
  )
  if (!m) return undefined
  const n = Number(m[1]) || NUMBERS.indexOf(m[1].toLowerCase()) + 1
  const date = hearing
    .plus(m[2].toLowerCase() === "week" ? { weeks: n } : { days: n })
    .set({ hour: 17, minute: 0 })
  return { at: date.toMillis(), timed: false }
}

const ACTED_ON =
  /until [^.]*\b(?:is|are) acted (?:up)?on|up until such [^.]*acted/i
const DEADLINE =
  /\bdeadline\b|\buntil\b|\b(?:no|not) later than\b|\bsubmit(?:ted)? (?:it |them )?by (?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|no|the|january|february|march|april|may|june|july|august|september|october|november|december|\d)/i

type Deadlines = {
  opens?: NoticeDate
  deadline?: NoticeDate
  untilActedOn: boolean
  unclear: boolean
}

function deadlinesOf(
  segments: string[],
  given: Set<string>,
  chamber: Chamber,
  hearing: DateTime
): Deadlines {
  const out: Deadlines = { untilActedOn: false, unclear: false }
  segments.forEach((s, i) => {
    const follows = given.has(segments[i - 1]) && /^please submit/i.test(s)
    if (!follows && !TESTIMONY.test(s)) return
    if (ACTED_ON.test(s)) {
      if (aboutWritten(s)) out.untilActedOn = true
      return
    }
    if (!DEADLINE.test(s) || !aboutWritten(s)) return
    // Why there is a deadline, not when it is.
    if (/time to review all testimony/i.test(s) && !DATE.test(s)) return
    const named = chambersIn(s)
    if (named.length && !named.some(n => n.chamber === chamber)) return
    const [first, ...rest] = s.split(/\buntil\b/i)
    const last = rest.join(" ")
    const closes =
      dateIn(last || s, hearing) ?? afterHearing(last || s, hearing)
    if (!closes) return void (out.unclear = true)
    // "from 10 AM on Monday, May 4 until 5 PM Friday, May 8"
    if (last && /\bfrom\b/i.test(first)) {
      const from = first.slice(first.search(/\bfrom\b/i))
      const day = DateTime.fromMillis(closes.at, { zone })
      const time = timeIn(from)
      const opens =
        dateIn(from, hearing) ??
        (time && { at: day.set(time).toMillis(), timed: true })
      if (!opens) return void (out.unclear = true)
      out.opens = opens
    }
    if (!out.deadline || closes.at < out.deadline.at) out.deadline = closes
  })
  return out
}

/** Whether a sentence asks for something to go in or with the testimony. */
const ASKS = /\b(?:include|provide|indicate|use|put|send it|attach)/i
const DETAILS =
  /(?:tele)?phone(?: number)?|(?:mailing|street|home) address|\bname, address\b/i
const ATTACHMENT =
  /\b(?:as an?|via(?: email)?) attachment|\bemail attachment|document title|\battach(?:ed)?\b[^.]*\b(?:pdf|word|document|file)\b/i

/** What the notice asks of an email that MAPLE can't meet. */
function unmet(segments: string[]): NoticeProblem | undefined {
  let listing = false
  for (const s of segments) {
    const written = aboutWritten(s)
    // A numbered or lettered list under "provide the committee with the
    // following:" asks for each thing on it.
    const item = /^(?:\(?\w{1,2}[.)]|[•·-])\s/.test(s)
    if (listing && !item) listing = false
    if (listing && DETAILS.test(s)) return "asksForDetails"
    if (!written) continue
    const asks = ASKS.test(s)
    if (ATTACHMENT.test(s)) return "asksForAttachment"
    if (asks && DETAILS.test(s) && !/^(?:tele)?phone/i.test(s))
      return "asksForDetails"
    if (asks && /:$/.test(s) && (TESTIMONY.test(s) || /subject line/i.test(s)))
      listing = true
  }
  return undefined
}

const TESTIMONY_ALONE = /^testimony$/i

/** The subject line the notice sets, for a bill whose number reads `bill`.
 * MAPLE's own subject has the word testimony, the position and the bill
 * number, so a notice that asks for those alone sets nothing. */
function subjectOf(
  segments: string[],
  bill: string
): { subject?: NoticeSubject; unmet?: boolean } {
  let subject: NoticeSubject | undefined
  for (const s of segments) {
    if (!/subject line/i.test(s) || ELSEWHERE.test(s)) continue
    if (
      /\b(?:name|date|topic|title|organization)\b[^.,;]*\bin the (?:e-?mail )?subject line/i.test(
        s
      )
    )
      return { unmet: true }
    for (const [, quoted] of s.matchAll(/[“"]([^”"]+)[”"]/g)) {
      const text = quoted
        .replace(/[[(][^\])]*\bbill\b[^\])]*[\])]/gi, bill)
        .trim()
      if (TESTIMONY_ALONE.test(text)) continue
      // Something still to fill in, or a choice MAPLE would be making.
      if (/[[\]]|\/oppose|_{2,}|#/i.test(text)) return { unmet: true }
      if (subject && subject.text !== text) return { unmet: true }
      subject = {
        text,
        whole: /\buse the subject line\b/i.test(s)
      }
    }
  }
  return { subject }
}

/** Reads what `notice` says about emailing written testimony on `billId`.
 * `hearingAt` is when the hearing starts, in milliseconds. */
export function readHearingNotice(
  notice: string,
  {
    billId,
    bill,
    hearingAt
  }: { billId: string; bill: string; hearingAt: number }
): NoticeReading {
  const no = (why: NoticeProblem) => ({ clear: false, why } as const)
  const text = noticeText(notice)
  const segments = segmentsOf(text)
  const chamber: Chamber = /^S/i.test(billId) ? "S" : "H"
  const hearing = DateTime.fromMillis(hearingAt, { zone })

  const found: Found[] = []
  const given = new Set<string>()
  segments.forEach((s, i) => {
    const asksFor = TESTIMONY.test(s) && SUBMIT.test(s) && aboutWritten(s)
    if (!asksFor) return
    if (addressesIn(s).length) {
      given.add(s)
      found.push(...addressesOf(s))
    } else if (/:$/.test(s)) {
      // "... to the following:", then an address or a labeled one a line.
      const listed: string[] = []
      for (const next of segments.slice(i + 1)) {
        const [address] = addressesIn(next)
        if (!address && /^(?:e-?mail|mail):?$/i.test(next)) continue
        if (!address || next.length > address.length + 40) break
        listed.push(address)
      }
      if (listed.length) {
        given.add(s)
        found.push({ addresses: listed, chamber: chambersIn(s)[0]?.chamber })
      }
    }
  })

  // "James.Eldridge@masenate .gov": an address nobody can be sure of.
  const broken = segments.some(
    s =>
      TESTIMONY.test(s) &&
      aboutWritten(s) &&
      (s.match(/@/g) ?? []).length > addressesIn(s).length
  )
  if (broken) return no("brokenAddress")
  if (!found.length)
    return no(
      segments.some(s => TESTIMONY.test(s) && SUBMIT.test(s))
        ? "noAddress"
        : "noInstructions"
    )

  const scoped = found.filter(f => f.chamber)
  const forBill = scoped.length
    ? found.filter(f => !f.chamber || f.chamber === chamber)
    : found
  if (!forBill.length) return no("otherChamberOnly")
  if (forBill.some(f => !sameAddresses(f.addresses, forBill[0].addresses)))
    return no("differentAddresses")

  const cannot = unmet(segments)
  if (cannot) return no(cannot)
  const { subject, unmet: subjectUnmet } = subjectOf(segments, bill)
  if (subjectUnmet) return no("asksForSubject")

  const { opens, deadline, untilActedOn, unclear } = deadlinesOf(
    segments,
    given,
    chamber,
    hearing
  )
  if (unclear) return no("deadlineUnclear")

  return {
    clear: true,
    to: [
      ...new Map(forBill[0].addresses.map(a => [a.toLowerCase(), a])).values()
    ],
    ...(subject && { subject }),
    ...(opens && { opens }),
    ...(deadline && { deadline }),
    untilActedOn
  }
}
