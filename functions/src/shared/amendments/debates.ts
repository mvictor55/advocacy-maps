/** A version of a bill that passed a chamber, and the number that its amendments
 * were filed to there. */
export type Debate = {
  draft: string
  passed: string
  branch: "House" | "Senate"
  /** Compared only for which of the amendments that a consolidated one lists
   * have their wording in it: no page shows where its sections came from. */
  onlyWording?: true
}

/** The ones whose sections were traced to the amendments (`yarn amendments
 * save`), by session. */
export const DEBATES: Readonly<Record<number, readonly Debate[]>> = {
  194: [
    { draft: "H5562", passed: "H5576", branch: "House" },
    { draft: "S3178", passed: "S3228", branch: "Senate" },
    { draft: "H4601", passed: "H4615", branch: "House" },
    { draft: "S2655", passed: "S2670", branch: "Senate" },
    { draft: "H5699", passed: "H5700", branch: "House", onlyWording: true }
  ]
}
