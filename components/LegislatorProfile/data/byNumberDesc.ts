/** Bill numbers, newest filing first: "H4302" before "H1204". */
export function byNumberDesc(a: string, b: string): number {
  const n = (id: string) => Number(/(\d+)$/.exec(id)?.[1] ?? 0)
  return n(b) - n(a) || b.localeCompare(a)
}
