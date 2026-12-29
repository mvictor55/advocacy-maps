import type { TFunction } from "next-i18next"
import { AsideNumber, SET_ASIDE } from "../../functions/src/shared"
import { formatBillId } from "../formatting"
import type { Standing } from "./standing"

/** Bill numbers to a sentence; the rest are counted. */
const NAMED = 4

/**
 * What became of a proposal's bill numbers where they fared differently:
 * "H.3121 was sent to study. S.1999 is still alive." Empty where none was set
 * aside, or all were and in one way, which its status says. A number the
 * record replaced with another is not told of: what became of the other is.
 */
export function fatesOf(
  t: TFunction,
  language: string,
  {
    aside,
    carriedBy,
    standing,
    over
  }: {
    aside: AsideNumber[]
    /** The number that carries the proposal now. */
    carriedBy: string
    standing: Standing
    /** Whether the session is over. */
    over: boolean
  }
): string[] {
  const told = aside.filter(({ replaced }) => !replaced)
  const alive = standing !== "aside"
  const ends = SET_ASIDE.flatMap(end => {
    const ids = told.filter(a => a.end === end).map(a => a.id)
    return ids.length > 0 ? [{ end, ids }] : []
  })
  if (ends.length === 0 || (!alive && ends.length === 1)) return []
  const list = (ids: string[]) => {
    const shown = ids.length > NAMED + 1 ? ids.slice(0, NAMED) : ids
    const more = ids.length - shown.length
    return new Intl.ListFormat(language, { type: "conjunction" }).format([
      ...shown.map(formatBillId),
      ...(more > 0 ? [t("thread.fates.more", { count: more })] : [])
    ])
  }
  return [
    ...ends.map(({ end, ids }) =>
      t(`thread.fates.${end}`, { count: ids.length, bills: list(ids) })
    ),
    ...(alive
      ? [
          t(
            standing === "law"
              ? "thread.fates.law"
              : over
              ? "thread.fates.went_on"
              : "thread.fates.alive",
            { bill: formatBillId(carriedBy) }
          )
        ]
      : [])
  ]
}
