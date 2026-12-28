import type { Testimony } from "components/db"
import { CosignButton, EditCosignButton } from "./CosignButton"
import { CosignTally } from "./CosignTally"
import { useBillCosignsFlag } from "./helpers"

/**
 * What a testimony card's footer says and offers about cosigns: how many
 * people have cosigned it, "Cosign" where the reader may, and "Edit note" on
 * the reader's own cosign. The tally and the edit follow the data; only the
 * offer to cosign waits on the `billCosigns` flag.
 */
export function CosignActions({
  testimony,
  isOwn,
  own,
  onPosted
}: {
  testimony: Testimony
  /** The reader wrote it and may edit it here. */
  isOwn: boolean
  /** The reader's own testimony on the bill, where the page looked it up. */
  own?: Testimony | null
  onPosted?: () => void
}) {
  const offered = useBillCosignsFlag()
  return (
    <>
      <CosignTally testimony={testimony} className="text-body-secondary" />
      {testimony.cosignOfId
        ? isOwn && <EditCosignButton cosign={testimony} />
        : offered && (
            <CosignButton testimony={testimony} own={own} onPosted={onPosted} />
          )}
    </>
  )
}
