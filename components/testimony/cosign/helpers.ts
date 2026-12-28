import { useRouter } from "next/compat/router"
import { flags } from "components/featureFlags"

/** The look of a cosign's link buttons, among a card's other links. */
export const linkStyle =
  "p-0 border-0 align-baseline text-decoration-none fw-semibold"

/** The fields that make testimony a cosign, and its note. */
type MaybeCosign = { cosignOfId?: string | null; content?: string | null }

/** Whether testimony cosigns someone else's. */
export const isCosign = (t: MaybeCosign) => !!t.cosignOfId

/** A cosign whose author added no note of their own. */
export const isWordlessCosign = (t: MaybeCosign) =>
  isCosign(t) && !t.content?.trim()

/**
 * Whether testimony belongs in a bill's list of testimony. A cosign with no
 * note has nothing to read: it is counted on the testimony it cosigns, and
 * shown on its author's profile, so the list leaves it out.
 */
export const listedOnBill = (t: MaybeCosign) => !isWordlessCosign(t)

/**
 * Whether cosigning bill testimony is offered: the `billCosigns` flag, or
 * `?billCosigns=enabled` in the address as `useFlags` reads it. Unlike
 * `useFlags` it works where there is no router, as in a component test:
 * the compat router is null there, where `next/router`'s throws.
 */
export function useBillCosignsFlag(): boolean {
  const override = useRouter()?.query?.billCosigns
  return override === undefined ? flags().billCosigns : override === "enabled"
}

/** What the reader is told when a cosign cannot be filed. */
export type CosignProblem =
  | "parentGone"
  | "parentEdited"
  | "alreadyTestified"
  | "alreadyCosigned"
  | "editLimit"
  | "generic"

/** The refusal the server words for the reader, from a failed publish. */
export function problemOf(error: unknown): CosignProblem {
  const refusal = (error as { details?: { refusal?: string } } | undefined)
    ?.details?.refusal
  return refusal === "cosignParentGone"
    ? "parentGone"
    : refusal === "cosignParentEdited"
    ? "parentEdited"
    : refusal === "oneInputPerTarget"
    ? "alreadyTestified"
    : refusal === "editLimit"
    ? "editLimit"
    : "generic"
}
