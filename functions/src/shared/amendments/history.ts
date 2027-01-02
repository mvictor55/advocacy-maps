/**
 * What a bill's own history says of its amendments: what became of each, and
 * which other numbers the bill had. Fixed rules, by the Legislature's words.
 */

/** A line of a bill's history, as the Legislature's feed has it. */
export type HistoryLine = {
  Date: string | null
  Branch: string
  Action: string
}

export type Outcome =
  | "adopted"
  | "rejected"
  | "withdrawn"
  /** Listed under a consolidated amendment, which alone was voted on. */
  | "consolidated"
  /** "laid aside as duplicative". */
  | "laidAside"
  /** "ruled unconstitutional", "ruled out of order". */
  | "ruledOut"
  /** A committee recommended it, and no vote on it is recorded. */
  | "pending"

/** What stands for the number of the Governor's amendment, which has none. */
export const GOVERNORS = "G"

export type Decision = {
  outcome: Outcome
  /** "2026-07-23". A few lines of the record have none. */
  date: string | null
  /** How many amendments were "considered as one", with this one. */
  together?: number
  /** The recorded vote: the yeas, then the nays. */
  vote?: [yeas: number, nays: number]
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim()

const WORDS: [RegExp, Outcome][] = [
  [/\brejected\b/i, "rejected"],
  [/\badopted\b/i, "adopted"],
  [/\bwithdrawn\b/i, "withdrawn"],
  [/\blaid aside\b/i, "laidAside"],
  [/\bruled\b/i, "ruledOut"]
]
const NUMBER = "#?\\d+(?:\\.\\d+)*"
const ONE = new RegExp(`^Amendment (${NUMBER})(?= |$)`, "i")
const LETTERED = /^Consolidated amendment "?([A-Z]{1,2})"?(?= |$)/i
const AS_ONE =
  /^The following amendments were considered as one and ([a-z ]+?) ?:/i
const FROM_GOVERNOR = /^Governor['’]s amendment (?=adopted|rejected)/i
const VOTE = /\b(\d+) YEAS? to (\d+) NAYS?\b|\bYeas (\d+) to Nays (\d+)\b/i

const outcomeIn = (words: string) =>
  WORDS.find(([says]) => says.test(words))?.[1] ?? null

/** What the history says became of each amendment voted on, by its number, or
 * its letter where it is a consolidated one. The last word on one stands. */
export function decisions(
  history: readonly HistoryLine[]
): Map<string, Decision> {
  const found = new Map<string, Decision>()
  for (const { Date: at, Action } of history) {
    const line = plain(Action)
    const date = at?.slice(0, 10) ?? null
    const asOne = AS_ONE.exec(line)
    if (asOne) {
      const outcome = outcomeIn(asOne[1])
      const numbers = line.slice(asOne[0].length).match(/\d+(?:\.\d+)*/g) ?? []
      if (outcome)
        for (const number of numbers)
          found.set(number, { outcome, date, together: numbers.length })
      continue
    }
    const number =
      ONE.exec(line)?.[1] ??
      LETTERED.exec(line)?.[1] ??
      (FROM_GOVERNOR.test(line) ? GOVERNORS : undefined)
    // "(Education and Local Aid)" and "(Tarr)" are no words of an outcome.
    const outcome = outcomeIn(line.replace(/\([^)]*\)/g, ""))
    if (!number || !outcome) continue
    const vote = VOTE.exec(line)
    found.set(number.replace("#", "").toUpperCase(), {
      outcome,
      date,
      ...(vote
        ? { vote: [Number(vote[1] ?? vote[3]), Number(vote[2] ?? vote[4])] }
        : {})
    })
  }
  return found
}

/** What became of an amendment that is a whole new text for the bill. The
 * history goes by the number it is printed under: "Amended by substitution of a
 * bill with the same title, see H4645", "New draft substituted, see H5610". */
export function wholeTextDecision(
  printed: string,
  history: readonly HistoryLine[]
): Decision | null {
  const [, chamber, digits] = /^([HS])(\d+)/.exec(printed) ?? []
  const names = new RegExp(`\\b${chamber} ?${digits}\\b`, "i")
  const lines = history
    .map(({ Date: at, Action }) => ({
      date: at?.slice(0, 10) ?? null,
      says: plain(Action)
    }))
    .filter(({ says }) => names.test(says))
  const voted = lines.find(({ says }) =>
    /^(?:read [a-z]+(?: and [a-z]+)?, )?(?:amended|(?:re)?(?:printed|published),? as amended|(?:new draft )?substituted)\b/i.test(
      says
    )
  )
  if (voted) return { outcome: "adopted", date: voted.date }
  const recommended = lines.find(({ says }) =>
    /^(?:committee recommended|reported)\b.*\bamendment\b/i.test(says)
  )
  return recommended ? { outcome: "pending", date: recommended.date } : null
}

/** "Published as amended, see H5576", "Reprinted, as amended, see S3228". */
const BECAME =
  /^(?:published|reprinted|printed),? as amended,? see (?:text of )?([HS]) ?(\d+)\b/i
/** "H5562, published as amended", "Text of S3178, reprinted as amended". */
const WAS =
  /^(?:text of )?([HS]) ?(\d+),? (?:published|reprinted|printed),? as amended\b/i

/** The number a bill was printed under before or after it was amended, in the
 * same chamber. The history of a House bill also says what became of the
 * Senate's text for it: that is another text, so it is passed over. */
export function otherPrintings(
  bill: string,
  history: readonly HistoryLine[]
): { became: string[]; was: string[] } {
  const named = (says: RegExp) =>
    Array.from(
      new Set(
        history.flatMap(({ Action }) => {
          const found = says.exec(plain(Action))
          return found ? [`${found[1].toUpperCase()}${found[2]}`] : []
        })
      )
    ).filter(other => other[0] === bill[0] && other !== bill)
  return { became: named(BECAME), was: named(WAS) }
}

/** The bill that a text was written to take the place of, in the other chamber:
 * "Text of an amendment, see S3064". */
export const textFor = (history: readonly HistoryLine[]): string | null => {
  for (const { Action } of history) {
    const found =
      /^text of (?:an |the |house |senate |a )?(?:still |further )*amendments?\b.*?\b(?:see|to) ([HS]) ?(\d+)\b/i.exec(
        plain(Action)
      )
    if (found) return `${found[1].toUpperCase()}${found[2]}`
  }
  return null
}

/** The text a chamber put in the place of a bill from the other: "inserting in
 * place thereof the text of S3178". */
export const replacedBy = (history: readonly HistoryLine[]): string[] =>
  Array.from(
    new Set(
      history.flatMap(({ Action }) => {
        const found =
          /^(?:read second, )?amended\b.*\binserting in place thereof the text of ([HS]) ?(\d+)\b/i.exec(
            plain(Action)
          )
        return found ? [`${found[1].toUpperCase()}${found[2]}`] : []
      })
    )
  )

/** The bill that a conference committee reported on: "Reported on a part of
 * H4615". Null for a bill that came from no conference. */
export function conferenceOf(history: readonly HistoryLine[]): string | null {
  const lines = history.map(({ Action }) => plain(Action))
  if (
    !lines.some(line =>
      /^reported from the committee of conference/i.test(line)
    )
  )
    return null
  for (const line of lines) {
    const on =
      /^reported on (?:a part of |the residue of )?([HS]) ?(\d+)\b/i.exec(line)
    if (on) return `${on[1].toUpperCase()}${on[2]}`
  }
  return null
}
