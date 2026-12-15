/**
 * The legislature's terms the page explains where they appear, in the
 * wording of a bill's latest action. Each has a name and a definition in
 * the issues locale file (glossary.<id>), shown in a pop-up (Term.tsx).
 * Longer wordings come before the shorter ones they contain.
 */
const TERMS: [RegExp, string][] = [
  [/study order/i, "studyOrder"],
  [/reported favorably/i, "reportedFavorably"],
  [/ought not to pass/i, "oughtNotToPass"],
  [/ought to pass/i, "oughtToPass"],
  [/new draft/i, "newDraft"],
  [/reporting date/i, "reportingDate"],
  [/ways and means/i, "waysAndMeans"],
  [/^accompanied/i, "accompanied"]
]

export const TERM_IDS = TERMS.map(([, id]) => id)

/** A stretch of text, naming the term it is where it is one. */
export type TextPart = { text: string; term?: string }

/**
 * A sentence cut where it uses a term the page explains. A term already in
 * `seen` is left as plain text, and each term found is added to it: pass one
 * set for a whole section to explain each term once in it.
 */
export function splitTerms(text: string, seen = new Set<string>()): TextPart[] {
  const parts: TextPart[] = []
  let rest = text
  for (;;) {
    let best: { index: number; match: string; id: string } | null = null
    for (const [pattern, id] of TERMS) {
      if (seen.has(id)) continue
      const m = pattern.exec(rest)
      if (m && (!best || m.index < best.index))
        best = { index: m.index, match: m[0], id }
    }
    if (!best) break
    if (best.index > 0) parts.push({ text: rest.slice(0, best.index) })
    parts.push({ text: best.match, term: best.id })
    rest = rest.slice(best.index + best.match.length)
    seen.add(best.id)
  }
  if (rest) parts.push({ text: rest })
  return parts
}
