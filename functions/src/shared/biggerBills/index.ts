import { economicDevelopment194 } from "./194/economicDevelopment"
import { supplementalBudget2025 } from "./194/supplementalBudget2025"
import type { BiggerBill } from "./types"

export * from "./types"
export * from "./ending"

/** Every bigger bill whose text has been compared with the session's others
 * (scripts/bigger-bills), the latest first. */
export const BIGGER_BILLS: readonly BiggerBill[] = [
  economicDevelopment194,
  supplementalBudget2025
]
