import { formatBillId } from "components/formatting"
import { Internal } from "components/links"
import { useTranslation } from "next-i18next"
import { ReactNode } from "react"
import styled, { css } from "styled-components"
import { SectionLink } from "./SectionLink"
import { StanceBar, StanceCounts } from "./StanceBar"
import { TabKey } from "./useBillUrlState"

const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--maple-space-sm);
  margin: var(--maple-space-md) 0 var(--maple-space-xs);

  @media (max-width: 767.98px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`

const tile = css`
  display: block;
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);
  box-shadow: var(--maple-shadow-sm);
  padding: 0.7rem 0.85rem;
  color: inherit;
  text-decoration: none;

  &:hover {
    border-color: var(--maple-border-accent-strong);
    color: inherit;
  }

  &:focus-visible {
    outline: 3px solid var(--maple-focus-border);
    outline-offset: 2px;
  }

  .n {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    line-height: 1.2;
  }

  .l {
    font-size: 0.8rem;
    color: var(--maple-text-body);
    line-height: 1.3;
  }
`

const Tile = styled(SectionLink)`
  ${tile}
`

/** A tile that opens another page, not a section of this one. */
const PageTile = styled(Internal)`
  ${tile}
`

export type StatTileSpec = {
  tab: TabKey
  value: number
  label: string
  extra?: ReactNode
}

function StatTile({ tab, value, label, extra }: StatTileSpec) {
  return (
    <Tile tab={tab}>
      <div className="n">{value}</div>
      {extra}
      <div className="l">{label}</div>
    </Tile>
  )
}

/** The bill a proposal was heard as, and the proposal's page. */
export type HeardAs = { billId: string; href: string }

/**
 * The counts at the top of the page. Each tile opens its section. The
 * organizations tile is shown only when lobbying data is on.
 *
 * A bill with no hearing of its own can be one number of a proposal a
 * committee heard under another (`heardAs`). Its hearings tile says so and
 * opens the proposal's page, where "0 hearings" would read as never heard.
 */
export function StatTiles({
  testimony,
  hearings,
  heardAs,
  rollCalls,
  organizations
}: {
  testimony: StanceCounts & { total: number }
  hearings: number
  heardAs?: HeardAs
  rollCalls: number
  /** `undefined` hides the tile (the lobbying feature is off). */
  organizations?: number
}) {
  const { t } = useTranslation("billPage")
  return (
    <Tiles>
      <StatTile
        tab="testimony"
        value={testimony.total}
        label={t("tiles.testimony", { count: testimony.total })}
        extra={
          <StanceBar
            counts={testimony}
            height={6}
            legend={false}
            className="my-1"
          />
        }
      />
      {hearings === 0 && heardAs ? (
        <PageTile href={heardAs.href}>
          <div className="n">{t("tiles.proposalHearing")}</div>
          <div className="l">
            {t("tiles.proposalHearingAs", {
              bill: formatBillId(heardAs.billId)
            })}
          </div>
        </PageTile>
      ) : (
        <StatTile
          tab="hearing"
          value={hearings}
          label={t("tiles.hearings", { count: hearings })}
        />
      )}
      <StatTile
        tab="history"
        value={rollCalls}
        label={t("tiles.rollCalls", { count: rollCalls })}
      />
      {organizations !== undefined && (
        <StatTile
          tab="lobbying"
          value={organizations}
          label={t("tiles.organizations", { count: organizations })}
        />
      )}
    </Tiles>
  )
}
