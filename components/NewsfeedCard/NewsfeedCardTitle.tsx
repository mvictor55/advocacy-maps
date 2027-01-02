import { useTranslation } from "next-i18next"
import { ReactElement } from "react"
import CardBootstrap from "react-bootstrap/Card"
import { usePublicProfile } from "components/db"
import { formatBillId } from "components/formatting"
import { Internal } from "components/links"
import { partHref } from "components/issues/address"
import { shortTitle } from "components/issues/shortTitle"
import type { Through } from "components/shared/useFollowedGroups"
import type {
  CosignedEditNews,
  MovedOnNews,
  SubIssueNews
} from "../Newsfeed/NotificationProps"

interface NewsfeedCardTitleProps {
  authorUid?: string
  billId?: string
  /** Set on testimony to a committee of conference: its conference page */
  conferenceHref?: string
  /** The conference's name, for a reader who follows it */
  conferenceName?: string | null
  /** The testimony cosigns another */
  cosigned?: boolean
  /** Set on news of an edit to testimony the reader cosigned */
  cosignedEdit?: CosignedEditNews
  court?: string
  /** The proposal or sub-issue the reader follows the bill through */
  followedThrough?: Through
  header?: string
  /** Set on news of followed bills that went into others: `header` is the name
   * of what they are followed through */
  movedOn?: MovedOnNews
  /** Set on news of a followed proposal, in a bill that carries it or with bills
   * taken out of it: its page */
  proposalHref?: string
  /** The stance of testimony on a bill, which the headline is worded by */
  position?: string
  subheader?: string
  /** Set on news of a sub-issue the reader follows, whose name is `header` */
  subIssue?: SubIssueNews
  timestamp?: string
  imgSrc?: string
  inHeaderElement?: ReactElement
  /** The testimony is a cosign of the reader's own */
  isAuthorMatch?: boolean
  isBallotQuestionMatch?: boolean
  isBillMatch?: boolean
  isConferenceMatch?: boolean
  isUserMatch?: boolean
  type?: string
  userRole?: string
  isNewsfeed?: string
}

export const NewsfeedCardTitle = (props: NewsfeedCardTitleProps) => {
  const {
    authorUid,
    billId,
    conferenceHref,
    conferenceName,
    cosigned,
    cosignedEdit,
    court,
    followedThrough,
    header,
    isAuthorMatch,
    isBillMatch,
    isBallotQuestionMatch,
    isConferenceMatch,
    isUserMatch,
    movedOn,
    position,
    proposalHref,
    subheader,
    subIssue,
    type,
    userRole,
    isNewsfeed
  } = props

  return (
    <CardBootstrap.Body className={`align-items-center d-flex px-2 pt-2 pb-0`}>
      <CardHeaderImg type={type} userRole={userRole} />
      <CardBootstrap.Body className="px-3 py-0">
        <CardTitleHeadline
          authorUid={authorUid}
          billId={billId}
          conferenceHref={conferenceHref}
          cosigned={cosigned}
          cosignedEdit={cosignedEdit}
          court={court}
          header={header}
          isAuthorMatch={isAuthorMatch}
          movedOn={movedOn}
          proposalHref={proposalHref}
          position={position}
          subheader={subheader}
          subIssue={subIssue}
          type={type}
        />
        {isNewsfeed &&
        !subIssue &&
        !movedOn &&
        !proposalHref &&
        !cosignedEdit &&
        !isAuthorMatch ? (
          <CardTitleFollowing
            billId={billId}
            conferenceName={conferenceName}
            followedThrough={followedThrough}
            header={header}
            isConferenceMatch={isConferenceMatch}
            isBallotQuestionMatch={isBallotQuestionMatch}
            subheader={subheader}
            isBillMatch={isBillMatch}
            isUserMatch={isUserMatch}
            type={type}
          />
        ) : (
          <></>
        )}
      </CardBootstrap.Body>
    </CardBootstrap.Body>
  )
}

const CardHeaderImg = (props: NewsfeedCardTitleProps) => {
  const { type, userRole } = props

  let avatar = `individualUser.svg`
  if (userRole == `organization`) {
    avatar = `OrganizationUser.svg`
  }

  switch (type) {
    case "testimony":
    case "cosignedEdit":
      return (
        <div className="justify-content-middle d-flex flex-column align-items-center">
          <img alt="capitol building" src={avatar} width="32" height="32" />
        </div>
      )
    case "bill":
    case "subIssue":
    case "movedOn":
    case "takenOut":
    case "carried":
      return (
        <div className="justify-content-middle d-flex flex-column align-items-center">
          <img
            alt="capitol building"
            src={`/images/bill-capitol.svg`}
            width="32"
            height="32"
          />
        </div>
      )
    default:
      return <></>
  }
}

/** What testimony on a bill did. A neutral stance, or none, takes no side. */
const testimonyAction = (position?: string) => {
  switch (position) {
    case "endorse":
      return "newsfeed.endorsed"
    case "oppose":
      return "newsfeed.opposed"
    default:
      return "newsfeed.testified"
  }
}

