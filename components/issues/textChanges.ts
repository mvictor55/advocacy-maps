import { diffWords } from "diff"

/**
 * What differs between the texts of two bill numbers a thread ties.
 *
 * A Massachusetts bill is a run of numbered sections ("SECTION 1.",
 * "SECTION 2."). A new draft renumbers them, so the two texts are not laid
 * side by side by number. Each section of the later text is matched to the
 * section of the earlier text it shares the most wording with, if it shares
 * enough; then it is word for word the same, changed, or new, and a section
 * of the earlier text nothing matched was left out.
 *
 * This is a mechanical reading of the two texts as MAPLE has them. It says
 * which words differ, not what the difference means, and a section that was
 * split in two or heavily rewritten can show as new.
 */
export type TextSection = {
  /** As the bill numbers it: "1", "2A". "" for text with no sections. */
  number: string
  text: string
}

/** A section opens with its number in capitals; a statute's own sections,
 * quoted inside a bill, are "Section 5." */
const SECTION = /(?:^|\s)SECTION (\d+[A-Z]*)\.(?=\s)/g

const squeeze = (text: string) => text.replace(/\s+/g, " ").trim()

/** A bill's sections, in order. What comes before the first (a title page,
 * an enacting clause) is left out. A text with no numbered section is one
 * section. */
export function sectionsOf(text: string): TextSection[] {
  const marks = Array.from(text.matchAll(SECTION))
  if (marks.length === 0) {
    const whole = squeeze(text)
    return whole ? [{ number: "", text: whole }] : []
  }
  return marks.map((mark, i) => ({
    number: mark[1],
    text: squeeze(
      text.slice(
        (mark.index ?? 0) + mark[0].length,
        marks[i + 1]?.index ?? text.length
      )
    )
  }))
}

const wordsOf = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? []

/** The runs of four words a text holds: what two sections are compared by,
 * so that shared boilerplate ("is hereby amended by") counts for little. */
function runsOf(text: string): Set<string> {
  const words = wordsOf(text)
  const runs = new Set<string>()
  for (let i = 0; i + 4 <= words.length; i++)
    runs.add(words.slice(i, i + 4).join(" "))
  // A section of three words or fewer is compared whole.
  if (runs.size === 0 && words.length > 0) runs.add(words.join(" "))
  return runs
}

/** How much of two sections' wording they share, from 0 to 1. */
const MATCH = 0.3

export type SectionChange =
  | { kind: "same" | "changed"; to: number; from: number }
  | { kind: "new"; to: number }
  | { kind: "removed"; from: number }

export type TextComparison = {
  from: TextSection[]
  to: TextSection[]
  /** The later text's sections in order, then the earlier text's sections
   * that nothing matched. Each gives its section's place in its text. */
  changes: SectionChange[]
  counts: { same: number; changed: number; added: number; removed: number }
  words: { from: number; to: number }
}

/**
 * Compares two bill texts section by section. Matching is one to one: each
 * pair of sections is scored by the share of four-word runs they have in
 * common, and pairs are taken from the best score down.
 */
export function compareTexts(fromText: string, toText: string): TextComparison {
  const from = sectionsOf(fromText)
  const to = sectionsOf(toText)
  const fromRuns = from.map(s => runsOf(s.text))
  const toRuns = to.map(s => runsOf(s.text))

  // Which earlier sections hold each run, so a later section is scored only
  // against the sections it shares something with.
  const holders = new Map<string, number[]>()
  fromRuns.forEach((runs, i) => {
    for (const run of runs) {
      const held = holders.get(run)
      if (held) held.push(i)
      else holders.set(run, [i])
    }
  })
  const pairs: { from: number; to: number; score: number }[] = []
  toRuns.forEach((runs, j) => {
    const shared = new Map<number, number>()
    for (const run of runs)
      for (const i of holders.get(run) ?? [])
        shared.set(i, (shared.get(i) ?? 0) + 1)
    for (const [i, both] of shared) {
      const score = both / (runs.size + fromRuns[i].size - both)
      if (score >= MATCH) pairs.push({ from: i, to: j, score })
    }
  })
  // Best first; level scores keep the sections' own order.
  pairs.sort((a, b) => b.score - a.score || a.to - b.to || a.from - b.from)

  const matchOf = new Map<number, number>()
  const taken = new Set<number>()
  for (const pair of pairs) {
    if (matchOf.has(pair.to) || taken.has(pair.from)) continue
    matchOf.set(pair.to, pair.from)
    taken.add(pair.from)
  }

  const changes: SectionChange[] = to.map((section, j) => {
    const i = matchOf.get(j)
    if (i === undefined) return { kind: "new", to: j }
    return {
      kind: from[i].text === section.text ? "same" : "changed",
      to: j,
      from: i
    }
  })
  from.forEach((_, i) => {
    if (!taken.has(i)) changes.push({ kind: "removed", from: i })
  })

  const count = (kind: SectionChange["kind"]) =>
    changes.filter(c => c.kind === kind).length
  const wordCount = (sections: TextSection[]) =>
    sections.reduce((n, s) => n + wordsOf(s.text).length, 0)
  return {
    from,
    to,
    changes,
    counts: {
      same: count("same"),
      changed: count("changed"),
      added: count("new"),
      removed: count("removed")
    },
    words: { from: wordCount(from), to: wordCount(to) }
  }
}

/** A stretch of a changed section: in both texts, only in the later
 * ("added") or only in the earlier ("removed"). */
export type DiffPart = { text: string; kind: "kept" | "added" | "removed" }

/** The words that differ between two sections, in reading order. */
export function wordChanges(from: string, to: string): DiffPart[] {
  return diffWords(from, to).map(part => ({
    text: part.value,
    kind: part.added ? "added" : part.removed ? "removed" : "kept"
  }))
}
