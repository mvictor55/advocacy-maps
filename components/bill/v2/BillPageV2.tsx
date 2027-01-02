import BillTrackerConnectedView from "components/bill/BillTracker"
import { AmendmentsTab } from "components/amendments/AmendmentsTab"
import type { BillAmendments } from "components/amendments/load"
import { useAuth } from "components/auth"
import { Container } from "components/bootstrap"
import { BriefLink } from "components/brief/BriefLink"
import { ConferenceBanner } from "components/conference/ConferenceBanner"
import { ConferenceSummary } from "components/conference/types"
import { Bill } from "components/db"
import { useFlags } from "components/featureFlags"
import type { InCarrier } from "components/issues/omnibus"
import { WhatHappened } from "components/issues/WhatHappened"
import { proposalHref } from "components/issues/address"
import {
  PartOfThread,
  useHasProposal,
  useThreadRead
} from "components/issues/PartOfThread"
import { keepsTopicTags } from "components/issues/threadOfBill"
import { stageWords } from "components/bill/statusWords"
import { PendingUpgradeBanner } from "components/PendingUpgradeBanner"
import { TestimonyFormPanel } from "components/publish"
import { PageBanner } from "components/shared/PageBanner"
import {
  BILL_TRACKER_STAGES,
  currentBallotInitiativeCommittee,
  isCurrentCourt
} from "functions/src/shared"
import { useTranslation } from "next-i18next"
import Head from "next/head"
import { ReactNode, useEffect, useMemo } from "react"
import styled from "styled-components"
import { BillHeader } from "./BillHeader"
import { BillLobbyingProvider, useBillLobbying } from "./billLobbying"
import { BillTabs, TabSpec } from "./BillTabs"
import { hearingDatesFromHistory } from "./hearingHistory"
import { HearingTab } from "./HearingTab"
import { useAllBillTestimony } from "./useAllBillTestimony"
import { useBillHearings } from "./useBillHearings"
import { HistoryTab } from "./HistoryTab"
import { LobbyingTab } from "./LobbyingTab"
import { draftOrigin } from "./newDraft"
import { OverviewTab } from "./OverviewTab"
import { committeeReports } from "components/bill/committeeVotes"
import { voteRollCalls } from "components/bill/rollCalls"
import type { CommitteeRecommendation } from "components/hearing/hearing"
import { useProposalNow, writesOn } from "./ProposalNow"
import { countTestimony } from "./testimonyCounts"
import { TestimonyTab } from "./TestimonyTab"
import { TextTab } from "./TextTab"
import { isFiltered } from "./testimonyFilters"
import {
  BillLayout,
  BillLayoutContext,
  sectionId,
  tabForHash,
  TabKey,
  useBillUrlState
} from "./useBillUrlState"
import { usePhoneWidth } from "./usePhoneWidth"
import {
  hearingOnRecord,
  useStandsSummary,
  WhereItStandsPanel
} from "./WhereItStands"
import { documentKind } from "./documentKind"
import { formatHistoryDate } from "./dates"
import { formatBillId } from "components/formatting"
import { sessionYears } from "components/issues/session"

const Page = styled(Container)`
  padding-top: var(--maple-space-lg);
  padding-bottom: var(--maple-space-3xl);
`

/**
 * On phones the testimony panel comes right after the jump links, then the
 * sections, then the research brief and the tracker. On wider screens the panel,
 * the brief and the tracker form the sidebar beside the tabs. A signed-out
 * reader's panel is its sign-in button alone on a phone, where the panel
 * and its drawing would fill the screen ahead of the summary.
 */
const Layout = styled.div`
  display: grid;
  gap: 0 var(--maple-space-xl);
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas: "form" "main" "brief" "tracker";
  margin-top: var(--maple-space-sm);

  > * {
    min-width: 0;
  }

  @media (min-width: 768px) {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    grid-template-areas: "main form" "main brief" "main tracker";
    align-items: start;
  }
`

/**
 * One section of the long page. A jump link lands it just under the strip of
 * jump links, which stays at the top of the window.
 */
const Section = styled.div`
  scroll-margin-top: 3.5rem;

  /* Room under the testimony panel, which the tab strip gives the tabs. */
  &:first-child {
    margin-top: var(--maple-space-lg);
  }
`

/** Cuts a long title at a word, for the browser tab and description. */
function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max).replace(/\s+\S*$/, "")
  return `${cut}…`
}

/**
 * The bill detail page behind the `billPageV2` flag: header, tabs with the
 * section in the URL, and the testimony panel beside the bill.
 *
 * On a phone, behind the `billPageJumpLinks` flag, the sections are not
 * tabs: they run down one long page, and the strip's links jump to each.
 * A link with a tab in it (`?tab=history`) lands on that section there, and
 * a link to a section (`#section-history`) opens that tab on a wider screen,
 * so one address works on both.
 */
