import { useTranslation } from "next-i18next"
import { useContext } from "react"
import styled from "styled-components"
import { useAuth } from "components/auth"
import { Bill } from "components/db"
import { formatBillId } from "components/formatting"
import { useFollowGroup } from "components/issues/FollowGroup"
import { useThreadGroup } from "components/issues/FollowThread"
import { OfferSubIssuesOf } from "components/issues/OfferSubIssues"
import {
  ProposalNow,
  subIssuesNow,
  threadRefOf
} from "components/issues/proposalNow"
import { FollowContext } from "components/shared/FollowContext"
import { FollowingLabel, useFollowTopic } from "components/shared/FollowButton"
import {
  billTopicName,
  followBill,
  followsBill,
  unfollowBill
} from "components/shared/FollowingQueries"
import {
  followedThrough,
  useFollowedGroups
} from "components/shared/useFollowedGroups"
import { isCurrentCourt } from "functions/src/shared"

/** The most bill numbers the line under the buttons names. */
const NAMED = 5

const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: var(--maple-space-sm) var(--maple-space-md);

  @media (max-width: 767.98px) {
    justify-content: flex-start;
  }
`

const Alone = styled.button`
  min-height: 2.75rem;
  padding: 0 0.25rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--maple-brand-primary);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  background: none;
  border: 0;
  border-radius: var(--maple-radius-sm);

  &[aria-pressed="true"] {
    padding: 0 0.875rem;
    text-decoration: none;
    border: 2px solid var(--maple-brand-primary);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Covers = styled.p`
  /* Kept while the proposal is read, so that the page does not move. */
  min-height: 1.5em;
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  text-align: right;
  color: var(--maple-text-body);

  @media (max-width: 767.98px) {
    text-align: left;
  }
`

type Press = { following: boolean; loaded: boolean; onPress: () => void }

/** The two buttons, which can't be pressed until what they follow is read. */
function Buttons({ whole, alone }: { whole?: Press; alone?: Press }) {
  const { t } = useTranslation("billPage")
  return (
    <Choices role="group" aria-label={t("follow.choices")}>
      <div className="follow-button follow-button-large">
        <button
          type="button"
          className={`btn btn-primary btn-lg py-1 ${
            whole?.following ? "follow-button-following" : ""
          }`}
          aria-pressed={!!whole?.following}
          disabled={!whole?.loaded}
          onClick={whole?.onPress}
        >
          {whole?.following ? (
            <FollowingLabel label={t("follow.followingProposal")} />
          ) : (
            t("follow.proposal")
          )}
        </button>
      </div>
      <Alone
        type="button"
        aria-pressed={!!alone?.following}
        disabled={!alone?.loaded}
        onClick={alone?.onPress}
      >
        {t(alone?.following ? "follow.followingBill" : "follow.bill")}
      </Alone>
    </Choices>
  )
}

/**
 * On a bill's page, the two things to follow: the proposal it is of, which is
 * the main one, and the bill by itself. They show which of the two the reader
 * follows now. Someone who isn't signed in sees both, and is sent to sign in by
 * either.
 *
 * Choosing the bill alone while following the proposal changes from one to the
 * other. Choosing the proposal keeps a bill that was followed by itself as the
 * reader's own, so that it stays when they unfollow the proposal.
 */
export function FollowChoices({
  bill,
  proposal,
  joins
}: {
  bill: Pick<Bill, "id" | "court">
  /** The proposal the bill is of; none until it is read. */
  proposal?: ProposalNow
  /** Whether a bill that joins the proposal later is followed for its
   * followers: the website's `proposalUpdates` flag. */
  joins: boolean
}) {
  return proposal ? (
    <Ready bill={bill} proposal={proposal} joins={joins} />
  ) : (
    <>
      <Buttons />
      <Covers />
    </>
  )
}

function Ready({
  bill,
  proposal,
  joins
}: {
  bill: Pick<Bill, "id" | "court">
  proposal: ProposalNow
  joins: boolean
}) {
  const { t, i18n } = useTranslation(["billPage", "testimony"])
  const { id, court } = bill
  const uid = useAuth().user?.uid
  const { setFollowStatus } = useContext(FollowContext)
  const whole = useFollowGroup(useThreadGroup(threadRefOf(proposal)))
  const topicName = billTopicName(court, id)
  const alone = useFollowTopic(
    topicName,
    () => followBill(uid, bill),
    () => unfollowBill(uid, bill),
    true,
    t("testimony:bill", { billId: formatBillId(id) })
  )
  const through = followedThrough(useFollowedGroups(), court, id)
  const ofSubIssue = !whole.following && through?.type === "subIssue"

  const pressWhole = async () => {
    await whole.toggle()
    if (!uid) return
    // Following a proposal follows its bills, and unfollowing it leaves the one
    // the reader followed before.
    const still = await followsBill(uid, bill)
    setFollowStatus(prev => ({ ...prev, [topicName]: still }))
  }
  const pressAlone = async () => {
    if (!whole.following) return alone.toggle()
    await whole.unfollow()
    await alone.follow()
  }

  const { numbers } = proposal
  const named = numbers.length > NAMED + 1 ? numbers.slice(0, NAMED) : numbers
  const rest = numbers.length - named.length
  const bills = new Intl.ListFormat(i18n?.language || "en").format([
    ...named.map(formatBillId),
    ...(rest > 0 ? [t("follow.others", { count: rest })] : [])
  ])
  return (
    <>
      <Buttons
        whole={{ ...whole, onPress: pressWhole }}
        alone={{
          following: alone.following && !whole.following,
          loaded: alone.loaded && whole.loaded,
          onPress: pressAlone
        }}
      />
      <Covers>
        {t(
          joins && isCurrentCourt(court)
            ? "follow.coversLater"
            : "follow.covers",
          { bills }
        )}
        {ofSubIssue && alone.following && (
          <> {t("follow.throughSubIssue", { name: through.name })}</>
        )}
      </Covers>
      {whole.justFollowed && isCurrentCourt(court) && (
        <OfferSubIssuesOf court={court} read={() => subIssuesNow(proposal)} />
      )}
    </>
  )
}
