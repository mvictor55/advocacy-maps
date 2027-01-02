import {
  Change,
  changesOf,
  Law,
  sameLaw,
  struckAndAdded
} from "../omnibus/changes"
import {
  innerLaw,
  isSkipped,
  MATCHES_FROM,
  ownSections,
  withoutNumber,
  wordsOf
} from "../omnibus/pieces"
import type { BillSection } from "../omnibus/text"
import { tokensOf, valueOf } from "../omnibus/values"
import {
  countWords,
  likeness,
  mostAlike,
  numbered,
  SAME_FROM,
  sharedInOrder
} from "../proposals/likeness"
import { Part, partsOf, SECTION_OF_BILL } from "./text"

/**
 * Which amendment added each section of a bill, by fixed rules.
 *
 * 1. A section of the version that passed is set beside the committee's draft.
 *    One that is there, apart from how it names the law it changes and its line
 *    numbers, which the clerk rewrites, was in the draft. Any other was added in
 *    debate, or changed.
 * 2. It matches a section that an amendment writes by the rule that compares
 *    bills (omnibus/pieces.ts): the same law, and at least 80% of the words
 *    struck and added the same.
 * 3. An amendment can also edit a few words of a section. For those it is the
 *    words that changed, from the draft to the version that passed, that are set
 *    beside the ones it strikes and adds.
 */

/** A section, of a bill or of an amendment, ready to compare. */
export type Unit = {
  label: string
  text: string
  change: Change | null
  /** The budget line it changes: "7008-1116". */
  item: string | null
  /** Where its words go: after which, and which time those appear. */
  where: { after: string; time: string }[]
  /** What tells it from any other: its law, what it strikes and adds, where. */
  key: string
  words: Int32Array
  counts: Map<number, number>
  /** Whether it only says when others take effect, or borrows money. */
  isSkipped: boolean
}

const plain = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9½¼¾]+/g) ?? []).join(" ")
const ITEM = /\bitems? (\d{4}-\d{4})\b/i
/** "after the word “Middleton”, the second time it appears": where words go in
 * a line of the budget. */
