import { useFlags } from "components/featureFlags"
import { CommitteeLink } from "components/links"

/**
 * A committee's name on a legislator's page: a link to the committee's page
 * where those are on (the `committeePages` flag), and plain, as it was,
 * where they are not.
 */
export function CommitteeName({
  court,
  code,
  hasBills,
  children
}: {
  court: number
  code: string
  /** Whether its record lists any bills: one with none has no page here, and
   * its name opens the Legislature's. */
  hasBills: boolean
  children: string
}) {
  const { committeePages } = useFlags()
  return committeePages ? (
    <CommitteeLink court={court} code={code} known={hasBills}>
      {children}
    </CommitteeLink>
  ) : (
    <>{children}</>
  )
}
