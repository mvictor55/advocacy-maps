import {
  Array,
  Boolean,
  InstanceOf,
  Literal as L,
  Number,
  Optional,
  Record as R,
  Static,
  String,
  Union
} from "runtypes"
import { Timestamp } from "../firebase"

/** An email exactly as its author approved it. */
export const ApprovedLetter = R({
  from: String,
  replyTo: String,
  cc: String,
  to: String,
  subject: String,
  salutation: String,
  paragraphs: Array(String),
  cosigned: Optional(R({ lead: String, quote: Array(String) })),
  signature: Array(String),
  footer: String
})

export type TestimonyEmailKind = Static<typeof TestimonyEmailKind>
export const TestimonyEmailKind = Union(
  L("legislators"),
  L("committee"),
  /** The one more that tells the committee how many people co-signed. */
  L("cosignTotal")
)

/** Why an approved email was not sent. */
export type NotSentReason = Static<typeof NotSentReason>
export const NotSentReason = Union(
  L("withdrawn"),
  /** The testimony was edited, and no updated email approved: the co-signers
   * would be counted for words they didn't sign. */
  L("edited"),
  L("noCosigns"),
  L("hearingCanceled"),
  L("hearingOver"),
  /** Outside production, with no test address to send to. */
  L("noTestAddress")
)

/** An email on testimony on a bill, from the moment its author approves it.
 * Written by functions only, and read by its author only.
 * Firestore: /testimonyEmails/{id}, the id its `emails` and `legislatorMail`
 * documents then share. */
export type TestimonyEmail = Static<typeof TestimonyEmail>
export const TestimonyEmail = R({
  kind: TestimonyEmailKind,
  uid: String,
  testimonyId: String,
  /** The version of the testimony it was written from. */
  version: Number,
  court: Number,
  billId: String,
  approvedAt: InstanceOf(Timestamp),
  /** Sent after an earlier one, "(updated)" in its subject. */
  updated: Boolean,
  /** The author's name, for the From line. */
  author: String,
  letter: ApprovedLetter,
  addresses: Array(String),
  memberCodes: Array(String),
  hearingId: Optional(String),
  /** The hearing or deadline it must not miss. */
  neededBy: Optional(InstanceOf(Timestamp)),
  /** The notice's own deadline, for the co-sign total. */
  deadline: Optional(InstanceOf(Timestamp)),
  /** Waiting to be sent; handed to the mail service; sent; the mail service
   * could not send it; or not sent, for `reason`. */
  status: Union(
    L("waiting"),
    L("queued"),
    L("sent"),
    L("failed"),
    L("notSent")
  ),
  reason: Optional(NotSentReason),
  queuedAt: Optional(InstanceOf(Timestamp)),
  /** Left empty: the organization's campaign the testimony came from, for the
   * April pilot. Nothing writes or shows it. */
  campaignId: Optional(String)
})