const WHERE =
  /\b(?:after|before)(?:,? in lines? [^“"]{1,40})? the (?:words?|figures?|numbers?|definitions?|items?)\b[^“":;]{0,30}[“"]([^”"]{1,300})[”"](?:,? the (\w+) time (?:it|they) appears?)?/gi
/** The bill's own sections, which are numbered again: "Sections 63, 64 and 72
 * shall take effect". */
const OWN_SECTIONS =
  /\bsections? (?:\d+[A-Z]*(?: ?\d\/\d)?|[XYZ_]+)(?:(?:,? (?:and|to|or)|,) (?:\d+[A-Z]*(?: ?\d\/\d)?|[XYZ_]+))*(?![\w/])(?! of (?:said )?chapter)/gi
const LINES = /,? in lines? \d+(?:(?:,? (?:and|to)|,) \d+)*(?:, inclusive)?,?/gi

/** A section of a text, made ready. */
function unit(
  label: string,
  text: string,
  change: Change | null,
  ids: Map<string, number>
): Unit {
  const words = numbered(wordsOf(tokensOf(change ? change.words : text)), ids)
  const item = ITEM.exec(text.slice(0, 200))?.[1] ?? null
  const where = Array.from(
    text.slice(0, 900).matchAll(WHERE),
    ([, after, time]) => ({
      after: plain(after),
      time: time?.toLowerCase() ?? ""
    })
  )
  const key = change
    ? JSON.stringify([
        change.law,
        item,
        plain(change.words),
        plain(change.struck),
        plain(change.strikes.replace(LINES, " ")),
        where
      ])
    : plain(text.replace(OWN_SECTIONS, "section"))
  return {
    label,
    text,
    change,
    item,
    where,
    key,
    words,
    counts: countWords(words),
    isSkipped: !change && isSkipped(text)
  }
}

/** Reads sections in order, as "said chapter" goes by the ones before. */
export function unitsOf(
  sections: readonly BillSection[],
  ids: Map<string, number>,
  said: Law | null = null
): Unit[] {
  const changes = changesOf([...sections], said)
  return sections.map(({ number, paragraphs }, i) =>
    unit(number, paragraphs.join("\n"), changes[i], ids)
  )
}

const CHAPTER = /^["“]?CHAPTER (\d+[A-Z]*)\b/m

/** What to call each part of a section that has several: a new chapter,
 * "112B", or one of the law's own sections, "3C". One for each of its
 * innerUnits. */
function partNames({ text }: Unit): string[] {
  const paragraphs = text.split("\n")
  const own = ownSections({ paragraphs })
  const chapters = text.match(new RegExp(CHAPTER, "gm")) ?? []
  if (chapters.length < 2) return own.map(({ number }) => number)
  let chapter = CHAPTER.exec(text)?.[1] ?? ""
  return own.map(({ paragraphs }) => {
    const name = chapter
    // The next chapter's heading comes after the last section before it.
    chapter = CHAPTER.exec(paragraphs.join("\n"))?.[1] ?? chapter
    return name
  })
}

const LINE = /^["“]?(\d{4}-\d{4})\b/
/** The lines of a budget, by number. */
function budgetLines({ text }: Unit): Map<string, string> {
  const lines = new Map<string, string>()
  let at: string | null = null
  for (const paragraph of text.split("\n")) {
    at = LINE.exec(paragraph)?.[1] ?? at
    if (at) lines.set(at, `${lines.get(at) ?? ""}\n${paragraph}`.trim())
  }
  return lines
}

/** The law's own sections that a section writes, where there are several: a
 * bill can put those of two amendments in one. */
export const innerUnits = (
  { label, text, change }: Unit,
  ids: Map<string, number>
): Unit[] =>
  ownSections({ paragraphs: text.split("\n") }).map(
    ({ number, paragraphs }) => {
      const own = paragraphs.join("\n")
      const inner = change && {
        law: innerLaw(change.law, number),
        words: withoutNumber(own),
        struck: "",
        strikes: ""
      }
      return unit(label, own, inner, ids)
    }
  )

/** The most words that don't tell two sections apart, as "and such funds shall
 * be made available until June 30, 2026" doesn't. */
const FEW_WORDS = 20

/** Whether two sections put their words in the same place, as far as they say
 * so. One can give more of the words that come before. */
const samePlace = (a: Unit, b: Unit) =>
  a.where.length === 0 ||
  b.where.length === 0 ||
  a.where.some(x =>
    b.where.some(y =>
      ` ${x.after}`.endsWith(` ${y.after}`) ||
      ` ${y.after}`.endsWith(` ${x.after}`)
        ? !x.time || !y.time || x.time === y.time
        : false
    )
  )

/** Whether two sections that change nothing but figures strike the same: "June
 * 30, 2026" is the same as its year. */
function sameStruck(a: Unit, b: Unit): boolean {
  const [x, y] = [a, b].map(({ change }) =>
    allWords(change?.struck ?? "").join(" ")
  )
  return ` ${x}`.endsWith(` ${y}`) || ` ${y}`.endsWith(` ${x}`)
}
const onlyFigures = ({ change }: Unit) =>
  !!change &&
  change.words.length > 0 &&
  tokensOf(change.words).every(token => "value" in token)

/** How much of two sections is the same: 0 where they change different laws, or
 * different lines of a budget. One that only says when others take effect has
 * hardly a word of its own, so it is the same or it isn't. */
export function sameness(a: Unit, b: Unit, from: number): number {
  if (a.isSkipped || b.isSkipped) return a.key === b.key ? 1 : 0
  if (!!a.change !== !!b.change || a.item !== b.item) return 0
  if (a.change && b.change && !sameLaw(a.change.law, b.change.law)) return 0
  if (a.key === b.key) return 1
  if (Math.min(a.words.length, b.words.length) <= FEW_WORDS) {
    if (!samePlace(a, b)) return 0
    if (onlyFigures(a) && onlyFigures(b) && !sameStruck(a, b)) return 0
  }
  const length = a.words.length + b.words.length
  // Two that only repeal have the same key, or are not the same.
  if (length === 0 || mostAlike(a.counts, b.counts, length) < from) return 0
  const score = likeness(a.words, b.words)
  return score < from ? 0 : score
}

/** Words put in, and words taken out: how often each. */
type Bag = Map<string, number>
const bagOf = (words: readonly string[], sign = 1, bag: Bag = new Map()) => {
  for (const word of words) bag.set(word, (bag.get(word) ?? 0) + sign)
  return bag
}
/** Every word, with values as what they come to. An edit can change a figure
 * and nothing else. */
const allWords = (text: string) =>
  tokensOf(text).map(token =>
    "value" in token ? valueOf(token.value) : token.word
  )

/** The words that changed from one text to another. */
export const changed = (before: string, after: string): Bag =>
  bagOf(allWords(before), -1, bagOf(allWords(after)))

/** An edit that an amendment makes to a section. */
export type Edit = {
  section: string | null
  /** The words it puts in and takes out. */
  bag: Bag
  /** Whether it also strikes a part by its name, without giving the words. */
  byName: boolean
  /** What it adds, in order. */
  adds: string
  /** The line of the budget it changes: "in section 2, in item 7004-0092". */
  item: string | null
}

function editOf({ section, text }: { section: string | null; text: string }) {
  // What is moved comes after who moves it.
  const from = text.search(
    /\b(?:striking|deleting|removing|replacing|inserting|adding|substituting)\b/i
  )
  const body = from < 0 ? "" : `by ${text.slice(from)}`
  const { words, struck, strikes } = struckAndAdded(body)
  const bag = bagOf(allWords(struck), -2, bagOf(allWords(words)))
  return {
    section,
    bag,
    byName:
      !!strikes ||
      /\b(?:striking(?: out)?|deleting|replacing) (?:the )?(?:\w+ )?(?:sub)?(?:section|paragraph|clause|sentence|definition|item)s?\b/i.test(
        text
      ),
    // The words struck come first, as the text has them.
    adds: words.slice(struck.length).trim(),
    item: ITEM.exec(text.slice(0, 400))?.[1] ?? null
  }
}

/** Every one of the law's own sections that some sections write. */
const partsIn = (units: readonly Unit[], ids: Map<string, number>) =>
  units.flatMap(one => {
    const own = innerUnits(one, ids)
    return own.length > 0 ? own : [one]
  })

/** What an amendment asks for, ready to compare. */
export type ReadyAmendment = {
  number: string
  /** The sections of the bill that it writes, */
  units: Unit[]
  /** each of the law's own sections in them, */
  inner: Unit[]
  /** and its edits of other sections. */
  edits: Edit[]
}

const plainLabel = (label: string) => label.replace(/ /g, "")

/** The law that "said chapter" means where a part of an amendment goes: the one
 * named last in the draft, up to the section it goes after. */
function saidAt({ says, sections }: Part, draft: readonly Unit[]): Law | null {
  // The last one it names is where these sections go.
  const named = says.match(new RegExp(SECTION_OF_BILL, "gi"))?.pop() ?? ""
  const after =
    SECTION_OF_BILL.exec(named)?.[1] ??
    /^\d+/.exec(sections[0]?.label ?? "")?.[0]
  const at = draft.findIndex(
    ({ label }) => after && plainLabel(label) === plainLabel(after)
  )
  for (let i = at; i >= 0; i--) {
    const law = draft[i].change?.law
    if (law) return law
  }
  return null
}

/** Reads an amendment, for a draft of the bill it was filed to. */
export function readyAmendment(
  { number, text }: { number: string; text: string },
  draft: readonly Unit[],
  ids: Map<string, number>
): ReadyAmendment {
  const parts = partsOf(text)
  const units = parts.flatMap(part =>
    unitsOf(
      part.sections.map(({ label, text }) => ({
        number: label,
        paragraphs: text.split("\n")
      })),
      ids,
      saidAt(part, draft)
    )
  )
  const edits = parts.flatMap(({ edits }) => (edits ? [editOf(edits)] : []))
  return {
    number,
    units,
    inner: [
      ...partsIn(units, ids),
      // "in section 40 1/4, by adding the following section:- Section 2Q."
      ...edits.flatMap(({ section, adds }) =>
        /^["“]?Section \d/.test(adds)
          ? [unit(section ?? "", withoutNumber(adds), null, ids)]
          : []
      )
    ],
    edits
  }
}

const size = (bag: Bag) =>
  Array.from(bag.values()).reduce((sum, n) => sum + Math.abs(n), 0)

/** How much of two changes is the same: twice the words they share, divided by
 * the words of both. */
export function sameEdit(made: Bag, asked: Edit): number {
  const only = (bag: Bag) =>
    asked.byName
      ? new Map(Array.from(bag).filter(([, times]) => times > 0))
      : bag
  const [a, b] = [only(made), only(asked.bag)]
  let shared = 0
  for (const [word, times] of b) {
    const other = a.get(word) ?? 0
    if (times > 0 === other > 0)
      shared += Math.min(Math.abs(times), Math.abs(other))
  }
  const all = size(a) + size(b)
  return all === 0 ? 0 : (2 * shared) / all
}

/** How a section of the version that passed stands to the draft. */
export type Came = {
  /** "draft" where the committee's draft has it, and "corrected" where no more
   * than a few words of it differ, and no figure: the clerk corrects the text
   * too. */
  how: "draft" | "corrected" | "new" | "changed"
  /** The draft's section that it was. */
  was: Unit | null
}

/** The least of two sections' words that are the same for one to be the other,
 * changed. */
const SAME_SECTION = 0.5
/** A long one can have been added to until it is most of it new: then it is
 * the draft's section where it has nearly all of that. */
const KEPT = { of: 0.9, words: 300 }

function asChanged(one: Unit, other: Unit): number {
  const score = sameness(one, other, SAME_SECTION)
  if (score > 0) return score
  const [long, short] = [one.words.length, other.words.length]
  return short >= KEPT.words &&
    long > short &&
    !one.change === !other.change &&
    sharedInOrder(one.words, other.words) >= KEPT.of * short
    ? SAME_SECTION
    : 0
}

/** Sets a version that passed beside the draft it came from. */
export function setBeside(
  draft: readonly Unit[],
  passed: readonly Unit[]
): Came[] {
  const left = new Set(draft)
  const was = new Map<Unit, Unit>()
  const keep = (one: Unit, other: Unit | undefined) => {
    if (!other) return
    was.set(one, other)
    left.delete(other)
  }
  // The ones that are the same first, by their own number where two are.
  for (const one of passed) {
    const same = Array.from(left).filter(({ key }) => key === one.key)
    keep(one, same.find(({ label }) => label === one.label) ?? same[0])
  }
  const same = new Set(was.keys())
  const close = passed
    .filter(one => !was.has(one))
    .flatMap(one =>
      Array.from(left).map(other => ({
        one,
        other,
        score: asChanged(one, other)
      }))
    )
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.one.label === b.other.label) -
          Number(a.one.label === a.other.label)
    )
  for (const { one, other } of close)
    if (!was.has(one) && left.has(other)) keep(one, other)
  return passed.map(one => {
    const before = was.get(one) ?? null
    return {
      how: same.has(one)
        ? "draft"
        : !before
        ? "new"
        : isCorrected(one, before)
        ? "corrected"
        : "changed",
      was: before
    }
  })
}

const isCorrected = (one: Unit, before: Unit) =>
  likeness(one.words, before.words) >= SAME_FROM &&
  sameFigures(one.text, before.text)

/** Every number in a text, but for those of sections and lines, which the clerk
 * numbers again. */
const figuresOf = (text: string) =>
  (
    text
      .replace(OWN_SECTIONS, " ")
      .replace(LINES, " ")
      .replace(/\b(?:sub)?(?:sections?|chapters?) \d+\w*/gi, " ")
      .match(/\d+(?:[,.]\d+)*/g) ?? []
  )
    .sort()
    .join(" ")
const sameFigures = (a: string, b: string) => figuresOf(a) === figuresOf(b)

/** How closely the amendment's edits of a section match what changed in it. */
function editsMatch(
  section: Unit,
  before: Unit,
  { edits }: ReadyAmendment
): number {
  const own = edits.filter(
    ({ section }) => section && plainLabel(section) === plainLabel(before.label)
  )
  if (own.length === 0) return 0
  const bag: Bag = new Map()
  for (const edit of own)
    for (const [word, times] of edit.bag)
      bag.set(word, (bag.get(word) ?? 0) + times)
  return sameEdit(changed(before.text, section.text), {
    section: before.label,
    bag,
    byName: own.some(({ byName }) => byName),
    adds: "",
    item: null
  })
}

/** An amendment that a section matches, and how closely. */
export type Match = { number: string; score: number }

/** The amendment closest to a section that debate added or changed, from a
 * score up. Of two that are as close, the one that matches more of the bill:
 * `often` counts that. */
export function closestTo(
  section: Unit,
  before: Unit | null,
  amendments: readonly ReadyAmendment[],
  from = MATCHES_FROM,
  often: ReadonlyMap<string, number> = new Map()
): Match | null {
  let best: Match | null = null
  for (const one of amendments) {
    const at = Math.max(from, best?.score ?? 0)
    const score = Math.max(
      0,
      ...one.units.map(unit => sameness(section, unit, at)),
      before ? editsMatch(section, before, one) : 0
    )
    if (score < at) continue
    if (
      !best ||
      score > best.score ||
      (often.get(one.number) ?? 0) > (often.get(best.number) ?? 0)
    )
      best = { number: one.number, score }
  }
  return best
}

/** Where a section of the version that passed came from. */
export type Traced = {
  section: Unit
  how: Came["how"]
  was: string | null
  /** The amendment it closely matches. Several where the section has more than
   * one of the law's own, and each closely matches one. */
  by: string[]
  /** The closest, where none is close enough. */
  closest: Match | null
  /** Each part of a section that has several, by its name, where debate changed
   * only some of them or more than one amendment wrote them: one of the law's
   * own sections, a chapter, or a line of the budget. */
  parts: Record<string, { how: "draft" | "new" | "changed"; by: string[] }>
}

/** Traces each section of a version that passed to the draft, or to one of the
 * amendments. */
export function trace(
  draft: readonly Unit[],
  passed: readonly Unit[],
  amendments: readonly ReadyAmendment[],
  ids: Map<string, number>
): Traced[] {
  const came = setBeside(draft, passed)
  const inner = amendments.map(one => ({ ...one, units: one.inner, edits: [] }))
  const old: ReadyAmendment = {
    number: "",
    units: partsIn(draft, ids),
    inner: [],
    edits: []
  }
  const often = new Map<string, number>()
  const find = (from: number) =>
    passed.map((section, i) =>
      came[i].how === "draft"
        ? null
        : closestTo(section, came[i].was, amendments, from, often)
    )
  for (const match of find(MATCHES_FROM))
    if (match) often.set(match.number, (often.get(match.number) ?? 0) + 1)
  const matches = find(MATCHES_FROM)

  /** Where each part of a section came from. */
  const partsFrom = (section: Unit, was: Unit | null): Traced["parts"] => {
    const parts: Traced["parts"] = {}
    const names = partNames(section)
    innerUnits(section, ids).forEach((part, i) => {
      const number =
        closestTo(part, null, [old], SAME_FROM) !== null
          ? null
          : (
              closestTo(part, null, inner, MATCHES_FROM, often) ??
              closestTo(
                { ...part, change: null },
                null,
                inner,
                MATCHES_FROM,
                often
              )
            )?.number
      const how =
        number === null
          ? "draft"
          : was && closestTo(part, null, [old], SAME_SECTION)
          ? "changed"
          : "new"
      const by = number ? [number] : []
      const same = parts[names[i]]
      // A chapter's sections are one part. It is an amendment's where each is.
      parts[names[i]] = !same
        ? { how, by }
        : {
            how: same.how === how ? how : "changed",
            by: same.by.join() === by.join() ? by : []
          }
    })
    if (names.length > 0) return parts
    const before = was ? budgetLines(was) : new Map<string, string>()
    for (const [item, text] of budgetLines(section)) {
      const old = before.get(item)
      if (old !== undefined && plain(old) === plain(text)) {
        parts[item] = { how: "draft", by: [] }
        continue
      }
      const made = changed(old ?? "", text)
      const by = amendments
        .map(({ number, edits }) => ({
          number,
          score: Math.max(
            0,
            ...edits
              .filter(edit =>
                old === undefined
                  ? edit.adds.includes(item)
                  : edit.item === item
              )
              .map(edit => sameEdit(made, edit))
          )
        }))
        .filter(({ score }) => score >= MATCHES_FROM)
        .sort((a, b) => b.score - a.score)
        .slice(0, 1)
        .map(({ number }) => number)
      parts[item] = { how: old === undefined ? "new" : "changed", by }
    }
    return parts
  }

  return passed.map((section, i) => {
    const { how, was } = came[i]
    const match = matches[i]
    const found: Traced = {
      section,
      how,
      was: was?.label ?? null,
      by: match ? [match.number] : [],
      closest: null,
      parts: {}
    }
    if (how === "draft" || (how === "new" && match)) return found
    const parts = partsFrom(section, was)
    const several = Object.values(parts)
    if (match) {
      // What one amendment changed, it changed in each part.
      for (const part of several)
        if (part.how !== "draft") part.by = [match.number]
      return { ...found, parts }
    }
    if (how === "corrected") return found
    if (
      several.length > 1 &&
      several.every(({ how, by }) => how === "draft" || by.length > 0)
    )
      return {
        ...found,
        by: Array.from(new Set(several.flatMap(({ by }) => by))),
        parts
      }
    return {
      ...found,
      closest: closestTo(section, was, amendments, CLOSER_FROM, often),
      parts
    }
  })
}

/** The least that is worth telling a person who checks the rule. */
const CLOSER_FROM = 0.5

/** Words that every earmark has: "; provided further, that not less than
 * $50,000 shall be expended to the town of Boxford for". What is left says
 * what it is for. */
const STOCK = new Set(
  "provided further that not less than shall be expended to the for of in and a an or by as city town purpose purposes including but limited"
    .split(" ")
    .concat("#")
)
const MOST_ALIKE_WORDS = 3

/** A text's clauses, apart at ";" and at the end of a sentence, each without
 * its stock words. */
export function clausesOf(
  text: string,
  ids: Map<string, number>
): { words: Int32Array; counts: Map<number, number> }[] {
  return text
    .split(/;|\.(?=\s|["”]|$)|\n/)
    .map(clause => wordsOf(tokensOf(clause)).filter(word => !STOCK.has(word)))
    .filter(words => words.length >= MOST_ALIKE_WORDS)
    .map(own => {
      const words = numbered(own, ids)
      return { words, counts: countWords(words) }
    })
}
type Clause = ReturnType<typeof clausesOf>[number]

const hasClause = (among: readonly Clause[], { words, counts }: Clause) =>
  among.some(other => {
    const length = words.length + other.words.length
    return (
      mostAlike(counts, other.counts, length) >= MATCHES_FROM &&
      likeness(words, other.words) >= MATCHES_FROM
    )
  })

/**
 * How much of an amendment's wording is in the version that passed, from 0 to
 * 1, by its words. The House lists a member's amendment under a consolidated
 * one whether or not its text has the wording. A section that it writes is
 * there where one added or changed in debate is at least 80% the same; what it
 * adds to a section is looked for clause by clause; and a change of a figure or
 * a few words is there where the consolidated amendment makes the same one.
 * Null where it asks for nothing that can be looked for.
 */
export function wordingIn(
  amendment: ReadyAmendment,
  traced: readonly Traced[],
  adopted: readonly ReadyAmendment[],
  ids: Map<string, number>
): number | null {
  const debated = traced.filter(({ how }) => how !== "draft")
  const added = debated.map(({ section }) => section)
  const inner = partsIn(added, ids)
  let [all, there] = [0, 0]
  const count = (words: number, is: boolean) => {
    all += words
    if (is) there += words
  }
  for (const one of partsIn(amendment.units, ids)) {
    if (one.isSkipped) continue
    const is = [...added, ...inner].some(
      other => sameness(one, other, MATCHES_FROM) > 0
    )
    count(Math.max(one.words.length, 1), is)
  }
  let clauses: Clause[] | null = null
  for (const edit of amendment.edits) {
    const alike = adopted.some(({ edits }) =>
      edits.some(
        other =>
          (!edit.section ||
            !other.section ||
            plainLabel(edit.section) === plainLabel(other.section)) &&
          sameEdit(other.bag, edit) >= MATCHES_FROM
      )
    )
    const own = clausesOf(edit.adds, ids)
    if (alike || own.length === 0) {
      if (size(edit.bag) > 0) count(Math.max(size(edit.bag), 1), alike)
      continue
    }
    clauses ??= added.flatMap(({ text }) => clausesOf(text, ids))
    for (const clause of own)
      count(clause.words.length, hasClause(clauses, clause))
  }
  return all === 0 ? null : there / all
}
