import type { Role } from "../auth/types"
import type { TestimonyTarget } from "./target"

/** A cosign names both its parent's id and author, and carries a note at
 * most: no attachment, and possibly no content. Anything else has content.
 * A runtype constraint on drafts, here and on the website. */
export const cosignShape = ({
  content,
  attachmentId,
  cosignOfId,
  cosignOfAuthorUid
}: {
  content: string
  attachmentId?: string | null
  cosignOfId?: string | null
  cosignOfAuthorUid?: string | null
}) => {
  if (!cosignOfId !== !cosignOfAuthorUid)
    return "A cosign names its parent's id and author"
  if (cosignOfId) return !attachmentId || "A cosign takes no attachment"
  return content.length > 0 || "Content is empty"
}

type Parent = {
  authorUid: string
  authorRole: Role
  cosignOfId?: string | null
}

/** Why nobody can cosign `parent`, if nobody can: an individual's or an
 * organization's testimony can be cosigned, never a legislator's or a cosign. */
export const uncosignable = (parent: Parent) =>
  parent.cosignOfId
    ? "A cosign cannot be cosigned"
    : parent.authorRole === "legislator"
    ? "A legislator's testimony cannot be cosigned"
    : undefined

/** Why `uid` cannot cosign `parent`, if they cannot: as `uncosignable`, and
 * never one's own. Publishing refuses with it; the website offers no Cosign. */
export const cosignRefusal = (uid: string | undefined, parent: Parent) =>
  parent.authorUid === uid
    ? "You cannot cosign your own testimony"
    : uncosignable(parent)

/** Why testimony on this kind of target takes no cosign, if it takes none.
 * Conference testimony always takes one. Bill testimony does only where bill
 * cosigns are switched on (`billCosignsEnabled`), and ballot question
 * testimony never does. */
export const cosignScopeRefusal = (
  kind: TestimonyTarget["kind"],
  billCosigns: boolean
) => {
  if (kind === "conference" || (kind === "bill" && billCosigns)) return
  return billCosigns
    ? "Only testimony on a bill or a conference can be cosigned"
    : "Only conference testimony can be cosigned"
}

/** Why its author cannot withdraw a publication, if they cannot: only a cosign
 * of testimony on a bill can be, and only where bill cosigns are switched on.
 * Anything else, a conference cosign included, is deleted on request. The
 * server refuses with it; the website then offers no way to withdraw. */
export const withdrawalRefusal = (
  publication: {
    cosignOfId?: string | null
    ballotQuestionId?: string | null
    conferenceId?: string | null
  },
  billCosigns: boolean
) =>
  !billCosigns
    ? "Cosigns cannot be withdrawn here"
    : !publication.cosignOfId
    ? "Only a cosign can be withdrawn"
    : publication.conferenceId || publication.ballotQuestionId
    ? "Only a cosign of testimony on a bill can be withdrawn"
    : undefined

/** What a kind of target is called in a refusal. */
export const targetNoun = (kind: TestimonyTarget["kind"]) =>
  kind === "ballotQuestion" ? "ballot question" : kind

/** Whether a publication goes in the testimony search index, which the
 * Browse Testimony page lists. That index holds testimony on bills alone,
 * and no cosigns: its cards have no room to say whose testimony a cosign
 * signs, and a cosign without a note would be an empty card. */
export const inTestimonySearch = (data: {
  ballotQuestionId?: string | null
  conferenceId?: string | null
  cosignOfId?: string | null
}) => !data.ballotQuestionId && !data.conferenceId && !data.cosignOfId
