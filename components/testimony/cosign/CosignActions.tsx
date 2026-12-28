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
  isOwn
}: {
  testimony: Testimony
  /** The reader wrote it and may edit it here. */
  isOwn: boolean
}) {
  const offered = useBillCosignsFlag()
  return (
    <>
      <CosignTally testimony={testimony} className="text-body-secondary" />
      {testimony.cosignOfId
        ? isOwn && <EditCosignButton cosign={testimony} />
        : offered && <CosignButton testimony={testimony} />}
    </>
  )
}
