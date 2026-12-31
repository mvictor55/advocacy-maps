import { Change, diffWords } from "diff"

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

/** How many words in a row two texts must share, each once, to line up there. */
const ANCHOR = 3
/** Between two such places, how many words may differ before the stretch is
 * shown as taken out and written anew, which by then it was. */
const DIFFER = 200

/**
 * The words that differ between two sections, in reading order.
 *
 * A committee's rewrite can share little with a long bill, and comparing two
 * such texts word by word takes minutes. So the texts are first lined up where
 * they share three words in a row that neither has twice, and only what lies
 * between those places is compared word by word.
 */
export function wordChanges(from: string, to: string): DiffPart[] {
  const [a, b] = [from, to].map(text => text.match(/\S+\s*|^\s+/g) ?? [])
  const parts: DiffPart[] = []
  const add = (kind: DiffPart["kind"], text: string) => {
    if (!text) return
    const last = parts[parts.length - 1]
    if (last?.kind === kind) last.text += text
    else parts.push({ kind, text })
  }
  const between = (was: string, is: string) => {
    if (was === is) return add("kept", is)
    // The types at hand don't know of the limit, past which it gives nothing.
    const differ = (
      diffWords as (
        was: string,
        is: string,
        options: { maxEditLength: number }
      ) => Change[] | undefined
    )(was, is, { maxEditLength: DIFFER })
    if (differ)
      for (const { added, removed, value } of differ)
        add(added ? "added" : removed ? "removed" : "kept", value)
    else {
      add("removed", was)
      add("added", is)
    }
  }

  let [atA, atB] = [0, 0]
  for (const [i, j] of anchorsOf(a, b)) {
    // Two places can share words: "one two three" and "two three four".
    if (i < atA || j < atB) continue
    between(a.slice(atA, i).join(""), b.slice(atB, j).join(""))
    add("kept", b.slice(j, j + ANCHOR).join(""))
    atA = i + ANCHOR
    atB = j + ANCHOR
  }
  between(a.slice(atA).join(""), b.slice(atB).join(""))
  return parts
}

/** The places where two texts line up: runs of words each has once, in the
 * same order in both. The most of them that keep that order. */
function anchorsOf(a: string[], b: string[]): [number, number][] {
  const once = (words: string[]) => {
    const at = new Map<string, number>()
    for (let i = 0; i + ANCHOR <= words.length; i++) {
      const run = words
        .slice(i, i + ANCHOR)
        .map(word => word.trim())
        .join(" ")
      at.set(run, at.has(run) ? -1 : i)
    }
    return at
  }
  const inB = once(b)
  const pairs: [number, number][] = []
  for (const [run, i] of once(a)) {
    const j = inB.get(run) ?? -1
    if (i >= 0 && j >= 0) pairs.push([i, j])
  }
  pairs.sort((x, y) => x[0] - y[0])

  // The longest run of them that also rises in the second text.
  const ends: number[] = []
  const before: number[] = []
  pairs.forEach(([, j], k) => {
    let [low, high] = [0, ends.length]
    while (low < high) {
      const middle = (low + high) >> 1
      if (pairs[ends[middle]][1] < j) low = middle + 1
      else high = middle
    }
    before[k] = low > 0 ? ends[low - 1] : -1
    ends[low] = k
  })
  const kept: [number, number][] = []
  for (let k = ends[ends.length - 1] ?? -1; k >= 0; k = before[k])
    kept.push(pairs[k])
  return kept.reverse()
}
