import ErrorPage from "next/error"
import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useMemo } from "react"
import styled from "styled-components"

import * as links from "../links"

import { useLegislatorClaim } from "./claim"
import { ClaimMarker, ClaimPrompt } from "./ClaimStatus"
import { CommitteeName } from "./CommitteeName"
import { ProfileRecordProvider } from "./data/ProfileRecord"
import { useLoadProfileRecord } from "./data/useLoadProfileRecord"
import { DataSources } from "./DataSources"

import {
  Bluesky,
  DistrictLabel,
  formatPhoneNumber,
  LinkedIn,
  Mastodon,
  PartyLabel,
  Twitter
} from "./LegislatorComponents"
import { LegislatorSidebar } from "./LegislatorSidebar"
import { LegislatorTools, MyOfficeLink } from "./LegislatorTools"
import { LegislatorTabs } from "./LegislatorTabs"
import { shortTitle } from "./names"
import { Chip, tapTarget } from "./ProfileUi"

import { useAuth } from "components/auth"
import {
  rememberAsked,
  signInHref,
  useSignInResumeFlag
} from "components/auth/signInResume"
import { useFlags } from "components/featureFlags"
import { Col, Container, Row, Spinner } from "components/bootstrap"
import { useDistrict, useDistrictProfile, useMember } from "components/db"
import { useMembersFinance } from "components/db/membersFinance"
import { FollowUserButton } from "components/shared/FollowButton"
import { profileTopicName } from "components/shared/FollowingQueries"
import { OutlineButton } from "components/buttons"
import LearnBreadcrumb from "components/learn/LearnBreadcrumb"
import { CircleImage } from "components/shared/LabeledIcon"

const ButtonContainer = styled(Col).attrs(props => ({
  className: `col-12 justify-content-md-end ${props.className}`,
  md: `3`,
  sm: `4`
}))`
  width: max-content;
`

const HeaderBlock = styled.div.attrs(props => ({
  className: `d-flex flex-wrap justify-content-between ${props.className}`
}))`
  background-color: white;
  border: 1px var(--maple-card-outline, #b8c0c9) solid;
  border-radius: 5px;
  margin-top: 8px;
  padding: 16px;
`

/* The page's main heading, kept at the size and spacing it had as plain
   text. */
const HeaderName = styled.h1`
  font-size: 26px;
  font-weight: 700;
  line-height: 1.5;
  color: #0b0a3e;
  margin: 0;
`

/* Around the breadcrumb and the "Sign in to follow" link: on a phone their
   links are tall enough to press with a thumb. */
const TapLinks = styled.div`
  a {
    ${tapTarget}
  }
`

/* A role in the header. A long one ("House Chair, House Committee on
   Intergovernmental Affairs") wraps inside its pill, where it ran off the
   side of a phone's screen. */
const RoleChip = styled(Chip)`
  white-space: normal;
`

const RoleLine = styled.div.attrs(props => ({
  className: `mb-2 ${props.className}`
}))`
  color: #6c757d;
  font-size: 14px;
`

const PhoneNum = styled.span`
  color: #6c757d;
`

const SocialLine = styled.div.attrs(props => ({
  className: `d-flex flex-wrap mb-2 ${props.className}`
}))`
  font-size: 12px;
  text-decoration: none;

  /* On a phone, one to a line in place of the dots between them, with each
     link tall enough to press with a thumb. A long address wraps. */
  a {
    ${tapTarget}
  }

  @media (max-width: 767.98px) {
    flex-direction: column;
    overflow-wrap: anywhere;

    .px-2 {
      display: none;
    }

    /* The social icons. */
    a.pe-2 {
      justify-content: center;
      min-width: 44px;
    }
  }
`

const StatBlock = styled(Col).attrs(props => ({
  className: `d-flex col-4 flex-grow-1 ${props.className}`,
  md: `2`
}))`
  background-color: white;
  border: 1px var(--maple-card-outline, #b8c0c9) solid;
  border-radius: 5px;
  margin-top: 4px;
  padding: 16px;
`

const StatLine = styled(Row).attrs(props => ({
  className: `text-nowrap ${props.className}`
}))`
  font-size: 12px;
`

const StatNum = styled.div.attrs(props => ({
  className: `mx-auto ${props.className}`
}))`
  color: #1a3185;
  font-size: 22px;
  font-weight: 700;
  width: max-content;
`

