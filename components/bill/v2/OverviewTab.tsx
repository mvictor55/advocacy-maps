import { Bill } from "components/db"
import { dateInFuture } from "components/db/events"
import { fromUnixTime } from "date-fns"
import { useTranslation } from "next-i18next"
import { isCurrentCourt } from "functions/src/shared"
import { useAuth } from "components/auth"
import { useFlags } from "components/featureFlags"
import { isCosign } from "components/testimony/cosign/helpers"
import { groupFormLetters } from "components/testimony/formLetters"
import { useMemo } from "react"
import { BillTestimonyCard } from "./BillTestimonyCard"
import { DraftNote } from "./DraftNote"
import { DraftOrigin } from "./newDraft"
import { SectionLink } from "./SectionLink"
import { Muted, PanelSection, SourceNote } from "./SourceNote"
import { StanceBar } from "./StanceBar"
import { HeardAs, HeardAsNote } from "./HeardAsNote"
import { BillCounts, tallyWords } from "./testimonyCounts"
import { applyTestimonyFilters, groupLetters } from "./testimonyFilters"
import { BillTestimony, MAX_TESTIMONY } from "./useAllBillTestimony"
import { useBillUrlState } from "./useBillUrlState"
import { formatHearingDate, formatHistoryDate } from "./dates"
import { BillHearing, heardWith } from "./useBillHearings"
import { hasSummary, SummaryPanel } from "./TextTab"
import { hearingOnRecord, WhereItStandsPanel } from "./WhereItStands"

/** How many letters the Overview shows before "See all". */
const OVERVIEW_LETTERS = 3
/** At phone width, so the Overview stays short. */
const OVERVIEW_LETTERS_PHONE = 2

/**
 * The page's first section: the summary, as the page this one replaces
 * opens with it, then the testimony at a glance, where the bill stands, a
 * few letters and the hearing. On the long page (phones) the Testimony and
 * Hearing sections follow it directly, so their previews are left out.
 */
