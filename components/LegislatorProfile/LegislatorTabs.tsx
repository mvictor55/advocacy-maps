import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useEffect, useRef, useState } from "react"
import { TabPane } from "react-bootstrap"
import TabContainer from "react-bootstrap/TabContainer"
import styled from "styled-components"

import { Container, Nav } from "../bootstrap"
import { BillsTab } from "./TabComponents/BillsTab"
import { DistrictTab } from "./TabComponents/DistrictTab"
import { ElectionsTab } from "./TabComponents/ElectionsTab"
import { FinanceTab } from "./TabComponents/FinanceTab"
import { shortTitle } from "./names"
import { PrioritiesTab } from "./TabComponents/PrioritiesTab"
import { RecentActivity } from "./TabComponents/RecentActivity"
import { TestimonyTab } from "./TabComponents/TestimonyTab"
import { VotesTab } from "./TabComponents/VotesTab"

import { District, DistrictProfile } from "components/db"
import {
  StyledTabContent,
  TabNavWrapper,
  TabType
} from "components/EditProfilePage/StyledEditProfileComponents"
import { MembersFinance } from "components/db/membersFinance"
import { MemberContent } from "components/db"

const tabCategories = {
  priorities: "priorities",
  bills: "bills",
  elections: "elections",
  finance: "finance",
  district: "district",
  testimony: "testimony",
  votes: "votes"
} as const
type TabCategory = (typeof tabCategories)[keyof typeof tabCategories]

const isTabCategory = (value?: string | null): value is TabCategory =>
  Object.values(tabCategories).some(category => category === value)

/** The tab an address asks for, if it names one. */
const tabCategoryFromPath = (path: string): TabCategory | undefined => {
  const hash = path.split("#", 2)[1]
  return isTabCategory(hash) ? hash : undefined
}

/** Tabs with nothing to show yet. Their links (`#elections`) open the first
 * tab until they have content; to bring one back, take it off this list. */
const HIDDEN_TABS: readonly TabCategory[] = [tabCategories.elections]

const LockIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
    className="ms-1"
  >
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

/** The tabs in one row at every width. On a phone the row scrolls sideways
 * rather than stacking into a column. */
const TabsRow = styled(TabNavWrapper)`
  && {
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .nav-item {
    flex: 0 0 auto;
  }

  @media (min-width: 992px) {
    .nav-item {
      flex: 1 1 auto;
    }
  }
`

const TabNavLink = styled(Nav.Link).attrs(props => ({
  className: `rounded-top m-0 p-0 ${props.className ?? ""}`
}))`
  /* 5.7 to 1 on the page's grey; Bootstrap's own grey is 4.4. */
  color: #5c636a;
  /* Tall enough to press with a thumb. */
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 2.75rem;

  p {
    padding: 0.5rem 0;
  }

  @media (max-width: 991.98px) {
    p {
      margin-left: 0.75rem !important;
      margin-right: 0.75rem !important;
    }
  }

  &.active {
    color: #1a3185;
    font-weight: bold;
  }

  /* The open tab is underlined as well as bold. */
  &.active hr {
    border-top: 3px solid #1a3185;
    opacity: 1;
  }

  /* A tab that isn't open to anyone yet (Testimony on an unclaimed page). */
  &.disabled {
    color: #9aa1a9;
    cursor: not-allowed;
    pointer-events: auto;
  }
`

const TabNavItem = ({
  tab,
  i: i,
  className,
  lockedHint
}: {
  tab: TabType
  i: number
  className?: string
  /** Set for a tab that can't be opened yet: why, shown on hover. */
  lockedHint?: string
}) => {
  return (
    <Nav.Item className={`flex-lg-fill ${className ?? ""}`} key={tab.eventKey}>
      <TabNavLink
        eventKey={tab.eventKey}
        className={`rounded-top m-0 p-0`}
        disabled={!!lockedHint}
        title={lockedHint}
      >
        <p className={`fs-6 my-0 text-nowrap ${i === 0 ? "" : "mx-4"}`}>
          {tab.title}
          {lockedHint && <LockIcon />}
        </p>
        <hr className={`my-0`} />
      </TabNavLink>
    </Nav.Item>
  )
}

