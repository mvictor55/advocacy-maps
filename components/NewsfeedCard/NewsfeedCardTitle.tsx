import { useTranslation } from "next-i18next"
import { ReactElement } from "react"
import CardBootstrap from "react-bootstrap/Card"
import { usePublicProfile } from "components/db"
import { formatBillId } from "components/formatting"
import { Internal } from "components/links"
import { hearingHref } from "components/issues/catalog"
import { shortName } from "components/issues/hearingNames"
import { shortTitle } from "components/issues/shortTitle"
import type {
  CosignedEditNews,
  NewNumbersNews,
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
  followedThrough?: string
  header?: string
  /** Set on news of a proposal or hearing the reader follows, whose name is
   * `header` */
  newNumbers?: NewNumbersNews
  /** The stance of testimony on a bill, which the headline is worded by */
  position?: string
  subheader?: string
  /** Set on news of a sub-issue the reader follows, whose name is `header` */
  subIssue?: SubIssueNews
  timestamp?: string
  imgSrc?: string
  inHeaderElement?: ReactElement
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
    isBillMatch,
    isBallotQuestionMatch,
    isConferenceMatch,
    isUserMatch,
    newNumbers,
    position,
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
          newNumbers={newNumbers}
          position={position}
          subheader={subheader}
          subIssue={subIssue}
          type={type}
        />
        {isNewsfeed &&
        !subIssue &&
        !newNumbers &&
        !cosignedEdit &&
        type !== "billChange" ? (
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
    case "billChange":
    case "subIssue":
    case "newNumbers":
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
    newNumbers,
    position,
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
    ? cosigned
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
    // A bill the reader testified on, by its number and its title.
    case "billChange":
      return (
        <CardBootstrap.Title
          className={`align-items-start fs-6 lh-sm mb-1 text-secondary`}
        >
          {billId && (
            <Internal href={`/bills/${court}/${billId}`}>
              <strong>{formatBillId(billId)}</strong>
            </Internal>
          )}{" "}
          {shortTitle(header ?? "")}
        </CardBootstrap.Title>
      )
    default:
      return (
        <CardBootstrap.Title
          className={`align-items-start fs-6 lh-sm mb-1 text-secondary`}
        >
          {/* A proposal goes by its bill's title, a hearing by its name, each
              as the profile's Following tab shortens it. A closed sub-issue
              has no page. */}
          {newNumbers ? (
            <Internal href={newNumbers.path}>
              <strong>
                {newNumbers.group === "thread"
                  ? shortTitle(header ?? "")
                  : shortName(header ?? "")}
              </strong>
            </Internal>
          ) : subIssue && subIssue.change !== "closed" ? (
            <Internal
              href={hearingHref(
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
        t("newsfeed.through", { name: followedThrough })}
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
