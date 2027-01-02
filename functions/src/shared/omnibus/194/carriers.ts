import type { Carrier } from "../types"

/** The bills of the session whose texts have been compared with all the others'
 * (scripts/omnibus), the latest first. */
export const carriers: readonly Carrier[] = [
  {
    court: 194,
    key: "economic-development",
    name: "the economic development bill",
    versions: [
      { bill: "H5576", branch: "House", compared: "2027-01-02" },
      { bill: "S3228", branch: "Senate", compared: "2027-01-02" }
    ],
    final: null,
    readFor: "housing"
  },
  {
    court: 194,
    key: "budget-2025-supplemental",
    name: "the supplemental budget",
    title: "The 2025 supplemental budget",
    versions: [
      { bill: "H4615", branch: "House", compared: "2027-01-02" },
      { bill: "S2670", branch: "Senate", compared: "2027-01-02" }
    ],
    final: { bill: "H4761", compared: "2027-01-02" },
    readFor: null
  }
]
