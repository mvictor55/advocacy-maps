/**
 * What two texts share, word for word. Nothing here reads meaning: two
 * passages are alike where they have the same words in the same order.
 */

/** A text's words, and where each is in it. */
export type Words = { words: string[]; at: [number, number][] }

export function wordsOf(text: string): Words {
  const words: string[] = []
  const at: [number, number][] = []
  for (const found of Array.from(
    text.toLowerCase().matchAll(/[a-z0-9]+(?:[’'][a-z]+)?/g)
  )) {
    words.push(found[0].replace("’", "'"))
    at.push([found.index ?? 0, (found.index ?? 0) + found[0].length])
  }
  return { words, at }
}

/** The words in a row that make a shared run. Fewer are found by chance. */
export const RUN = 6

/** Every run of a text's words, by the place it begins. */
export const runsOf = (words: string[]): string[] =>
  words.length < RUN
    ? []
    : Array.from({ length: words.length - RUN + 1 }, (_, i) =>
        words.slice(i, i + RUN).join(" ")
      )

/** A stretch of words: the first, and the one after the last. */
export type Stretch = [number, number]

/** The stretches of a text's words that are in another's, whose runs are
 * given. A run in `common` (every bill says "is hereby amended by adding the
 * following") joins others and does not begin a stretch by itself. */
export function sharedStretches(
  words: string[],
  others: ReadonlySet<string>,
  common: { has(run: string): boolean } = new Set<string>()
): Stretch[] {
  const stretches: (Stretch & { own?: boolean })[] = []
  let own = false
  const close = () => {
    if (stretches.length > 0 && !own) stretches.pop()
    own = false
  }
  runsOf(words).forEach((run, i) => {
    if (!others.has(run)) return
    const last = stretches[stretches.length - 1]
    if (last && i <= last[1]) last[1] = i + RUN
    else {
      close()
      stretches.push([i, i + RUN])
    }
    own ||= !common.has(run)
  })
  close()
  return stretches.map(([from, to]) => [from, to])
}

export const wordsIn = (stretches: Stretch[]) =>
  stretches.reduce((sum, [from, to]) => sum + to - from, 0)

/** The longest run of a text's words that is, unbroken, in another's too. A
 * run made only of `common` ones does not count. */
export function longestRun(
  words: string[],
  other: string[],
  common: { has(run: string): boolean } = new Set<string>()
): Stretch {
  const places = new Map<string, number[]>()
  runsOf(other).forEach((run, i) => {
    const at = places.get(run)
    if (at) at.push(i)
    else places.set(run, [i])
  })
  let best: Stretch = [0, 0]
  /** For each place in the other text where a run going on now has got to:
   * where it began, and whether any of it counts. */
  let going = new Map<number, { from: number; own: boolean }>()
  runsOf(words).forEach((run, i) => {
    const next: typeof going = new Map()
    const counts = !common.has(run)
    for (const at of places.get(run) ?? []) {
      const before = going.get(at - 1)
      const from = before?.from ?? i
      const own = counts || !!before?.own
      next.set(at, { from, own })
      if (own && i + RUN - from > best[1] - best[0]) best = [from, i + RUN]
    }
    going = next
  })
  return best
}
