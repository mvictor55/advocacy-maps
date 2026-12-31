import { useCallback, useContext, useEffect, useState } from "react"
import { useAuth } from "components/auth"
import { getBill } from "components/db"
import { useFlags } from "components/featureFlags"
import { hasProposal } from "components/issues/hasProposal"
import { readProposalNow, threadRefOf } from "components/issues/proposalNow"
import { sessionOver } from "components/issues/session"
import { FollowContext } from "components/shared/FollowContext"
import {
  billTopicName,
  followBill,
  followsBill,
  followsThread,
  followThread,
  ThreadRef,
  threadTopicName
} from "components/shared/FollowingQueries"

export type BillRef = { court: number; id: string }

/** What someone who testifies on a bill is offered to follow: the proposal
 * the bill is one number of, or the bill, where it has no proposal page. */
type Offer = { bill: BillRef; proposal: ThreadRef | null; following: boolean }

/** None where nothing is left to hear: the session is over, or the proposal
 * is law. */
async function offerOn(
  uid: string,
  { court, id }: BillRef,
  proposalPages: boolean
): Promise<Offer | null> {
  if (sessionOver(court)) return null
  const bill = { court, id }
  const whole = proposalPages ? await getBill(court, id) : undefined
  const proposal =
    whole && (await hasProposal({ ...whole, court, id }))
      ? await readProposalNow(court, id)
      : null
  if (!proposal)
    return { bill, proposal: null, following: await followsBill(uid, bill) }
  if (proposal.now.stage === "law") return null
  const followed = threadRefOf(proposal)
  return {
    bill,
    proposal: followed,
    following: await followsThread(uid, followed, proposal.now.id)
  }
}

export type FollowOnTestify = {
  /** What the form says. Unset while it is read, and where it has nothing to
   * say. */
  shows?: "box" | "following" | "followed" | "failed"
  /** Whether it is the proposal that is followed, or the bill alone. */
  what: "proposal" | "bill"
  checked: boolean
  setChecked: (checked: boolean) => void
  /** Follows what the box offered, unless it was unticked. For once the
   * testimony is published. It never throws: the testimony is filed either
   * way. */
  follow: () => Promise<void>
}

/**
 * The box on the last step of testifying on a bill, and in the co-sign form,
 * that follows the proposal: already ticked, and unticked by whoever would
 * rather not (the followOnTestify flag).
 *
 * Only someone who saw the box is made a follower. Someone who follows
 * already is told so in its place. `editing` testimony published before
 * offers nothing, so that someone who stopped following stays that way.
 */
export function useFollowOnTestify(
  bill: BillRef | undefined,
  { editing }: { editing: boolean }
): FollowOnTestify {
  const uid = useAuth().user?.uid
  const { followOnTestify, notifications, issuePages } = useFlags()
  const { setFollowStatus } = useContext(FollowContext)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [checked, setChecked] = useState(true)
  const [done, setDone] = useState<"followed" | "failed">()

  const court = bill?.court
  const id = bill?.id
  const on = followOnTestify && notifications
  useEffect(() => {
    setOffer(null)
    setDone(undefined)
    setChecked(true)
    if (!on || !uid || !court || !id) return
    let current = true
    offerOn(uid, { court, id }, issuePages)
      // One that can't be read is not offered.
      .catch(() => null)
      .then(offer => current && setOffer(offer))
    return () => {
      current = false
    }
  }, [on, uid, court, id, issuePages])

  const shows =
    done ??
    (!offer
      ? undefined
      : offer.following
      ? "following"
      : editing
      ? undefined
      : "box")

  const follow = useCallback(async () => {
    if (shows !== "box" || !checked || !offer) return
    const { bill, proposal } = offer
    try {
      await (proposal ? followThread(uid, proposal) : followBill(uid, bill))
      // The follow buttons on the pages they go on to agree.
      const topics = proposal
        ? [
            threadTopicName(proposal),
            ...proposal.billIds.map(id => billTopicName(proposal.court, id))
          ]
        : [billTopicName(bill.court, bill.id)]
      setFollowStatus(was => ({
        ...was,
        ...Object.fromEntries(topics.map(topic => [topic, true]))
      }))
      setDone("followed")
    } catch {
      setDone("failed")
    }
  }, [shows, checked, offer, uid, setFollowStatus])

  return {
    shows,
    what: offer?.proposal ? "proposal" : "bill",
    checked,
    setChecked,
    follow
  }
}
