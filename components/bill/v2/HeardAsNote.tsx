import { formatBillId } from "components/formatting"
import { Internal } from "components/links"
import { useTranslation } from "next-i18next"
import { Muted } from "./SourceNote"

/** The bill a proposal was heard as, and the proposal's page. */
export type HeardAs = { billId: string; href: string }

/**
 * A bill with no hearing of its own can be one number of a proposal a
 * committee heard under another. Its Hearing section says so and leads to the
 * proposal's page, where "no hearing" alone would read as never heard.
 */
export function HeardAsNote({ heardAs }: { heardAs?: HeardAs }) {
  const { t } = useTranslation("billPage")
  if (!heardAs) return null
  return (
    <Muted className="mt-2" data-testid="heard-as">
      {t("hearing.heardAs", { bill: formatBillId(heardAs.billId) })}{" "}
      <Internal href={heardAs.href}>{t("hearing.heardAsLink")}</Internal>
    </Muted>
  )
}
