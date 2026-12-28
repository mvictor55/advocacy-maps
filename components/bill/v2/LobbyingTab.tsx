import { Button } from "components/bootstrap"
import { Bill } from "components/db"
import { External } from "components/links"
import { orgPositionBreakdown } from "components/lobbying/activity"
import { ActivityTable } from "components/lobbying/ActivityTable"
import { LobbyingAttribution } from "components/lobbying/LobbyingAttribution"
import { PositionBar } from "components/lobbying/PositionBar"
import { courtOrdinal } from "components/lobbying/sessions"
import { BetaTag } from "components/shared/CommonComponents"
import { isCurrentCourt } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import { useBillLobbying } from "./billLobbying"
import { Muted, PanelSection } from "./SourceNote"
import { sectionId, useBillUrlState } from "./useBillUrlState"

/** On the long page, a table of more organizations than this opens at its
 * first few, with the rest one tap away. */
export const LOBBYING_FIRST = 5

/**
 * Lobbying disclosures that name this bill, grouped by client organization
 * with the Lobbying Explorer's own grouping and table. Positions are the
 * ones reported in each disclosure.
 *
 * On the long page (phones) the bill text follows this section, and a
 * page of the table runs to several screens, so a long table shows its
 * first organizations until the reader asks for all of them. On wider
 * screens the table has a tab to itself and opens whole.
 */
export function LobbyingTab({ bill }: { bill: Bill }) {
  const { t } = useTranslation(["billPage", "lobbying", "common"])
  const lobbying = useBillLobbying()
  const { layout } = useBillUrlState()
  const [wholeTable, setWholeTable] = useState(false)
  const explorerHref = `/lobbying/bills/${bill.court}/${bill.id}`

  let body
  switch (lobbying.status) {
    case "off":
      return null
    case "loading":
      body = <Muted>{t("billPage:lobbying.loading")}</Muted>
      break
    case "error":
      body = <Muted>{t("billPage:lobbying.loadError")}</Muted>
      break
    case "ready": {
      const { activity, organizations, coverage } = lobbying
      if (organizations === 0) {
        const ordinal = { courtOrdinal: courtOrdinal(bill.court) }
        body = (
          <Muted>
            {coverage.status === "none"
              ? t("billPage:lobbying.notCovered", ordinal)
              : coverage.status === "partial"
              ? t("billPage:lobbying.partial", ordinal)
              : isCurrentCourt(bill.court) && coverage.latestYear
              ? t("billPage:lobbying.noneThrough", {
                  year: coverage.latestYear
                })
              : t("billPage:lobbying.none")}
          </Muted>
        )
      } else {
        const foldable =
          layout === "sections" && activity.rows.length > LOBBYING_FIRST
        const toggle = () => {
          // Folding back goes to the section's top: the button sat under
          // the whole table, and what follows the section would otherwise
          // be left on screen.
          if (wholeTable)
            document
              .getElementById(sectionId("lobbying"))
              ?.scrollIntoView?.({ behavior: "instant" })
          setWholeTable(v => !v)
        }
        body = (
          <>
            <Muted className="mb-2">
              {t("billPage:lobbying.orgs", { count: organizations })}
            </Muted>
            <PositionBar
              counts={orgPositionBreakdown(activity.rows)}
              height={12}
              legend
            />
            <Muted className="mt-2 mb-3 small">
              {t("billPage:lobbying.positionNote")}
            </Muted>
            <ActivityTable
              by="client"
              data={activity}
              rowHref={row =>
                `/lobbying/clients/${encodeURIComponent(row.key)}`
              }
              itemLabel={t("lobbying:bill.items")}
              preview={foldable && !wholeTable ? LOBBYING_FIRST : undefined}
            />
            {foldable && (
              <Button
                variant="outline-secondary"
                className="w-100 mt-3"
                aria-expanded={wholeTable}
                onClick={toggle}
              >
                {t(
                  wholeTable
                    ? "billPage:lobbying.showFirst"
                    : "billPage:lobbying.showAll",
                  { shown: LOBBYING_FIRST, count: organizations }
                )}
              </Button>
            )}
          </>
        )
      }
    }
  }

  return (
    <PanelSection
      title={
        <>
          {t("billPage:lobbying.title")}
          {/* Lobbying data is in beta, as the card on the page this one
              replaces says. */}
          <BetaTag>{t("common:beta_feature")}</BetaTag>
        </>
      }
      id="lobbying"
    >
      {body}
      <p className="mt-3 mb-0 small">
        <External href={explorerHref}>
          {t("billPage:lobbying.explorer")}
        </External>
      </p>
      <LobbyingAttribution className="mb-0" />
    </PanelSection>
  )
}
