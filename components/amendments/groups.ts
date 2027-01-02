import {
  AmendmentFacts,
  isConsolidated
} from "../../functions/src/shared/amendments"

/**
 * The groups a list of amendments is shown in, in this order. An amendment that
 * a consolidated one lists was never voted on by itself, so it is neither
 * adopted nor rejected.
 */
export const GROUPS = [
  "adopted",
  "rejected",
  "consolidated",
  "withdrawn",
  "other"
] as const
export type Group = (typeof GROUPS)[number]

export const groupOf = ({ outcome }: Pick<AmendmentFacts, "outcome">): Group =>
  outcome === "adopted" ||
  outcome === "rejected" ||
  outcome === "consolidated" ||
  outcome === "withdrawn"
    ? outcome
    : "other"

/** Consolidated amendments first, and then those whose wording is in the bill:
 * what changed it comes before the rest. */
const rank = (one: AmendmentFacts) =>
  isConsolidated(one)
    ? 0
    : one.inBill === "all"
    ? 1
    : one.inBill === "part"
    ? 2
    : 3

export function grouped(
  rows: readonly AmendmentFacts[]
): Record<Group, AmendmentFacts[]> {
  const found: Record<Group, AmendmentFacts[]> = {
    adopted: [],
    rejected: [],
    consolidated: [],
    withdrawn: [],
    other: []
  }
  for (const row of rows) found[groupOf(row)].push(row)
  // The lists are in order already, and sorting keeps it among equals.
  for (const group of GROUPS) found[group].sort((a, b) => rank(a) - rank(b))
  return found
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

/** Whether an amendment has every word a reader typed in its number, its title
 * or its sponsor's name. */
export function found(one: AmendmentFacts, typed: string): boolean {
  const text = plain(`${one.number} ${one.title} ${one.sponsor}`)
  return plain(typed)
    .split(/\s+/)
    .every(word => text.includes(word.replace(/^#/, "")))
}

/** A member's last name: "Sen. Creem" for "Cynthia Stone Creem". */
export const lastName = (full: string) =>
  full
    .replace(/,? (?:Jr|Sr|II|III|IV)\.?$/i, "")
    .trim()
    .split(/\s+/)
    .pop() ?? ""
