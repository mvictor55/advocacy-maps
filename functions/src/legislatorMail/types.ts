import {
  Array,
  Boolean,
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
import { Changes, Counts } from "../conferenceUpdates/types"

/** What every email to legislators records. `memberCodes` are the
 * legislators it went to; outside production, those it would have gone to
 * instead of the test address. `subject` is without the test prefix. */
const Sent = {
  court: Number,
  memberCodes: Array(String),
  subject: String,
  html: String,
  text: String,
  /** When the email was queued: the `emails` document's `createdAt`. */
  createdAt: InstanceOf(Timestamp)
}

/** A reader's conference input, mailed as a letter to their rep and senator. */
export type LetterRecord = Static<typeof LetterRecord>
export const LetterRecord = Record({
  kind: L("letter"),
  ...Sent,
  uid: String,
  testimonyId: String,
  /** The version of the published testimony the letter was written from. */
  version: Number,
  conferenceId: String,
  /** Sent as an update to an earlier letter, "(updated)" in its subject. */
  updated: Boolean
})

/** Testimony on a bill, mailed for its author to their rep and senator or to
 * the committee (testimonyEmails/). `memberCodes` is empty for a committee. */
export type TestimonyEmailRecord = Static<typeof TestimonyEmailRecord>
export const TestimonyEmailRecord = Record({
  kind: L("testimony"),
  ...Sent,
  to: Union(L("legislators"), L("committee")),
  billId: String,
  uid: String,
  testimonyId: String,
  version: Number,
  updated: Boolean,
  /** See TestimonyEmail: a place for the April pilot, written by nothing. */
  campaignId: Optional(String)
})

/** The summary of public testimony sent to a committee before a hearing
 * (testimonyEmails/). `memberCodes` is empty: it goes to the committee. */
export type HearingSummaryRecord = Static<typeof HearingSummaryRecord>
export const HearingSummaryRecord = Record({
  kind: L("hearingSummary"),
  ...Sent,
  /** The event's document id, "hearing-5205". */
  hearingId: String,
  /** What it counted on each bill it lists. */
  bills: Array(Record({ billId: String, testimony: Number, cosigns: Number }))
})

/** One conference's weekly update to its conferees. */
export type ConferenceUpdateRecord = Static<typeof ConferenceUpdateRecord>
export const ConferenceUpdateRecord = Record({
  kind: L("conferenceUpdate"),
  ...Sent,
  conferenceId: String,
  /** Monday 00:00, Eastern, of the week the update is named for. */
  weekStart: InstanceOf(Timestamp),
  /** The input on the conference when the update was compiled, where its
   * changes end. */
  standing: Counts,
  changes: Changes
})

/** An email MAPLE sent to legislators, as sent. Written with the `emails`
 * document that sends it, under the same id.
 * Firestore: /legislatorMail/{emails document id} */
export type LegislatorMail = Static<typeof LegislatorMail>
export const LegislatorMail = Union(
  LetterRecord,
  ConferenceUpdateRecord,
  TestimonyEmailRecord,
  HearingSummaryRecord
)

/** An email to legislators as the send-email extension takes it, before its
 * recipients are resolved: the subject is the one they see. */
export type LegislatorEmail = {
  from: string
  replyTo: string
  cc?: string[]
  headers: { [name: string]: string }
  message: { subject: string; text: string; html: string }
}