export function LegislatorProfilePage({
  court,
  memberCode
}: {
  court: number
  memberCode: string
}) {
  const { user } = useAuth()
  const { member, loading: memberLoading } = useMember(court, memberCode)
  const { district, loading: districtLoading } = useDistrict(
    court,
    member?.Branch,
    member?.District
  )
  const { districtProfile } = useDistrictProfile(
    court,
    member?.Branch,
    member?.District
  )
  const { finance } = useMembersFinance(court, memberCode)
  const { t } = useTranslation("legislators")
  const {
    askMaple,
    legislatorBrief,
    myOffice,
    issuePages,
    issuesEverywhere,
    legislators,
    districtProfile: showDistrictProfile
  } = useFlags()

  // The account that manages this page, if the legislator's office has
  // claimed it (./claim.ts). The tabs and sidebar take it in the shape the
  // page has always passed down: the profile in a list, and the account's id.
  const claim = useLegislatorClaim(memberCode)
  const legislatorId = claim?.uid ?? ""
  const { asPath } = useRouter()
  const signInResume = useSignInResumeFlag()
  const legislatorData = useMemo<any[]>(
    () => (claim ? [claim.profile] : []),
    [claim]
  )
  const committeeCodes = useMemo(
    () => (member?.Committees ?? []).map(c => c.CommitteeCode),
    [member]
  )
  // Committees, their hearings and floor votes, read once and shared with
  // the tabs and the sidebar.
  const record = useLoadProfileRecord(court, memberCode, committeeCodes)
  const chairs =
    record.committees.status === "ready"
      ? record.committees.value.filter(c => c.role !== "member")
      : []

  if (memberLoading) {
    return (
      <Row>
        <Spinner animation="border" className="mx-auto" />
      </Row>
    )
  }

  if (!member) {
    return <ErrorPage statusCode={404} withDarkMode={false} />
  }

  const title = shortTitle(member)

  return (
    <Container className="my-3 legislator-profile-page">
      {/* The Learn and About pages' breadcrumb (Home > Legislators > name).
          Legislators opens the legislators page, where there is one. */}
      <TapLinks>
        <LearnBreadcrumb
          eyebrow={t("legislators")}
          eyebrowHref={legislators ? "/legislators" : undefined}
          section={member.Name}
        />
      </TapLinks>

      <HeaderBlock>
        <CircleImage className="me-2">
          <img
            src={`https://malegislature.gov/Legislators/Profile/170/${member.MemberCode}.jpg`}
            alt={t("photoAlt", { name: member.Name })}
            className={`image`}
          />
        </CircleImage>

        {/* On a phone, under the photo at the full width, whatever it
            holds. */}
        <Col xs={12} sm>
          <Col className="d-flex" xs="6" sm="12">
            <links.External
              href={`https://malegislature.gov/Legislators/Profile/${member.MemberCode}`}
              className="text-decoration-none"
            >
              <HeaderName>{member.Name}</HeaderName>
            </links.External>
          </Col>

          <RoleLine>
            {member.Branch == "Senate" ? (
              <span>{t("stateSenator")}</span>
            ) : (
              <span>{t("stateRepresentative")}</span>
            )}
            {/* <span className="px-2">· Town</span> */}
          </RoleLine>

          <div className="d-flex flex-wrap gap-1 mb-2">
            <PartyLabel party={member.Party} />
            {/* Incumbent Label */}
            <DistrictLabel district={member.District} />
          </div>

          {/* Roles the Legislature records, and whether the legislator's
              office manages this page. */}
          <div className="d-flex flex-wrap gap-1 mb-2">
            {member.LeadershipPosition && (
              <RoleChip $tone="blue">{member.LeadershipPosition}</RoleChip>
            )}
            {chairs.map(c => (
              <RoleChip key={c.code} $tone="blue">
                {t(`committeeRole.${c.role}`)},{" "}
                <CommitteeName
                  court={court}
                  code={c.code}
                  hasBills={c.hasBills}
                >
                  {c.name}
                </CommitteeName>
              </RoleChip>
            ))}
            <ClaimMarker claim={claim} title={title} />
          </div>

          <SocialLine>
            <div>
              <links.External
                href={`mailto:${member.EmailAddress}`}
                className="text-decoration-none"
              >
                {member.EmailAddress}
              </links.External>
            </div>

            {legislatorData[0]?.website ? (
              <div>
                <span className="px-2">·</span>
                <links.External
                  href={`https://${legislatorData[0].website}`}
                  className="text-decoration-none"
                >
                  {legislatorData[0].website}
                </links.External>
              </div>
            ) : (
              <div>
                <span className="px-2">·</span>
                <links.External
                  href={`https://malegislature.gov/Legislators/Profile/${member.MemberCode}`}
                >
                  {`malegislature.gov/Legislators/Profile/${member.MemberCode}`}
                </links.External>
              </div>
            )}

            {member.PhoneNumber ? (
              <div>
                <span className="px-2">·</span>
                <PhoneNum>{formatPhoneNumber(member.PhoneNumber)}</PhoneNum>
              </div>
            ) : (
              <></>
            )}

            {member.RoomNumber ? (
              <div>
                <span className="px-2">·</span>
                <PhoneNum>{t("room", { room: member.RoomNumber })}</PhoneNum>
              </div>
            ) : (
              <></>
            )}

            <div>
              {legislatorData[0]?.social?.twitter ||
              legislatorData[0]?.social?.linkedIn ||
              legislatorData[0]?.social?.blueSky ||
              legislatorData[0]?.social?.mastodon ? (
                <span className="px-2">·</span>
              ) : (
                <></>
              )}

              {legislatorData[0]?.social?.twitter ? (
                <a
                  href={legislatorData[0].social.twitter}
                  className="pe-2"
                  rel="noreferrer"
                  target="_blank"
                  title="Twitter/X"
                >
                  <Twitter />
                </a>
              ) : (
                <></>
              )}

              {legislatorData[0]?.social?.linkedIn ? (
                <a
                  href={legislatorData[0].social.linkedIn}
                  className="pe-2"
                  rel="noreferrer"
                  target="_blank"
                  title="linkedIn"
                >
                  <LinkedIn />
                </a>
              ) : (
                <></>
              )}

              {legislatorData[0]?.social?.blueSky ? (
                <a
                  href={legislatorData[0].social.blueSky}
                  className="pe-2"
                  rel="noreferrer"
                  target="_blank"
                  title="Bluesky"
                >
                  <Bluesky />
                </a>
              ) : (
                <></>
              )}

              {legislatorData[0]?.social?.mastodon ? (
                <a
                  href={legislatorData[0].social.mastodon}
                  className="pe-2"
                  rel="noreferrer"
                  target="_blank"
                  title="Mastodon"
                >
                  <Mastodon />
                </a>
              ) : (
                <></>
              )}
            </div>
          </SocialLine>
        </Col>

        <ButtonContainer>
          {user && legislatorId ? (
            <div className="mb-2">
              <FollowUserButton profileId={legislatorId} />
            </div>
          ) : legislatorId ? (
            <TapLinks className="mb-2">
              {/* With signInResume on, the log-in page names the follow
                  and leads back here with it made
                  (components/auth/signInResume.ts). */}
              <links.Internal
                href={signInResume ? signInHref(asPath, "follow") : "/login"}
                onClick={() =>
                  signInResume &&
                  rememberAsked({
                    action: "follow",
                    target: profileTopicName(legislatorId),
                    name: member.Name,
                    path: asPath
                  })
                }
              >
                {t("signInToFollow")}
              </links.Internal>
            </TapLinks>
          ) : (
            <></>
          )}
          {/* The shared outline button, at the standard size, with a 2px
              border. */}
          <OutlineButton
            href={`mailto:${member.EmailAddress}`}
            label={t("contact")}
            className="fw-bold border-2"
            // Blue: outline buttons otherwise have a pale grey edge
            // (styles/globals.css).
            style={
              {
                "--bs-btn-border-color": "var(--maple-brand-primary)"
              } as React.CSSProperties
            }
          />
        </ButtonContainer>

        <ClaimPrompt claim={claim} memberCode={memberCode} title={title} />
      </HeaderBlock>

      {/* The legislator, on their own claimed page: the way in to My office,
          or, where that is off, to Ask MAPLE and the research brief. */}
      {claim &&
        user?.uid === claim.uid &&
        (myOffice ? (
          <MyOfficeLink />
        ) : (
          <LegislatorTools
            court={court}
            sponsoredBills={member.SponsoredBills}
            askMaple={askMaple}
            brief={legislatorBrief}
          />
        ))}

      <div className="d-flex flex-wrap gap-2 justify-content-between mt-2">
        <StatBlock>
          <Col className="flex-grow-0 mx-auto">
            <StatNum>{member.SponsoredBills.length}</StatNum>
            <StatLine>{t("billsSponsored")}</StatLine>
          </Col>
        </StatBlock>
        <StatBlock>
          <Col className="flex-grow-0 mx-auto">
            <StatNum>{member.CoSponsoredBills.length}</StatNum>
            <StatLine>{t("cosponsored")}</StatLine>
          </Col>
        </StatBlock>
        <StatBlock>
          <Col className="flex-grow-0 mx-auto">
            <StatNum>{committeeCodes.length}</StatNum>
            <StatLine>{t("committeesCount")}</StatLine>
          </Col>
        </StatBlock>
        {/* Shown once OCPF has a report for the legislator. */}
        {finance?.totalRaised != null && (
          <StatBlock>
            <Col className="flex-grow-0 mx-auto">
              <StatNum>
                {"$" + Math.round(finance.totalRaised).toLocaleString()}
              </StatNum>
              <StatLine>{t("fundsRaised")}</StatLine>
            </Col>
          </StatBlock>
        )}
      </div>

      <ProfileRecordProvider record={record}>
        <Row className={`mt-4`}>
          <Col md="9">
            <LegislatorTabs
              byIssue={issuePages && issuesEverywhere}
              claimed={claim === undefined ? undefined : !!claim}
              court={court}
              district={district}
              districtLoading={districtLoading}
              districtProfile={
                showDistrictProfile ? districtProfile : undefined
              }
              legislatorData={legislatorData}
              legislatorId={legislatorId}
              member={member}
              name={member.Name}
              finance={finance}
              memberCode={memberCode}
            />
          </Col>
          <Col md="3">
            <LegislatorSidebar
              committeeList={member.Committees}
              court={court}
              legislatorData={legislatorData}
              legislatorId={legislatorId}
              memberCode={memberCode}
              sponsoredBills={member.SponsoredBills}
            />
          </Col>
        </Row>
      </ProfileRecordProvider>

      <DataSources claimed={!!claim} title={title} />
    </Container>
  )
}