export function BillPageV2({
  bill,
  conference,
  inCarriers = [],
  amendments = null
}: {
  bill: Bill
  conference?: ConferenceSummary | null
  /** What happened to it in the bills that carry it (issues/omnibus.ts). */
  inCarriers?: InCarrier[]
  /** The amendments filed to it, where there are any (amendments/load.ts). */
  amendments?: BillAmendments | null
}) {
  const flags = useFlags()
  return (
    <BillLobbyingProvider
      enabled={flags.lobbyingTable}
      court={bill.court}
      billId={bill.id}
    >
      <BillPageBody
        bill={bill}
        conference={conference}
        inCarriers={inCarriers}
        amendments={amendments}
      />
    </BillLobbyingProvider>
  )
}

function BillPageBody({
  bill,
  conference,
  inCarriers = [],
  amendments
}: {
  bill: Bill
  conference?: ConferenceSummary | null
  inCarriers?: InCarrier[]
  amendments: BillAmendments | null
}) {
  const { t } = useTranslation(["common", "billPage"])
  const flags = useFlags()
  const isPendingUpgrade = useAuth().claims?.role === "pendingUpgrade"
  const { hearings, loading: hearingsLoading } = useBillHearings(
    bill.hearingIds,
    bill.court
  )
  const { hasHearing, hearingIso } = hearingOnRecord(bill, hearings)
  const summary = useStandsSummary(bill, hearingIso)
  // The shared layout sets a generic title first; this one, rendered later,
  // replaces it in the browser. Link-preview tags would need the layout to
  // render on the server, so they are not set here.
  const pageTitle = t("billPage:head.title", {
    bill: formatBillId(bill.id),
    title: truncate(bill.content.Title, 80),
    maple: t("common:maple_abbr")
  })
  const description = t("billPage:head.description", {
    bill: formatBillId(bill.id),
    session: sessionYears(bill.court),
    status: summary.text,
    title: truncate(bill.content.Title, 160)
  })
  const isBallotMeasure =
    bill.currentCommittee?.id === currentBallotInitiativeCommittee
  const draft = useMemo(() => draftOrigin(bill.history), [bill.history])
  // Every vote the History & votes tab holds: the committees' and the floor's.
  const votes = useMemo(
    () =>
      voteRollCalls(bill.history).length +
      committeeReports(
        (
          bill.content as {
            CommitteeRecommendations?: CommitteeRecommendation[]
          }
        ).CommitteeRecommendations
      ).reduce((n, report) => n + report.votes.length, 0),
    [bill.content, bill.history]
  )
  // Read once; every count of testimony on the page is of this.
  const filed = useAllBillTestimony(bill.court, bill.id)
  const counts = useMemo(
    () => filed.testimony && countTestimony(filed.testimony),
    [filed.testimony]
  )
  const lobbying = useBillLobbying()
  // Hearing documents when the bill has them (those from the bill's own
  // session, once loaded); otherwise the dates still standing in the
  // history's hearing notices: earlier sessions, and a bill whose record
  // names only another session's hearing, as the Hearings section lists.
  const hearingCount = useMemo(() => {
    const noticed = hearingDatesFromHistory(bill.history).length
    if (!bill.hearingIds?.length) return noticed
    if (!hearings) return bill.hearingIds.length
    return hearings.length || noticed
  }, [bill.hearingIds, bill.history, hearings])
  // The bill's issue and the proposal it is one number of, read once for
  // the trail under the header, the Hearing section, and the summary, which
  // leaves out the topic tags where the bill's issue stands in for them.
  const { thread, read } = useThreadRead(bill, flags.issuePages)
  const topics = keepsTopicTags(flags, bill, thread, read)
  const heardAs =
    thread && thread.heard !== bill.id
      ? {
          billId: thread.heard,
          href: proposalHref(bill.court, thread.heard)
        }
      : undefined
  const hasProposal = useHasProposal(bill, flags.issuePages)
  const proposal = useProposalNow(bill.court, bill.id, hasProposal)

  const { tab: requested, filters, rollCallId, setTab } = useBillUrlState()
  const tab: TabKey =
    (requested === "lobbying" && !flags.lobbyingTable) ||
    (requested === "amendments" && !amendments)
      ? "overview"
      : requested

  const phone = usePhoneWidth()
  const layout: BillLayout =
    flags.billPageJumpLinks && phone ? "sections" : "tabs"
  const long = layout === "sections"
  // One tracker (the `oneBillTracker` flag): "Where it stands" alone. A
  // document it has no steps for, an amendment say, keeps the Bill Tracker.
  const oneTracker = flags.oneBillTracker && documentKind(bill) !== "other"

  const tabs: TabSpec[] = [
    { key: "overview" },
    {
      key: "testimony",
      count: counts?.testimony.total,
      also: counts?.cosigns.total
        ? t("common:bill.cosign_count", { count: counts.cosigns.total })
        : undefined
    },
    { key: "hearing", count: hearingCount },
    { key: "history", count: votes },
    ...(amendments
      ? [
          {
            key: "amendments" as const,
            count: amendments.lists.reduce((sum, { count }) => sum + count, 0)
          }
        ]
      : []),
    ...(flags.lobbyingTable
      ? [
          {
            key: "lobbying" as const,
            count:
              lobbying.status === "ready" ? lobbying.organizations : undefined
          }
        ]
      : []),
    // On the long page the summary leads the Overview, so this is the text.
    long ? { key: "text", labelKey: "tabs.billText" } : { key: "text" }
  ]

  const sections: Record<TabKey, ReactNode> = {
    overview: (
      <>
        <OverviewTab
          bill={bill}
          draft={draft}
          hearings={hearings}
          heardAs={heardAs}
          topics={topics}
          filed={filed}
          counts={counts}
        />
        {/* A proposal's own page has this where it has one. */}
        {read && !thread && inCarriers.length > 0 && (
          <WhatHappened court={bill.court} id={bill.id} found={inCarriers} />
        )}
      </>
    ),
    testimony: (
      <TestimonyTab bill={bill} draft={draft} filed={filed} counts={counts} />
    ),
    hearing: (
      <HearingTab
        bill={bill}
        draft={draft}
        hearings={hearings}
        heardAs={heardAs}
        loading={hearingsLoading}
      />
    ),
    history: <HistoryTab bill={bill} />,
    amendments: amendments && (
      <AmendmentsTab
        court={bill.court}
        page={bill.id}
        amendments={amendments}
      />
    ),
    lobbying: <LobbyingTab bill={bill} />,
    text: <TextTab bill={bill} summary={!long} topics={topics} />
  }

  // The long page: land on the section the address names, by its fragment
  // or its tab. A roll call or a testimony filter in the address scrolls to
  // itself (RollCallList, TestimonyTab).
  const filtered = isFiltered(filters)
  useEffect(() => {
    if (!long) return
    const target =
      tabForHash(window.location.hash) ??
      (tab !== "overview" && !rollCallId && !filtered ? tab : undefined)
    // At once, not in a glide: sections above are still loading, and the
    // browser holds a section it has reached in place as they grow.
    if (target)
      document
        .getElementById(sectionId(target))
        ?.scrollIntoView?.({ behavior: "instant" })
    // Only on arriving at the long page or at another tab's address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [long, tab])

  // The tabs: a link to a section of the long page opens that section's tab.
  useEffect(() => {
    if (phone !== false) return
    const named = tabForHash(window.location.hash)
    if (named && tabs.some(({ key }) => key === named)) setTab(named)
    // Only once the window is known not to be a phone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone])

  return (
    <BillLayoutContext.Provider value={layout}>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
      </Head>
      {isPendingUpgrade && <PendingUpgradeBanner />}
      {!isCurrentCourt(bill.court) && (
        <PageBanner>
          {t("bill.old_session_years", {
            session: sessionYears(bill.court)
          })}
        </PageBanner>
      )}
      {isBallotMeasure && (
        <PageBanner>{t("bill.ballot_initiative")}</PageBanner>
      )}
      <ConferenceBanner conference={conference} />

      <Page>
        <BillHeader
          bill={bill}
          isBallotMeasure={isBallotMeasure}
          draft={draft}
          hearings={hearings}
          proposal={proposal}
        />
        {/* The way back up to the bill's issue and the proposal it is one
            number of, as on the page this one replaces. */}
        {flags.issuePages && <PartOfThread bill={bill} thread={thread} />}
        {/* The jump links come before the testimony panel, and stay at the
            top of the window from there down. */}
        {long && <BillTabs tabs={tabs} />}
        <Layout>
          <div style={{ gridArea: "form" }}>
            <TestimonyFormPanel
              bill={bill}
              signedOutAsButton={phone === true}
              writesOn={writesOn(proposal)}
            />
          </div>
          <div style={{ gridArea: "main" }}>
            {long ? (
              tabs.map(({ key }) => (
                <Section key={key} id={sectionId(key)}>
                  {sections[key]}
                </Section>
              ))
            ) : (
              <>
                <BillTabs tabs={tabs} />
                {sections[tab]}
              </>
            )}
          </div>
          {flags.legislatorBrief && (
            <div style={{ gridArea: "brief" }}>
              <BriefLink court={bill.court} billId={bill.id} className="mt-4" />
            </div>
          )}
          {oneTracker
            ? // "Where it stands" is the page's one tracker. The Overview has
              // it; beside the other tabs it takes the Bill Tracker's place,
              // so the steps stay in view on every tab as they were.
              !long &&
              tab !== "overview" && (
                <div style={{ gridArea: "tracker" }} className="mt-4">
                  <WhereItStandsPanel
                    bill={bill}
                    hasHearing={hasHearing}
                    hearingDate={
                      hearingIso ? formatHistoryDate(hearingIso) : undefined
                    }
                    hearingIso={hearingIso}
                  />
                </div>
              )
            : flags.billTracker && (
                <div style={{ gridArea: "tracker" }}>
                  {/* The tracker's own stages, in the words the rest of the
                    page uses for where a bill stands. */}
                  <BillTrackerConnectedView
                    bill={bill}
                    className="mt-4"
                    stageName={stage =>
                      t(stageWords(BILL_TRACKER_STAGES[stage]))
                    }
                  />
                </div>
              )}
        </Layout>
      </Page>
    </BillLayoutContext.Provider>
  )
}
