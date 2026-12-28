import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useEffect, useState } from "react"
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

const tabCategoryFromPath = (path: string): TabCategory => {
  const hash = path.split("#", 2)[1]
  return isTabCategory(hash) ? hash : tabCategories.priorities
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

const TabNavLink = styled(Nav.Link).attrs(props => ({
  className: `rounded-top m-0 p-0 ${props.className}`
}))`
  color: #6c757d;

  &.active {
    color: #1a3185;
    font-weight: bold;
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
    <Nav.Item className={`flex-lg-fill ${className}`} key={tab.eventKey}>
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
  const [activeTab, setActiveTab] = useState<TabCategory>(
    tabCategories.priorities
  )

  const testimonyLocked = !claimed

  const isOpen = (tab: TabCategory) =>
    !HIDDEN_TABS.includes(tab) &&
    !(tab === tabCategories.testimony && testimonyLocked)

  useEffect(() => {
    if (router.isReady) setActiveTab(tabCategoryFromPath(router.asPath))
  }, [router.asPath, router.isReady])

  // A link to a tab that is hidden or locked shows the first tab instead.
  const shownTab = isOpen(activeTab) ? activeTab : tabCategories.priorities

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
        <TabNavWrapper>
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
        </TabNavWrapper>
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
