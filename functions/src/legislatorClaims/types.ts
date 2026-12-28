import {
  InstanceOf,
  Literal as L,
  Number,
  Optional,
  Record,
  Static,
  String,
  Union
} from "runtypes"
import { Timestamp } from "../firebase"

/** How MAPLE learned that an account speaks for the legislator: it verified
 * the legislator's own official address, someone with that address opened the
 * emailed link and approved it, or a MAPLE admin approved it. */
export type ClaimedVia = Static<typeof ClaimedVia>
export const ClaimedVia = Union(
  L("officialEmail"),
  L("emailedLink"),
  L("admin")
)

/** The account that manages a legislator's page. One per legislator.
 * Firestore: /legislatorClaims/{member code}. Not readable by clients. */
export type LegislatorClaim = Static<typeof LegislatorClaim>
export const LegislatorClaim = Record({
  uid: String,
  court: Number,
  via: ClaimedVia,
  /** Who signed up, since the profile takes the legislator's name. */
  requestedBy: Optional(String),
  claimedAt: InstanceOf(Timestamp)
})

/** An account waiting for the legislator's office to approve it by emailed
 * link. A new link replaces the last one.
 * Firestore: /legislatorClaimRequests/{uid}. Not readable by clients. */
export type LegislatorClaimRequest = Static<typeof LegislatorClaimRequest>
export const LegislatorClaimRequest = Record({
  memberId: String,
  court: Number,
  requesterName: String,
  requesterEmail: String,
  /** SHA-256 of the link's secret, so the link can't be read back. */
  secretHash: String,
  sentAt: InstanceOf(Timestamp),
  expiresAt: InstanceOf(Timestamp),
  /** Links emailed so far for this legislator. */
  sends: Number,
  answer: Optional(Union(L("approved"), L("declined"))),
  answeredAt: Optional(InstanceOf(Timestamp))
})

/** Where an account's claim stands. */
export type ClaimStatus =
  /** The account manages the page. */
  | "claimed"
  /** Another account already does. */
  | "taken"
  /** The office has been emailed a link and hasn't answered. */
  | "linkSent"
  /** MAPLE has no official address to email; an admin has to approve it. */
  | "needsAdmin"