export function LegislatorTabs({
  byIssue,
  claimed,
  court,
  district,
  districtLoading,
  districtProfile,
  legislatorData,
  legislatorId,
  member,
  name,
  finance,
  memberCode
}: {
  /** Whether priorities and bills are filed under MAPLE's issues in place of
   * the older topic tags (the issuesEverywhere flag). */
  byIssue?: boolean
  /** Whether the legislator's office has claimed the page; `undefined` while
   * that is being read. The Testimony tab opens only on a claimed page. */
  claimed?: boolean
  court: number
  district?: District | undefined
  districtLoading?: boolean
  districtProfile?: DistrictProfile
  legislatorData: any[]
  legislatorId: string
  member: MemberContent
  name: string
  finance?: MembersFinance
  memberCode: string
}) {
  const router = useRouter()
  const { t } = useTranslation("legislators")
  // The tab the address or the reader asked for, if any.
  const [activeTab, setActiveTab] = useState<TabCategory>()
  const tabsRow = useRef<HTMLDivElement>(null)

  const testimonyLocked = !claimed

  const isOpen = (tab: TabCategory) =>
    !HIDDEN_TABS.includes(tab) &&
    !(tab === tabCategories.testimony && testimonyLocked)

  useEffect(() => {
    if (router.isReady) setActiveTab(tabCategoryFromPath(router.asPath))
  }, [router.asPath, router.isReady])

  // A claimed page opens on the office's priorities. An unclaimed one has
  // none to show, so it opens on the legislator's bills; its Priorities tab
  // is still there.
  const openingTab = claimed ? tabCategories.priorities : tabCategories.bills

  // A link to a tab that is hidden or locked shows the opening tab instead.
  const shownTab = activeTab && isOpen(activeTab) ? activeTab : openingTab

  // On a phone the tabs scroll sideways: keep the open one in view.
  useEffect(() => {
    tabsRow.current
      ?.querySelector<HTMLElement>(".nav-link.active")
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }, [shownTab])

  const handleTabSelect = (nextTab: string | null) => {
    if (!isTabCategory(nextTab) || !isOpen(nextTab)) return

    setActiveTab(nextTab)

    const [path, currentHash] = router.asPath.split("#", 2)
    if (currentHash === nextTab) return

    void router.push(`${path}#${nextTab}`, undefined, {
      shallow: true,
      scroll: false
    })
  }

  const allTabs = [
    {
      title: t("tabs.priorities"),
      eventKey: tabCategories.priorities,
      content: (
        <>
          <PrioritiesTab
            claimed={claimed}
            legislatorData={legislatorData}
            legislatorId={legislatorId}
            title={shortTitle({ Branch: member.Branch, Name: name })}
            issuesCourt={byIssue ? court : undefined}
          />
          <RecentActivity court={court} member={member} />
        </>
      )
    },
    {
      title: t("tabs.bills"),
      eventKey: tabCategories.bills,
      content: <BillsTab member={member} byIssue={byIssue} />
    },
    {
      title: t("tabs.elections"),
      eventKey: tabCategories.elections,
      content: <ElectionsTab />
    },
    {
      title: t("tabs.finance"),
      eventKey: tabCategories.finance,
      content: <FinanceTab finance={finance} />
    },
    {
      title: t("tabs.district"),
      eventKey: tabCategories.district,
      content: (
        <DistrictTab
          district={district}
          loading={districtLoading}
          profile={districtProfile}
        />
      )
    },
    {
      title: t("tabs.testimony"),
      eventKey: tabCategories.testimony,
      // Mounted only on a claimed page: it lists the legislator's own
      // testimony, which needs their account.
      content: testimonyLocked ? (
        <></>
      ) : (
        <TestimonyTab legislatorId={legislatorId} name={name} />
      )
    },
    {
      title: t("tabs.votes"),
      eventKey: tabCategories.votes,
      content: <VotesTab court={court} member={member} />
    }
  ]
  const tabs = allTabs.filter(tab => !HIDDEN_TABS.includes(tab.eventKey))

  return (
    <Container className={`p-0`}>
      <TabContainer activeKey={shownTab} onSelect={handleTabSelect}>
        <div ref={tabsRow}>
          <TabsRow>
            {tabs.map((tab, i) => (
              <TabNavItem
                key={i}
                tab={tab}
                i={i}
                lockedHint={
                  tab.eventKey === tabCategories.testimony && testimonyLocked
                    ? t("claim.lockedHint")
                    : undefined
                }
              />
            ))}
          </TabsRow>
        </div>
        <StyledTabContent>
          {tabs.map(t => (
            // A tab's content is read when the tab is first opened.
            <TabPane
              key={t.eventKey}
              title={t.title}
              eventKey={t.eventKey}
              mountOnEnter
            >
              {t.content}
            </TabPane>
          ))}
        </StyledTabContent>
      </TabContainer>
    </Container>
  )
}
