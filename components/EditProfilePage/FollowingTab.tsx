import { flags } from "components/featureFlags"
import { dbService } from "components/db/api"
import { useBill } from "components/db"
import { formatBillId } from "components/formatting"
import { Internal, maple } from "components/links"
import { conferenceName, isShown } from "components/conference/types"
import { getConference } from "components/db/conferences"
import { partHref, threadHref } from "components/issues/address"
import { namesOfHearing } from "components/issues/hearingNames"
import { readProposalNow } from "components/issues/proposalNow"
import { sessionYears } from "components/issues/session"
import { shortTitle } from "components/issues/shortTitle"
import {
  billTopicName,
  hearingTopicName,
  threadTopicName,
  unfollowHearing,
  unfollowSubIssue,
  unfollowThread
} from "components/shared/FollowingQueries"
import {
  billsThrough,
  useFollowedGroups
} from "components/shared/useFollowedGroups"
import {
  FollowBallotQuestionButton,
  FollowBillButton,
  FollowConferenceTopicButton,
  useFollowTopic
} from "components/shared/FollowButton"
import { collection, onSnapshot, query, where } from "firebase/firestore"
import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { ComponentProps, useEffect, useMemo, useState } from "react"
import { useAsync } from "react-async-hook"
import {
  followedHearingPath,
  subIssueTopicName,
  subIssueOf
} from "../../functions/src/shared"
import { useAuth } from "../auth"
import { Alert, Spinner } from "../bootstrap"
import { TitledSectionCard } from "../shared"
import { timeZone } from "../db/events"
import { firestore } from "../firebase"
import { FollowUserCard } from "./FollowUserCard"
import { FollowedItemRow } from "./FollowedItemRow"
import {
  LoadableItemsState,
  PaginatedItemsCard
} from "components/shared/PaginatedItemsCard"

/**
 * What the reader follows, a card for each kind of thing. A kind they follow
 * nothing of has no card, and a reader who follows nothing at all is told how
 * to.
 */
export function FollowingTab({ className }: { className?: string }) {
  const { t } = useTranslation("editProfile")
  const followedBallotQuestions = useFollowedBallotQuestions()
  const followedConferences = useFollowedConferences()
  const followedThreads = useFollowedThreads()
  const followedHearings = useFollowedHearings()
  const followedSubIssues = useFollowedSubIssues()
  const followedUsers = useFollowedUsers()
  // A sub-issue's bills are followed one by one, and there can be fifty of
  // them: the bills that came with something are counted, not listed.
  const through = billsThrough(useFollowedGroups(flags().issuePages))
  const bills = useFollowedBills()
  const own = bills.items.filter(
    ({ court, billId }) => !through.has(billTopicName(court, billId))
  )
  const came = bills.items.length - own.length
  const followed = [
    bills,
    followedUsers,
    ...(flags().issuePages
      ? [followedSubIssues, followedHearings, followedThreads]
      : []),
    ...(flags().ballotQuestions ? [followedBallotQuestions] : []),
    ...(flags().conferences ? [followedConferences] : [])
  ]
  if (!followed.some(hasSomething))
    return followed.some(({ loading }) => loading) ? (
      <Spinner animation="border" className="d-block mx-auto my-4" />
    ) : (
      <NothingFollowed className={className} />
    )
  // Titles in the cards' header bands, as on the profile page.
  return (
    <>
      {flags().issuePages && (
        <>
          {hasSomething(followedSubIssues) && (
            <PaginatedItemsCard
              className={className}
              title={t("follow.sub_issues")}
              titleInHeader
              ItemCard={FollowedSubIssueCard}
              {...followedSubIssues}
            />
          )}
          {hasSomething(followedHearings) && (
            <PaginatedItemsCard
              className={className}
              title={t("follow.hearings")}
              titleInHeader
              ItemCard={FollowedHearingCard}
              {...followedHearings}
            />
          )}
          {hasSomething(followedThreads) && (
            <PaginatedItemsCard
              className={className}
              title={t("follow.threads")}
              titleInHeader
              ItemCard={FollowedThreadCard}
              {...followedThreads}
            />
          )}
        </>
      )}
      {hasSomething(bills) && (
        <PaginatedItemsCard
          className={className}
          title={t("follow.bills")}
          titleInHeader
          ItemCard={FollowedBillCard}
          {...bills}
          items={own}
          description={
            came > 0 ? t("follow.through", { count: came }) : undefined
          }
        />
      )}
      {flags().ballotQuestions && hasSomething(followedBallotQuestions) && (
        <PaginatedItemsCard
          className={className}
          title={t("follow.ballotQuestions")}
          titleInHeader
          ItemCard={FollowedBallotQuestionCard}
          {...followedBallotQuestions}
        />
      )}
      {flags().conferences && hasSomething(followedConferences) && (
        <PaginatedItemsCard
          className={className}
          title={t("follow.conferences")}
          titleInHeader
          ItemCard={FollowedConferenceCard}
          {...followedConferences}
        />
      )}
      {hasSomething(followedUsers) && (
        <PaginatedItemsCard
          className={className}
          title={t("follow.orgs")}
          titleInHeader
          ItemCard={item => <FollowUserCard {...item} confirmUnfollow={true} />}
          {...followedUsers}
        />
      )}
    </>
  )
}

