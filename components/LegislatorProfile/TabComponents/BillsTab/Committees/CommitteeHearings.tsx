import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  formatHearingDate,
  formatHearingTime,
  LEGISLATURE_ZONE
} from "components/bill/v2/dates"
import { formatBillId } from "components/formatting"
import { Internal, maple } from "components/links"
import { DateTime } from "luxon"
import { CommitteeName } from "components/LegislatorProfile/CommitteeName"
import {
  HearingSummary,
  MemberCommittee
} from "components/LegislatorProfile/data/committees"
import { useProfileRecord } from "components/LegislatorProfile/data/ProfileRecord"
import { TabBlock } from "components/LegislatorProfile/LegislatorComponents"
import {
  Empty,
  Note,
  Rows,
  tapTarget
} from "components/LegislatorProfile/ProfileUi"
import { StyledSubSectionHeaders } from "../StyledComponents/BillStyledComponents"

const DateBox = styled.div`
  width: 56px;
  flex: none;
  text-align: center;
  border: 1px solid var(--maple-border-default);
  border-radius: var(--maple-radius-md);
  padding: 4px 0;

  .mon {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--bs-primary);
  }

  .day {
    font-size: 1.375rem;
    font-weight: 800;
    color: var(--maple-text-strong);
    line-height: 1.1;
  }
`

const HearingItem = styled.li`
  display: flex;
  gap: var(--maple-space-lg);

  .committee {
    font-weight: 700;
  }

  .meta,
  .agenda {
    font-size: 0.875rem;
    color: var(--maple-text-body);
  }

  a {
    ${tapTarget}
  }
`

export function HearingDate({ iso }: { iso: string }) {
  const dt = DateTime.fromISO(iso, { setZone: true }).setZone(LEGISLATURE_ZONE)
  return (
    <DateBox aria-hidden="true">
      <div className="mon">{dt.isValid ? dt.toFormat("LLL") : ""}</div>
      <div className="day">{dt.isValid ? dt.toFormat("d") : ""}</div>
    </DateBox>
  )
}

/** "12 bills on the agenda, including her H.1965". */
export function useAgendaLine() {
  const { t } = useTranslation("legislators")
  return (h: HearingSummary, possessive: string) => {
    const bills = t("record.hearings.agenda", { count: h.billCount })
    const line = h.herBills.length
      ? t("record.hearings.including", {
          bills,
          possessive,
          list: h.herBills.map(formatBillId).join(", ")
        })
      : bills
    return h.title ? `${h.title} · ${line}` : line
  }
}

export function HearingList({
  court,
  hearings,
  committees,
  possessive,
  past
}: {
  court: number
  hearings: HearingSummary[]
  committees: MemberCommittee[]
  possessive: string
  past?: boolean
}) {
  const { t } = useTranslation("legislators")
  const agenda = useAgendaLine()
  return (
    <Rows>
      {hearings.map(h => {
        const committee = committees.find(c => c.code === h.committeeCode)
        return (
          <HearingItem key={h.eventId}>
            <HearingDate iso={h.date} />
            <div style={{ minWidth: 0 }}>
              <div className="committee">
                <CommitteeName
                  court={court}
                  code={h.committeeCode}
                  hasBills={committee?.hasBills ?? false}
                >
                  {committee?.name ?? h.committeeCode}
                </CommitteeName>
              </div>
              <div className="meta">
                {[
                  formatHearingDate(h.date),
                  formatHearingTime(h.date),
                  h.location
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <div className="agenda">{agenda(h, possessive)}</div>
              <Internal href={maple.hearing({ eventId: h.eventId })}>
                {past && h.hasVideo
                  ? t("record.hearings.videoLink")
                  : t("record.hearings.agendaLink")}
              </Internal>
            </div>
          </HearingItem>
        )
      })}
    </Rows>
  )
}

/**
 * Hearings of the committees the legislator sits on: the ones coming up and
 * the recent ones, each linked to its hearing page. Shows nothing outside a
 * legislator's page, where the hearings haven't been read.
 */
export function CommitteeHearings({
  court,
  possessive
}: {
  court: number
  possessive: string
}) {
  const { t } = useTranslation("legislators")
  const record = useProfileRecord()
  if (!record) return null
  const committees =
    record.committees.status === "ready" ? record.committees.value : []
  if (record.committees.status === "ready" && committees.length === 0)
    return null
  const h = record.hearings.status === "ready" ? record.hearings.value : null

  return (
    <div>
      <StyledSubSectionHeaders>
        {t("record.hearings.upcoming")}
      </StyledSubSectionHeaders>
      <TabBlock>
        {!h ? (
          <Empty>{t("record.common.loading")}</Empty>
        ) : h.upcoming.length ? (
          <HearingList
            hearings={h.upcoming}
            court={court}
            committees={committees}
            possessive={possessive}
          />
        ) : (
          <Empty>{t("record.hearings.noneUpcoming")}</Empty>
        )}
      </TabBlock>
      <StyledSubSectionHeaders>
        {t("record.hearings.recent")}
      </StyledSubSectionHeaders>
      <TabBlock>
        {!h ? (
          <Empty>{t("record.common.loading")}</Empty>
        ) : h.past.length ? (
          <HearingList
            hearings={h.past.slice(0, 8)}
            court={court}
            committees={committees}
            possessive={possessive}
            past
          />
        ) : (
          <Empty>{t("record.hearings.noneRecent")}</Empty>
        )}
        <Note>{t("record.hearings.attendanceNote")}</Note>
      </TabBlock>
    </div>
  )
}
