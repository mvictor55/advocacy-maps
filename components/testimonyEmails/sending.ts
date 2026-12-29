import { useRouter } from "next/compat/router"
import { flags } from "components/featureFlags"

/** Whether MAPLE sends testimony by email here. `test`: only this page's
 * address asks for it, so the pages show and say that nothing is sent, and
 * nothing is. */
export type Sending = "off" | "test" | "on"

export function useSending(): Sending {
  const router = useRouter()
  if (flags().testimonyEmails) return "on"
  return router?.query.testimonyEmails === "enabled" ? "test" : "off"
}
