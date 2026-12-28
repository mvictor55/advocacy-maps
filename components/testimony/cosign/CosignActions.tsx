import { useTranslation } from "next-i18next"
import { useState } from "react"
import type { Testimony } from "components/db"
import { CosignButton, EditCosignButton } from "./CosignButton"
import { CosignTally } from "./CosignTally"
import { useBillCosignsFlag } from "./helpers"
import { WithdrawCosignButton } from "./WithdrawCosign"

/**
 * What a testimony card's footer says and offers about cosigns: how many
 * people have cosigned it, "Cosign" where the reader may, and "Edit note" and
 * "Withdraw cosign" on the reader's own cosign. The tally and the edit follow
 * the data; the offers to cosign and to withdraw wait on the `billCosigns`
 * flag.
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
        ? isOwn && <OwnCosign cosign={testimony} />
        : offered && <CosignButton testimony={testimony} />}
    </>
  )
}

/** The page's list keeps a cosign withdrawn here until it is loaded again, so
 * its card says it was. */
function OwnCosign({ cosign }: { cosign: Testimony }) {
  const { t } = useTranslation("testimony")
  const [withdrawn, setWithdrawn] = useState(false)
  return (
    <>
      {withdrawn ? (
        <span className="text-body-secondary">
          {t("cosign.withdraw.yoursWas")}
        </span>
      ) : (
        <EditCosignButton cosign={cosign} />
      )}
      <WithdrawCosignButton
        cosign={withdrawn ? undefined : cosign}
        onWithdrawn={() => setWithdrawn(true)}
      />
    </>
  )
}
