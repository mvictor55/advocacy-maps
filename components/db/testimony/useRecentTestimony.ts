import { usePublishedTestimonyListing } from "./usePublishedTestimonyListing"

export function useRecentTestimony(limit?: number) {
  const { items } = usePublishedTestimonyListing({})

  // Cosigns are left out: the home page quotes testimony in its author's own
  // words, and a cosign has a short note at most.
  return items.status === "success"
    ? items.result?.filter(t => !t.cosignOfId).slice(0, limit)
    : []
}