export function OverviewTab({
  bill,
  draft,
  hearings,
  heardAs,
  filed,
  counts,
  topics = true
}: {
  bill: Bill
  draft?: DraftOrigin
  /** The bill's hearing documents, once loaded. */
  hearings?: BillHearing[]
  /** The number its proposal was heard under, where not its own. */
  heardAs?: HeardAs
  /** The bill's testimony as the page has read it, and counted. */
  filed: BillTestimony
  counts?: BillCounts
  /** Whether the summary shows the bill's topics (SummaryPanel). */
  topics?: boolean
}) {
  const { t } = useTranslation(["billPage", "common"])
  const long = useBillUrlState().layout === "sections"
  const total = counts?.testimony.total ?? 0
  const cosigned = counts?.cosigns.total ?? 0
  const hearingSoon =
    bill.nextHearingAt && dateInFuture(bill.nextHearingAt)
      ? fromUnixTime(bill.nextHearingAt.seconds)
      : undefined
  // Hearing documents from this session, or ids still loading.
  const hasHearings = hearings
    ? hearings.length > 0
    : (bill.hearingIds?.length ?? 0) > 0
  const { hasHearing, hearingIso } = hearingOnRecord(bill, hearings)
  const { user } = useAuth()
  const { testimony, error } = filed
  const { formLetterGroups } = useFlags()
  // The reader's own first, then the newest; one per author; a form letter
  // sent by many people shown once.
  const letters = useMemo(() => {
    if (long) return []
    const list = applyTestimonyFilters(
      (testimony ?? []).filter(t => !isCosign(t)),
      { role: "all", sort: "newest" },
      user?.uid
    )
    // Who sent a letter is told as on the Testimony tab, of the same words
    // alone; `groupLetters` also folds the near-identical, to vary the preview.
    const sent = (formLetterGroups ? groupFormLetters(list) : []).filter(
      g => g.members.length > 1
    )
    return groupLetters(list)
      .slice(0, OVERVIEW_LETTERS)
      .map(group => ({
        ...group,
        senders: sent.find(g => g.members.includes(group.representative))
          ?.members
      }))
  }, [long, testimony, user?.uid, formLetterGroups])

  return (
    <>
      {hasSummary(bill, topics) && <SummaryPanel bill={bill} topics={topics} />}

      {/* On the long page the Testimony section says so where there is none. */}
      {(!long || total + cosigned > 0) && (
        <PanelSection title={t("billPage:stance.title")}>
          {!counts ? (
            <Muted>
              {t(
                error
                  ? "billPage:testimony.loadError"
                  : "billPage:testimony.loading"
              )}
            </Muted>
          ) : total + cosigned > 0 ? (
            <>
              <Muted className="mb-2">
                {tallyWords(t, { testimony: total, cosigns: cosigned })}
              </Muted>
              <StanceBar counts={counts.testimony} cosigns={counts.cosigns} />
            </>
          ) : draft ? (
            <DraftNote bill={bill} draft={draft} about="testimony" />
          ) : (
            <Muted>
              {t(
                isCurrentCourt(bill.court)
                  ? "billPage:stance.noneCurrent"
                  : "billPage:stance.nonePast"
              )}
            </Muted>
          )}
          <SourceNote>{t("billPage:source.testimony")}</SourceNote>
        </PanelSection>
      )}

      <WhereItStandsPanel
        bill={bill}
        hasHearing={hasHearing}
        hearingDate={hearingIso ? formatHistoryDate(hearingIso) : undefined}
        hearingIso={hearingIso}
      />

      {letters.length > 0 && (
        <PanelSection title={t("billPage:overview.lettersTitle")}>
          {letters.map((group, i) => (
            <div
              key={group.representative.id}
              // Two letters at phone width, three on wider screens.
              className={
                i >= OVERVIEW_LETTERS_PHONE ? "d-none d-sm-block" : undefined
              }
            >
              <BillTestimonyCard
                testimony={group.representative}
                isOwn={group.representative.authorUid === user?.uid}
                shared={group.senders ? undefined : group.members.length}
                letter={
                  group.senders && {
                    senders: group.senders,
                    atLeast: (testimony?.length ?? 0) >= MAX_TESTIMONY
                  }
                }
              />
            </div>
          ))}
          <p className="mt-3 mb-0">
            <SectionLink tab="testimony">
              {t("billPage:overview.seeAll", { count: total })}
            </SectionLink>
          </p>
          <SourceNote>
            {t("billPage:overview.lettersNote")}{" "}
            {t("billPage:source.testimony")}
          </SourceNote>
        </PanelSection>
      )}

      {!long && (hearingSoon || hasHearings || draft || heardAs) && (
        <PanelSection title={t("billPage:overview.hearingTitle")}>
          {hearingSoon && (
            <Muted>
              {t("common:bill.hearing_scheduled_for", { date: hearingSoon })}
            </Muted>
          )}
          {!hearingSoon && !hasHearings && (
            <>
              {draft && <DraftNote bill={bill} draft={draft} about="hearing" />}
              <HeardAsNote heardAs={heardAs} />
            </>
          )}
          {hasHearings &&
            hearings?.map(h => (
              <div key={h.eventId} className="mb-2">
                {h.date && (
                  <div className="fw-semibold">
                    {t("billPage:overview.hearingHeld", {
                      date: formatHearingDate(h.date)
                    })}
                  </div>
                )}
                {h.committeeName && (
                  <Muted>
                    {t("billPage:overview.hearingCommittee", {
                      committee: h.committeeName
                    })}
                  </Muted>
                )}
                {heardWith(h, bill.id).length > 0 && (
                  <Muted className="small">
                    {t("billPage:header.heardWith", {
                      count: heardWith(h, bill.id).length
                    })}
                  </Muted>
                )}
              </div>
            ))}
          {hasHearings && (
            <p className="mb-0 mt-1">
              <SectionLink tab="hearing">
                {t("billPage:overview.hearingSee")}
              </SectionLink>
            </p>
          )}
          <SourceNote>{t("billPage:source.legislature")}</SourceNote>
        </PanelSection>
      )}
    </>
  )
}
