import { useTranslation } from "next-i18next"
import { useMemo } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { formatHistoryDate } from "components/bill/v2/dates"
import { MemberContent } from "components/db"
import { formatBillId } from "components/formatting"
import { Internal, maple } from "components/links"
import { billStage, latestActionDate } from "../data/billStage"
import { HearingSummary } from "../data/committees"
import { byNumberDesc, loadBills } from "../data/loadBills"
import { memberBillIds } from "../data/memberBills"
import { loadRollCallDetails, MemberVote, voteKind } from "../data/memberVotes"
import { useProfileRecord } from "../data/ProfileRecord"
import { TabBlock } from "../LegislatorComponents"
import { Chip, Empty, tapTarget } from "../ProfileUi"

const Heading = styled.div`
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #6c757d;
  margin: 16px 0 8px;
`

const Activity = styled.ol`
  list-style: none;
  padding: 0;
  margin: 0;

  li {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--maple-card-outline, #b8c0c9);
    font-size: 14px;
  }

  li:first-child {
    border-top: 0;
    padding-top: 0;
  }

  .date,
  .detail {
    font-size: 13px;
    color: #6c757d;
  }

  @media (max-width: 575.98px) {
    li {
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
    }
  }

  p {
    margin: 4px 0 0;
  }

  a {
    ${tapTarget}
  }
`

type ActivityItem = {
  key: string
  /** "2025-09-24", for sorting. */
  iso: string
  kind: "floorVote" | "billAction" | "hearing"
  text: string
  href?: string
  linkText?: string
  /** A vote's question as the Clerk recorded it, under its plain name. */
  detail?: string
}

/**
 * The latest public-record events: the legislator's recent floor votes, the
 * latest action on bills they filed, and hearings of their committees. Each line says
 * only what the record says.
 */
function useActivity(
  court: number,
  leadIds: string[],
  votes: MemberVote[] | undefined,
  past: HearingSummary[] | undefined,
  names: Map<string, string>
): ActivityItem[] | undefined {
  const { t } = useTranslation("legislators")
  const top = (votes ?? []).slice(0, 3)
  const voteKey = top.map(v => v.id).join(",")
  // Each vote with the title of the bill it was on.
  const voteDetails = useAsync(async () => {
    const details = await loadRollCallDetails(top).catch(() => [])
    const ids = [...new Set(details.map(d => d.billId))].filter(
      (id): id is string => !!id
    )
    const voted = ids.length ? await loadBills(court, ids).catch(() => []) : []
    const titles = new Map(voted.map(b => [b.id, b.content.Title]))
    return details.map(d => ({
      ...d,
      billTitle: d.billId ? titles.get(d.billId) : undefined
    }))
  }, [voteKey])
  const leadKey = leadIds.join(",")
  const bills = useAsync(
    (c: number, k: string) =>
      k ? loadBills(c, k.split(",")).catch(() => []) : Promise.resolve([]),
    [court, leadKey]
  )

  return useMemo(() => {
    if (voteDetails.loading || bills.loading) return undefined
    const items: ActivityItem[] = []
    for (const v of voteDetails.result ?? []) {
      if (!v.date) continue
      // The question in plain words, with the Clerk's wording under it; one
      // of no known kind keeps its wording.
      const kind = voteKind(v.motion)
      items.push({
        key: v.id,
        iso: v.date.slice(0, 10),
        kind: "floorVote",
        text: t("record.activity.voted", {
          response: t(`record.votes.response.${v.response}`),
          question: !v.motion
            ? t("record.votes.rollCall", { number: v.rollCallNumber })
            : kind === "other"
            ? v.motion
            : t(`record.votes.kind.${kind}`)
        }),
        href: v.billId ? maple.bill({ court, id: v.billId }) : undefined,
        linkText: v.billId
          ? [formatBillId(v.billId), v.billTitle].filter(Boolean).join(" · ")
          : undefined,
        detail:
          v.motion && kind !== "other"
            ? t("record.votes.recorded", { motion: v.motion })
            : undefined
      })
    }
    const recent = [...(bills.result ?? [])]
      .sort((a, b) => latestActionDate(b).localeCompare(latestActionDate(a)))
      .slice(0, 3)
    for (const b of recent) {
      const s = billStage(b)
      if (!s.latestAction?.date) continue
      items.push({
        key: `bill-${b.id}`,
        iso: s.latestAction.date.slice(0, 10),
        kind: "billAction",
        text: `${formatBillId(b.id)}: ${s.latestAction.text}`,
        href: maple.bill({ court, id: b.id }),
        linkText: t("record.activity.billLink")
      })
    }
    for (const h of (past ?? []).slice(0, 2)) {
      items.push({
        key: `hearing-${h.eventId}`,
        iso: h.date.slice(0, 10),
        kind: "hearing",
        text: t("record.activity.hearing", {
          committee: names.get(h.committeeCode) ?? h.committeeCode,
          count: h.billCount
        }),
        href: maple.hearing({ eventId: h.eventId }),
        linkText: h.hasVideo
          ? t("record.hearings.videoLink")
          : t("record.hearings.agendaLink")
      })
    }
    return items.sort((a, b) => b.iso.localeCompare(a.iso)).slice(0, 6)
  }, [
    voteDetails.loading,
    voteDetails.result,
    bills.loading,
    bills.result,
    past,
    names,
    court,
    t
  ])
}

/**
 * "Recent activity" on the first tab: up to six dated lines from the public
 * record, so a page has something to read before its office has claimed it.
 * Shows nothing outside a legislator's page.
 */
export function RecentActivity({
  court,
  member
}: {
  court: number
  member: MemberContent
}) {
  const { t } = useTranslation("legislators")
  const record = useProfileRecord()
  const leadIds = useMemo(
    () => [...memberBillIds(member).lead].sort(byNumberDesc).slice(0, 30),
    [member]
  )
  const names = useMemo(
    () =>
      new Map(
        (record?.committees.status === "ready"
          ? record.committees.value
          : []
        ).map(c => [c.code, c.name])
      ),
    [record?.committees]
  )
  const votes = record?.votes
  const hearings = record?.hearings
  const activity = useActivity(
    court,
    leadIds,
    !votes || votes.status === "loading"
      ? undefined
      : votes.status === "ready"
      ? votes.value
      : [],
    hearings?.status === "ready" ? hearings.value.past : undefined,
    names
  )
  if (!record) return null

  return (
    <section aria-labelledby="recent-activity">
      <Heading id="recent-activity">{t("record.overview.activity")}</Heading>
      <TabBlock>
        {!activity ? (
          <Empty>{t("record.common.loading")}</Empty>
        ) : !activity.length ? (
          <Empty>{t("record.overview.noActivity")}</Empty>
        ) : (
          <Activity>
            {activity.map(a => (
              <li key={a.key}>
                <div className="date">{formatHistoryDate(a.iso)}</div>
                <div>
                  <Chip>{t(`record.activity.kind.${a.kind}`)}</Chip>
                  <p>{a.text}</p>
                  {a.href && a.linkText && (
                    <Internal href={a.href}>{a.linkText}</Internal>
                  )}
                  {a.detail && <div className="detail">{a.detail}</div>}
                </div>
              </li>
            ))}
          </Activity>
        )}
      </TabBlock>
    </section>
  )
}
