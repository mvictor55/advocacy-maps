/** The counts a bill in the search index carries. */
type IndexedCounts = { testimonyCount?: number; cosignCount?: number }

/**
 * A search result's testimony and co-signs, apart. The index's
 * `testimonyCount` adds the two, for the sort that ranks bills by both
 * (functions/src/bills/search.ts); a reader is shown each by name. An index
 * built before co-signs were counted has none.
 */
export const countsIn = ({
  testimonyCount = 0,
  cosignCount = 0
}: IndexedCounts) => ({
  testimony: Math.max(0, testimonyCount - cosignCount),
  cosigns: cosignCount
})