/** Something to show in its card: what is followed, or that it can't be read. */
const hasSomething = ({ items, error }: LoadableItemsState<object>) =>
  items.length > 0 || error !== null

function NothingFollowed({ className }: { className?: string }) {
  const { t } = useTranslation("editProfile")
  return (
    <TitledSectionCard
      className={className}
      title={t("follow.nothing.title").toString()}
    >
      <p>{t("follow.nothing.what")}</p>
      <ul className="mb-0">
        {flags().issuePages && (
          <li>
            <Internal href="/issues">{t("follow.nothing.issues")}</Internal>
          </li>
        )}
        <li>
          <Internal href={maple.billSearch()}>
            {t("follow.nothing.bills")}
          </Internal>
        </li>
        <li>
          <Internal href="/testimony">{t("follow.nothing.people")}</Internal>
        </li>
      </ul>
    </TitledSectionCard>
  )
}

const useFollowedBills = (): LoadableItemsState<
  ComponentProps<typeof FollowedBillCard>
> => useTopicSubscription("bill")

const useFollowedBallotQuestions = (): LoadableItemsState<
  ComponentProps<typeof FollowedBallotQuestionCard>
> => useTopicSubscription("ballotQuestion")

const useFollowedThreads = (): LoadableItemsState<
  ComponentProps<typeof FollowedThreadCard>
> => useTopicSubscription("thread")

const useFollowedHearings = (): LoadableItemsState<
  ComponentProps<typeof FollowedHearingCard>
> => useTopicSubscription("hearing")

const useFollowedSubIssues = (): LoadableItemsState<
  ComponentProps<typeof FollowedSubIssueCard>
> => useTopicSubscription("subIssue")

const useFollowedConferences = (): LoadableItemsState<
  ComponentProps<typeof FollowedConferenceCard>
> => useTopicSubscription("conference")

const useFollowedUsers = (): LoadableItemsState<
  ComponentProps<typeof FollowUserCard>
> => useTopicSubscription("testimony")

/** The field of a subscription doc that says what is followed, by type. */
const TOPIC_KEYS = {
  bill: "billLookup",
  ballotQuestion: "ballotQuestionLookup",
  conference: "conferenceLookup",
  testimony: "userLookup",
  thread: "threadLookup",
  hearing: "hearingLookup",
  subIssue: "subIssueLookup"
} as const

function useTopicSubscription<T extends object>(
  type: keyof typeof TOPIC_KEYS
): LoadableItemsState<T> {
  const [state, setState] = useState<LoadableItemsState<T>>({
    items: [],
    loading: true,
    error: null
  })
  const { t } = useTranslation("editProfile")
  const uid = useAuth().user?.uid
  const subscriptionRef = useMemo(
    () =>
      uid
        ? collection(firestore, `/users/${uid}/activeTopicSubscriptions/`)
        : null,
    [uid]
  )
  const topicKey = TOPIC_KEYS[type]

  useEffect(() => {
    if (!subscriptionRef || !uid) return

    setState(prev => ({ ...prev, loading: true, error: null }))
    const unsubscribe = onSnapshot(
      query(
        subscriptionRef,
        where("uid", "==", uid),
        where("type", "==", type)
      ),
      snap =>
        setState({
          items: snap.docs.map(doc => doc.data()[topicKey]),
          loading: false,
          error: null
        }),
      err => {
        console.error(`Error listening to followed ${type}`, err)
        setState(prev => ({
          ...prev,
          loading: false,
          error: t("content.error")
        }))
      }
    )

    return () => unsubscribe()
  }, [subscriptionRef, uid, type, topicKey, t])

  return state
}

function FollowedBillCard({
  court,
  billId
}: {
  court: number
  billId: string
}) {
  const { loading, error, result: bill } = useBill(court, billId)
  const { t } = useTranslation("editProfile")
  if (loading) return <Spinner animation="border" className="mx-auto" />
  if (error) return <Alert variant="danger">{t("content.error")}</Alert>
  if (!bill) return null

  return (
    <FollowedItemRow
      lead={
        <Internal href={`/bills/${court}/${billId}`}>
          {formatBillId(billId)}
        </Internal>
      }
      title={bill.content.Title}
      action={<FollowBillButton bill={bill} confirmUnfollow={true} />}
    />
  )
}

/** The button on a row that stands for many bills. Following again from here
 * would need its bill numbers, which its page has; the row only unfollows. */
