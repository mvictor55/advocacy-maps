/** Testimony on a bill as the emails MAPLE sends for its author: one to their
 * own representative and senator, and a separate one to the committee. The
 * page shows these letters and the server sends them, so what the author
 * approves is what goes out. Pure, so the website can import it. */

import type { Letter, LetterMember } from "../conferenceLetters/letter"
import type { NoticeSubject } from "./notice"
import type { BillPosition } from "../testimony/types"
export type { Letter, LetterMember }

export type TestimonyLetterInput = {
  authorUid: string
  /** The author's name. */
  author: string
  /** The author's own address: where replies go, and who is copied. */
  email: string
  bill: { court: number; id: string; title: string }
  position: BillPosition
  /** The author's own words. On a co-sign, their note. */
  content: string
  /** The testimony has a file, which is on MAPLE beside it. */
  hasAttachment?: boolean
  /** Set when an email on this testimony went to the same people before. */
  updated?: boolean
}

const SIDES: Record<BillPosition, { on: string; verb: string }> = {
  endorse: { on: "in support of", verb: "support" },
  oppose: { on: "in opposition to", verb: "oppose" },
  neutral: { on: "on", verb: "am neutral on" }
}

/** "H1234" as people write it, "H.1234". */
export const billNumber = (id: string) => id.replace(/^([A-Z]+)(?=\d)/i, "$1.")

const TITLE_IN_SUBJECT = 100

const shortTitle = (title: string) =>
  title.length <= TITLE_IN_SUBJECT
    ? title
    : `${title.slice(0, TITLE_IN_SUBJECT).replace(/\s+\S*$/, "")}…`

const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)

const titleOf = ({ bill }: TestimonyLetterInput) => bill.title.trim()

const subjectOf = (i: TestimonyLetterInput, what = "Testimony") =>
  `${what} ${SIDES[i.position].on} ${billNumber(i.bill.id)}: ${shortTitle(
    titleOf(i)
  )}`

const updatedSuffix = (i: TestimonyLetterInput) =>
  i.updated ? " (updated)" : ""

const publicAt = (i: TestimonyLetterInput) =>
  `https://mapletestimony.org/testimony/${i.authorUid}/${i.bill.court}/${i.bill.id}`

const head = (i: TestimonyLetterInput) => ({
  from: `${i.author} via MAPLE`,
  replyTo: i.email,
  cc: i.email
})

/** The email to the author's own representative and senator. */
export function renderLegislatorsLetter(
  i: TestimonyLetterInput & {
    representative?: LetterMember
    senator?: LetterMember
    /** Set on a co-sign: whose testimony it signs. */
    cosign?: { author: string; content: string }
  }
): Letter {
  const { representative: rep, senator: sen, cosign } = i
  const bill = `${billNumber(i.bill.id)}, “${titleOf(i)}”`
  return {
    ...head(i),
    to: [rep && `Rep. ${rep.name}`, sen && `Sen. ${sen.name}`]
      .filter(Boolean)
      .join(", "),
    subject:
      subjectOf(i, cosign ? "Co-signed testimony" : undefined) +
      updatedSuffix(i),
    salutation: `Dear ${[
      rep && `Representative ${rep.name}`,
      sen && `Senator ${sen.name}`
    ]
      .filter(Boolean)
      .join(" and ")},`,
    paragraphs: [
      `As your constituent, I am writing to let you know that I ${
        SIDES[i.position].verb
      } ${bill}.${cosign ? " I co-signed testimony on it." : ""}`,
      ...paragraphsOf(i.content)
    ],
    ...(cosign && {
      cosigned: {
        lead: `I co-signed this testimony by ${cosign.author} on MAPLE:`,
        quote: paragraphsOf(cosign.content)
      }
    }),
    signature: [
      i.author,
      ...(rep ? [`House district: ${rep.district}`] : []),
      ...(sen ? [`Senate district: ${sen.district}`] : []),
      i.email
    ],
    footer: `Sent by a constituent through MAPLE, where this ${
      cosign ? "co-sign" : "testimony"
    } is posted publicly${
      i.hasAttachment ? " with its attached file" : ""
    }: ${publicAt(i)}`
  }
}

/** The email to the committee, at the addresses its hearing notice gives.
 * Never written as from a constituent: most committee members aren't theirs. */
export function renderCommitteeLetter(
  i: TestimonyLetterInput & {
    /** As the notice names it: "Joint Committee on Housing". */
    committee: string
    to: string[]
    /** The subject line its notice sets. */
    subject?: NoticeSubject
  }
): Letter {
  const ours = subjectOf(i)
  const subject = !i.subject
    ? ours
    : i.subject.whole
    ? i.subject.text
    : `${i.subject.text} – ${ours}`
  return {
    ...head(i),
    to: i.to.join(", "),
    subject: subject + updatedSuffix(i),
    salutation: `Dear Chairs and members of the ${i.committee},`,
    paragraphs: [
      `I am writing ${SIDES[i.position].on} ${billNumber(
        i.bill.id
      )}, “${titleOf(i)}”.`,
      ...paragraphsOf(i.content)
    ],
    signature: [i.author, i.email],
    footer: `Sent through MAPLE, where this testimony is posted publicly${
      i.hasAttachment ? " with its attached file" : ""
    }: ${publicAt(i)}`
  }
}

/** The one email more that tells the committee how many people co-signed: the
 * letter the author approved, as it was, under a line that gives the number. */
export function renderCosignTotalLetter(
  approved: Letter,
  { cosigns, sentOn }: { cosigns: number; sentOn: string }
): Letter {
  const people = cosigns === 1 ? "1 person has" : `${cosigns} people have`
  return {
    ...approved,
    subject: `${approved.subject} (co-signed by ${cosigns} ${
      cosigns === 1 ? "person" : "people"
    })`,
    paragraphs: [
      `I sent you this testimony on ${sentOn}. Since I published it, ${people} co-signed it on MAPLE.`,
      ...approved.paragraphs
    ]
  }
}
