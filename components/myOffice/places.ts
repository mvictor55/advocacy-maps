import type { FeatureFlags } from "components/featureFlags"

/** The tabs of My office, in order. A tab is shown only where it has
 * something real in it (docs/my-office.md). */
export const OFFICE_TABS = ["research", "past-bills", "ask-maple"] as const
export type OfficeTab = (typeof OFFICE_TABS)[number]

/** The switch of its own that each tab needs besides the page's. */
const SWITCH = {
  research: "legislatorBrief",
  "past-bills": "myOffice",
  "ask-maple": "askMaple"
} as const satisfies Record<OfficeTab, keyof FeatureFlags>

export const officeTabs = (flags: FeatureFlags): OfficeTab[] =>
  OFFICE_TABS.filter(tab => flags[SWITCH[tab]])

export const officeHref = (tab?: OfficeTab, ...rest: (string | number)[]) =>
  ["/my-office", tab, ...rest].filter(Boolean).join("/")

/** What an address within My office shows. */
export type OfficePlace =
  | { tab: "research"; bill: { court: number; id: string } | null }
  | { tab: "past-bills" }
  | { tab: "ask-maple"; thread: string }

/**
 * /my-office/research, /my-office/research/194/H3121, /my-office/past-bills,
 * /my-office/ask-maple and /my-office/ask-maple/[conversation]. Null for any other address.
 */
export function officePlace(segments: string[]): OfficePlace | null {
  const [tab, ...rest] = segments
  if (tab === "research") {
    if (rest.length === 0) return { tab, bill: null }
    const [court, id] = rest
    return rest.length === 2 && /^\d{3}$/.test(court) && /^[HS]D?\d+$/.test(id)
      ? { tab, bill: { court: Number(court), id } }
      : null
  }
  if (tab === "past-bills" && rest.length === 0) return { tab }
  if (tab === "ask-maple" && rest.length <= 1)
    return /^(new|[0-9a-f-]{36})$/.test(rest[0] ?? "new")
      ? { tab, thread: rest[0] ?? "new" }
      : null
  return null
}
