/** The Massachusetts Legislature's own email domains. */
const STATE_HOUSE_DOMAINS = ["mahouse.gov", "masenate.gov"]

const normalized = (email: string) => email.trim().toLowerCase()

/** Whether `email` is an address on the Massachusetts House's or Senate's own
 * domain. A subdomain, or a longer domain that contains one, is not. */
export function isStateHouseEmail(email: string | null | undefined): boolean {
  const parts = normalized(email ?? "").split("@")
  return (
    parts.length === 2 &&
    parts[0].length > 0 &&
    STATE_HOUSE_DOMAINS.includes(parts[1])
  )
}

export const isSameEmail = (a: string, b: string) =>
  normalized(a) === normalized(b)
