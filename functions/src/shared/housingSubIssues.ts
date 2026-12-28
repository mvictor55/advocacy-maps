/**
 * Housing's sub-issues: the names readers see, and what each one covers.
 *
 * All the wording is here, so that it can be reviewed and changed in one
 * place. The names and descriptions are drafts, written with AI, for MAPLE
 * and an outside partner to review.
 *
 * `covers` is what a bill is sorted by (sortedBills/194/housing.ts), and
 * readers see it under the name on the sub-issue's page. A change to it can
 * mean that some bills belong elsewhere. docs/housing-sub-issues.md has the
 * rules of sorting in full.
 *
 * Never change a number (`id`) or use one again: it is in the sub-issue's
 * address and in its followers' records. The order here is the order readers
 * see.
 */
export const HOUSING_SUB_ISSUES: readonly {
  id: number
  name: string
  covers: string
}[] = [
  {
    id: 5474,
    name: "Rent, landlords and tenants",
    covers:
      "The rules between a landlord and a tenant: rent limits, fees, evictions, the right to a lawyer, a tenant's right to buy, conditions such as heat and window guards, pets in rentals, and broker fees."
  },
  {
    id: 5304,
    name: "Rental assistance and preventing homelessness",
    covers:
      "Money and services that keep people housed: rental vouchers, emergency rent help (RAFT), help leaving or avoiding shelter (HomeBASE), supportive housing, help with utility bills, and tax breaks for renters."
  },
  {
    id: 5419,
    name: "Emergency shelter",
    covers:
      "The state's shelter system: who qualifies, security, where shelters go, and what they cost."
  },
  {
    // The first number of MAPLE's own (OWN_NUMBERS in subIssues.ts).
    id: 1000001,
    name: "Public housing",
    covers:
      "State and local housing authorities, waiting lists and the common application for them (CHAMP), and the rights of residents."
  },
  {
    id: 5197,
    name: "Condos and manufactured homes",
    covers:
      "The rights of condo owners and of residents of mobile home parks, their associations and elections, who runs them, and how they are taxed."
  },
  {
    id: 5367,
    name: "Zoning and building more homes",
    covers:
      "What may be built, where, and how it is approved: Chapters 40B and 40R, accessory apartments, tiny houses that can be moved, the MBTA Communities law, permits, and goals for new homes."
  },
  {
    id: 5240,
    name: "Affordable housing and homeownership",
    covers:
      "Creating and keeping homes people can afford: housing trusts and the fees and taxes that pay for them, first-time buyers, help with home repairs, fair housing, co-ops, homesharing, homes for people with disabilities, and seasonal communities."
  }
]
