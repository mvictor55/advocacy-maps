import type { TFunction } from "next-i18next"

/** How many bills the Legislature put together in a proposal. */
export type Joined = { replaced: number; attached: number }

/** What the record says of it: "Replaced 6 bills", "1 bill attached", or both;
 * empty where it says neither. */
export const joinedWords = (
  t: TFunction,
  { replaced, attached }: Joined
): string =>
  [
    replaced > 0 && t("proposal.replaced", { count: replaced }),
    attached > 0 && t("proposal.attached", { count: attached })
  ]
    .filter(Boolean)
    .join(" · ")