const CardTitleHeadline = (props: NewsfeedCardTitleProps) => {
  const {
    authorUid,
    billId,
    conferenceHref,
    cosigned,
    cosignedEdit,
    court,
    header,
    isAuthorMatch,
    movedOn,
    position,
    proposalHref,
    subheader,
    subIssue,
    type
  } = props
  const { t } = useTranslation("common")
  // The author's name links to their profile only where the reader can see
  // it, as on a bill's testimony; a private author's name is plain.
  const profile = usePublicProfile(authorUid)
  const linkToProfile = !!profile.result
  const action = cosignedEdit
    ? cosignedEdit.carriesOver
      ? "newsfeed.cosigned_edit.title"
      : "newsfeed.cosigned_edit.title_sides"
    : !conferenceHref
    ? isAuthorMatch
      ? "newsfeed.your_cosign"
      : cosigned
      ? "newsfeed.billCosign"
      : testimonyAction(position)
    : cosigned
    ? "newsfeed.conferenceCosign"
    : "newsfeed.conferenceInput"

  switch (type) {
    case "testimony":
    case "cosignedEdit":
      return (
        <>
          {header && subheader && (
            <CardBootstrap.Title
              className={`align-items-start fs-6 lh-sm mb-1 text-secondary`}
            >
              <strong>
                {linkToProfile ? (
                  <Internal href={`/profile?id=${authorUid}`}>
                    {subheader}
                  </Internal>
                ) : (
                  subheader
                )}
              </strong>

              {t(action)}
              <a href={conferenceHref ?? `/bills/${court}/${billId}`}>
                {billId && <strong>{formatBillId(billId)}</strong>}
              </a>
            </CardBootstrap.Title>
          )}
        </>
      )
    case "bill":
      return (
        <>
          {header && (
            <CardBootstrap.Title
              className={`align-items-start fs-6 lh-sm mb-1 text-secondary`}
            >
              {billId && (
                <a href={`/bills/${court}/${billId}`}>
                  <strong>{formatBillId(billId)}</strong>
                </a>
              )}{" "}
              {subheader && (
                <>
                  {t("newsfeed.actionUpdate")}
                  {subheader}
                </>
              )}
            </CardBootstrap.Title>
          )}
        </>
      )
    default:
      return (
        <CardBootstrap.Title
          className={`align-items-start fs-6 lh-sm mb-1 text-secondary`}
        >
          {/* A proposal goes by its bill's title, as the profile's Following tab
              shortens it. A closed sub-issue has no page. */}
          {proposalHref ? (
            // A plain link: the proposal's page may have moved since, and only
            // the browser keeps the place on the page when it is sent on.
            <a href={proposalHref}>
              <strong>{shortTitle(header ?? "")}</strong>
            </a>
          ) : movedOn ? (
            <strong>
              {movedOn.group === "subIssue" ? header : shortTitle(header ?? "")}
            </strong>
          ) : subIssue && subIssue.change !== "closed" ? (
            <Internal
              href={partHref(
                Number(court),
                subIssue.issueId,
                subIssue.subIssueId
              )}
            >
              <strong>{header}</strong>
            </Internal>
          ) : (
            <strong>{header}</strong>
          )}
        </CardBootstrap.Title>
      )
  }
}

const THROUGH = {
  thread: "newsfeed.through_proposal",
  subIssue: "newsfeed.through"
} as const

const CardTitleFollowing = (props: NewsfeedCardTitleProps) => {
  const {
    billId,
    conferenceName,
    followedThrough,
    header,
    isBallotQuestionMatch,
    isBillMatch,
    isConferenceMatch,
    isUserMatch,
    subheader,
    type
  } = props
  const { t } = useTranslation("common")
  const bill = billId && (
    <>
      <strong>{formatBillId(billId)}</strong>
      {isBillMatch &&
        followedThrough &&
        t(THROUGH[followedThrough.type], { name: followedThrough.name })}
    </>
  )

  if (type == ``) {
    return <></>
  } else if (type === `ballotQuestion`) {
    return (
      <>
        {header && (
          <CardBootstrap.Title
            className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
          >
            {isBallotQuestionMatch ? (
              <>{t("newsfeed.follow")}</>
            ) : (
              <>{t("newsfeed.notFollow")}</>
            )}
            <strong>{header}</strong>
          </CardBootstrap.Title>
        )}
      </>
    )
  } else if (type === `bill`) {
    return (
      <>
        {header && (
          <CardBootstrap.Title
            className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
          >
            {isBillMatch ? (
              <>{t("newsfeed.follow")}</>
            ) : (
              <>{t("newsfeed.notFollow")}</>
            )}
            {bill}
          </CardBootstrap.Title>
        )}
      </>
    )
  } else if (isConferenceMatch) {
    return (
      <CardBootstrap.Title
        className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
      >
        {t("newsfeed.follow")}
        <strong>{conferenceName || header}</strong>
        {isUserMatch && (
          <>
            {t("newsfeed.and")}
            {subheader}
          </>
        )}
      </CardBootstrap.Title>
    )
  } else if (isBillMatch && isUserMatch) {
    return (
      <CardBootstrap.Title
        className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
      >
        {t("newsfeed.follow")}
        {bill}
        {t("newsfeed.and")}
        {subheader}
      </CardBootstrap.Title>
    )
  } else if (isBillMatch === true && isUserMatch === false) {
    return (
      <CardBootstrap.Title
        className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
      >
        {t("newsfeed.follow")}
        {bill}
      </CardBootstrap.Title>
    )
  } else if (isBillMatch === false && isUserMatch === true) {
    return (
      <CardBootstrap.Title
        className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
      >
        {t("newsfeed.follow")}
        {subheader}
      </CardBootstrap.Title>
    )
  } else {
    return (
      <CardBootstrap.Title
        className={`align-items-start fs-6 lh-sm mb-1 text-body-tertiary`}
      >
        {t("newsfeed.notFollowEither")}
        {billId && <strong>{formatBillId(billId)}</strong>}
        {t("newsfeed.or")}
        {subheader}
      </CardBootstrap.Title>
    )
  }
}

export default NewsfeedCardTitle
