import { useTranslation } from "next-i18next"

/** The tally the server keeps on testimony that has been cosigned. */
type Tallied = {
  cosignCount?: number
  cosignSenateDistrictCount?: number
  cosignHouseDistrictCount?: number
}

/**
 * "Cosigned by N people", with the districts they come from when the tally
 * has them. Nothing for testimony no one has cosigned.
 */
export function CosignTally({
  testimony,
  className
}: {
  testimony: Tallied
  className?: string
}) {
  const { t } = useTranslation("testimony")
  const count = testimony.cosignCount ?? 0
  if (count < 1) return null
  const senate = testimony.cosignSenateDistrictCount ?? 0
  const house = testimony.cosignHouseDistrictCount ?? 0
  const districts = [
    senate > 0 && t("cosign.tallySenate", { count: senate }),
    house > 0 && t("cosign.tallyHouse", { count: house })
  ].filter(Boolean)
  return (
    <span className={className} data-testid="cosign-tally">
      {t("cosign.tally", { count })}
      {districts.length > 0 &&
        t("cosign.tallyFrom", {
          districts: districts.join(t("cosign.tallyAnd"))
        })}
    </span>
  )
}
