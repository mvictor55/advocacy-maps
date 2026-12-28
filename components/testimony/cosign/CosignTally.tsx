import { useTranslation } from "next-i18next"
import type { Position } from "components/db"
import { Internal, maple } from "components/links"

/** The tally the server keeps on testimony that has been cosigned. */
type Tallied = {
  id?: string
  cosignCount?: number
  cosignSenateDistrictCount?: number
  cosignHouseDistrictCount?: number
  /** The cosigns from before its author changed sides. */
  earlierCosigns?: { position: Position; version: number; count: number }[]
}

/**
 * "Cosigned by N people", with the districts they come from when the tally
 * has them. Where its author has changed sides, how many people cosigned an
 * earlier version, and what that version said. Nothing for testimony no one
 * has cosigned.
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
  const earlier = testimony.earlierCosigns ?? []
  const senate = testimony.cosignSenateDistrictCount ?? 0
  const house = testimony.cosignHouseDistrictCount ?? 0
  const districts = [
    senate > 0 && t("cosign.tallySenate", { count: senate }),
    house > 0 && t("cosign.tallyHouse", { count: house })
  ].filter(Boolean)
  return (
    <>
      {count > 0 && (
        <span className={className} data-testid="cosign-tally">
          {t("cosign.tally", { count })}
          {districts.length > 0 &&
            t("cosign.tallyFrom", {
              districts: districts.join(t("cosign.tallyAnd"))
            })}
        </span>
      )}
      {earlier.map(({ position, version, count }) => (
        <span
          key={position}
          className={className}
          data-testid="cosign-tally-earlier"
        >
          {testimony.id ? (
            <Internal
              href={maple.testimony({ publishedId: testimony.id, version })}
            >
              {t(`cosign.tallyEarlier.${position}`, { count })}
            </Internal>
          ) : (
            t(`cosign.tallyEarlier.${position}`, { count })
          )}
        </span>
      ))}
    </>
  )
}