function UnfollowGroup({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation("editProfile")
  return (
    <button
      type="button"
      className="btn btn-outline-secondary btn-sm"
      onClick={onClick}
    >
      {t("follow.unfollow")}
    </button>
  )
}

/** A followed sub-issue of the standing list. Unfollowing it here takes away
 * the bills it added. */
function FollowedSubIssueCard(subIssue: {
  court: number
  issueId: string
  subIssueId: number
  name: string
}) {
  const uid = useAuth().user?.uid
  const { court, subIssueId } = subIssue
  // By its name and issue now: either may have changed since it was followed.
  const { name, issue } = subIssueOf(subIssueId) ?? {
    name: subIssue.name,
    issue: subIssue.issueId
  }
  const { following, toggle } = useFollowTopic(
    subIssueTopicName(court, subIssueId),
    async () => undefined,
    () => unfollowSubIssue(uid, subIssue)
  )
  if (!following) return null
  return (
    <FollowedItemRow
      lead={
        <Internal href={partHref(court, issue, subIssueId)}>{name}</Internal>
      }
      title={sessionYears(court)}
      action={<UnfollowGroup onClick={() => toggle()} />}
    />
  )
}

/** A followed hearing: what one hearing heard, under the name its own page
 * goes by (namesOfHearing). Unfollowing it here takes away the bills it added. */
function FollowedHearingCard(hearing: {
  court: number
  issueId: string
  hearingId: number
  name: string
  startsAt: number
}) {
  const { i18n } = useTranslation("editProfile")
  const uid = useAuth().user?.uid
  const { following, toggle } = useFollowTopic(
    hearingTopicName(hearing),
    async () => undefined,
    () => unfollowHearing(uid, hearing)
  )
  if (!following) return null
  return (
    <FollowedItemRow
      lead={
        <Internal href={followedHearingPath(hearing)}>
          {namesOfHearing({ id: hearing.hearingId, label: hearing.name })
            .name ?? hearing.name}
        </Internal>
      }
      title={DateTime.fromMillis(hearing.startsAt, { zone: timeZone })
        .setLocale(i18n.language)
        .toLocaleString(DateTime.DATE_MED)}
      action={<UnfollowGroup onClick={() => toggle()} />}
    />
  )
}

/** A followed thread: a proposal across its bill numbers, with the number that
 * carries it now. Unfollowing it here takes away the numbers the thread
 * added. */
function FollowedThreadCard(thread: {
  court: number
  issueId: string
  hearingId: number
  billId: string
  title: string
}) {
  const uid = useAuth().user?.uid
  const { following, toggle } = useFollowTopic(
    threadTopicName(thread),
    async () => undefined,
    () => unfollowThread(uid, thread)
  )
  const { loading, result: now } = useAsync(readProposalNow, [
    thread.court,
    thread.hearingId,
    thread.billId
  ])
  if (!following) return null
  return (
    <FollowedItemRow
      lead={
        <Internal
          href={threadHref(
            thread.court,
            thread.issueId,
            thread.hearingId,
            thread.billId
          )}
        >
          {shortTitle(thread.title) || formatBillId(thread.billId)}
        </Internal>
      }
      title={loading ? undefined : formatBillId(now?.billId ?? thread.billId)}
      action={<UnfollowGroup onClick={() => toggle()} />}
    />
  )
}

function FollowedBallotQuestionCard({
  ballotQuestionId,
  court
}: {
  ballotQuestionId: string
  court: number
}) {
  const { t } = useTranslation("editProfile")
  const {
    loading,
    error,
    result: bq
  } = useAsync(
    () => dbService().getBallotQuestion({ id: ballotQuestionId }),
    [ballotQuestionId]
  )
  if (loading) return <Spinner animation="border" className="mx-auto" />
  if (error) return <Alert variant="danger">{t("content.error")}</Alert>
  if (!bq) return null

  const label =
    bq.ballotQuestionNumber != null
      ? `Question ${bq.ballotQuestionNumber}`
      : bq.description ?? ballotQuestionId

  return (
    <FollowedItemRow
      lead={
        <Internal href={`/ballotQuestions/${ballotQuestionId}`}>
          {label}
        </Internal>
      }
      title={bq.title ?? bq.description}
      action={<FollowBallotQuestionButton ballotQuestion={bq} />}
    />
  )
}

/** A followed conference. One that is hidden, no longer taking input while
 * closed conferences are off, keeps its row without a link, so the reader can
 * still unfollow it. */
function FollowedConferenceCard({
  conferenceId,
  court
}: {
  conferenceId: string
  court: number
}) {
  const { t } = useTranslation("editProfile")
  const {
    loading,
    error,
    result: conference
  } = useAsync(() => getConference(court, conferenceId), [court, conferenceId])
  if (loading) return <Spinner animation="border" className="mx-auto" />
  if (error) return <Alert variant="danger">{t("content.error")}</Alert>

  const shown = conference && isShown(conference)

  return (
    <FollowedItemRow
      lead={
        shown ? (
          <Internal href={maple.conference({ court, id: conferenceId })}>
            {conferenceName(conference)}
          </Internal>
        ) : conference ? (
          conferenceName(conference)
        ) : (
          conferenceId
        )
      }
      action={
        <FollowConferenceTopicButton
          conference={{ id: conferenceId, court }}
          confirmUnfollow
        />
      }
    />
  )
}
