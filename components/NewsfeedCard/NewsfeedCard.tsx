import styled from "styled-components"
import { Timestamp } from "firebase/firestore"
import { Card as MapleCard } from "../Card/Card"
import { flags } from "../featureFlags"
import {
  NewsfeedBallotQuestionCardBody,
  NewsfeedBillCardBody,
  NewsfeedBillChangeCardBody,
  NewsfeedConferenceTestimonyCardBody,
  NewsfeedCosignedEditCardBody,
  NewsfeedBiggerBillCardBody,
  NewsfeedMovedOnCardBody,
  NewsfeedSubIssueCardBody,
  NewsfeedTakenOutCardBody,
  NewsfeedTestimonyCardBody
} from "./NewsfeedCardBody"
import NewsfeedCardTitle from "./NewsfeedCardTitle"
import { maple } from "components/links"
import type { Through } from "components/shared/useFollowedGroups"
import {
  BillChangeNews,
  CosignedEditNews,
  CosignOf,
  BiggerBillNews,
  MovedOnNews,
  SubIssueNews,
  TakenOutNews
} from "../Newsfeed/NotificationProps"

const Container = styled.div`
  max-width: 700px;
`

export const NewsfeedCard = (props: {
  authorUid?: string
  ballotQuestionId?: string
  ballotStatus?: string
  /** Set where a committee did something with the bill. */
  billChange?: BillChangeNews | null
  billId?: string
  bodyText: string
  conferenceId?: string | null
  conferenceName?: string | null
  /** Set on news of an edit to testimony the reader cosigned. */
  cosignedEdit?: CosignedEditNews
  cosignOf?: CosignOf | null
  court?: string
  /** The proposal or sub-issue the reader follows the bill through. */
  followedThrough?: Through
  header: string
  /** The testimony is a cosign of the reader's own. */
  isAuthorMatch?: boolean
  isBallotQuestionMatch?: boolean
  isBillMatch?: boolean
  isConferenceMatch?: boolean
  isUserMatch?: boolean
  /** Set on news of a proposal or hearing the reader follows. */
  movedOn?: MovedOnNews
  /** Set on news of bills taken out of a proposal the reader follows. */
  takenOut?: TakenOutNews
  /** Set on news of a followed proposal inside a bigger bill. */
  biggerBill?: BiggerBillNews
  position?: string
  subheader?: string
  /** Set on news of a sub-issue the reader follows. */
  subIssue?: SubIssueNews
  testimonyId?: string
  timestamp: Timestamp
  type: string
  userRole?: string
  isNewsfeed?: string
}) => {
  const date = props.timestamp.toDate()
  const formattedTimestamp = `${date.toLocaleDateString()}`
  const conferenceHref = props.conferenceId
    ? maple.conference({ court: Number(props.court), id: props.conferenceId })
    : undefined
  const header = (
    <NewsfeedCardTitle
      authorUid={props.authorUid}
      billId={props.billId}
      conferenceHref={conferenceHref}
      conferenceName={props.conferenceName}
      cosigned={!!props.cosignOf}
      cosignedEdit={props.cosignedEdit}
      court={props.court}
      followedThrough={props.followedThrough}
      header={props.header}
      movedOn={props.movedOn}
      proposalHref={(props.biggerBill ?? props.takenOut)?.path}
      subIssue={props.subIssue}
      isAuthorMatch={props.isAuthorMatch}
      isBallotQuestionMatch={props.isBallotQuestionMatch}
      isBillMatch={props.isBillMatch}
      isConferenceMatch={props.isConferenceMatch}
      isUserMatch={props.isUserMatch}
      position={props.position}
      subheader={props.subheader}
      timestamp={formattedTimestamp}
      type={props.type}
      userRole={props.userRole}
      isNewsfeed={"enable newsfeed specific subheading"}
    />
  )

  let body = (
    <NewsfeedBillCardBody
      position={props.position}
      text={props.bodyText}
      timestamp={formattedTimestamp}
    />
  )

  if (props.cosignedEdit) {
    body = (
      <NewsfeedCosignedEditCardBody
        billText={props.header}
        news={props.cosignedEdit}
        testimonyId={props.testimonyId ?? ""}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.billChange) {
    body = (
      <NewsfeedBillChangeCardBody
        billId={props.billId ?? ""}
        billText={props.header}
        court={Number(props.court)}
        news={props.billChange}
        text={props.bodyText}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.movedOn) {
    body = (
      <NewsfeedMovedOnCardBody
        court={Number(props.court)}
        news={props.movedOn}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.takenOut) {
    body = (
      <NewsfeedTakenOutCardBody
        takenOut={props.takenOut.takenOut}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.biggerBill) {
    body = (
      <NewsfeedBiggerBillCardBody
        court={Number(props.court)}
        news={props.biggerBill}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.subIssue) {
    body = (
      <NewsfeedSubIssueCardBody
        court={Number(props.court)}
        news={props.subIssue}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.type == `testimony` && conferenceHref) {
    body = (
      <NewsfeedConferenceTestimonyCardBody
        billText={props.header}
        conferenceHref={conferenceHref}
        cosignOf={props.cosignOf}
        position={props.position}
        text={props.bodyText}
        timestamp={formattedTimestamp}
      />
    )
  } else if (props.type == `testimony`) {
    body = (
      <NewsfeedTestimonyCardBody
        billText={props.header}
        cosignOf={props.cosignOf}
        position={props.position}
        text={props.bodyText}
        testimonyId={props.testimonyId}
        timestamp={formattedTimestamp}
        type={props.type}
      />
    )
  } else if (props.type == `ballotQuestion` && flags().ballotQuestions) {
    body = (
      <NewsfeedBallotQuestionCardBody
        ballotQuestionId={props.ballotQuestionId}
        ballotStatus={props.ballotStatus}
        header={props.header}
        timestamp={formattedTimestamp}
      />
    )
  }

  return (
    <Container>
      <MapleCard headerElement={header} body={body} />
    </Container>
  )
}
