import { committeeReports } from "../bill/committeeVotes"
import type { CommitteeRecommendation } from "../hearing/hearing"

/**
 * The committee reports on a thread's bills, with the members named.
 *
 * A bill's record lists each committee's recommendation on it and, where
 * the legislature has them, the members' votes on that recommendation by
 * member code (components/bill/committeeVotes.ts, from the bill page's
 * work). A vote here is on the committee's recommendation, not on the bill:
 * a favorable vote on a study order sends the bill to study.
 *
 * Reports of housekeeping committees (a bill placed in the Orders of the
 * Day, or found correctly drawn) are left to the bill's own page unless
 * they record a vote.
 */
export type NamedMember = { code: string; name: string | null }

export type ThreadReport = {
  /** The bill the report is on. */
  bill: string
  committee: { code: string | null; name: string | null }
  /** The legislature's label for the recommendation: "Favorable", "Study". */
  action: string
  votes: {
    /** What was voted on, in the committee's words. */
    question: string | null
    /** The day, "2026-06-11"; null where the record gives none. */
    date: string | null
    favorable: NamedMember[]
    adverse: NamedMember[]
    reserveRight: NamedMember[]
    noVoteRecorded: NamedMember[]
  }[]
}

/** Recommendations that say something about the proposal even where no
 * vote on them is recorded. */
const SUBSTANTIVE =
  /^(favorable|redraft|accompanied|study|adverse|ought|in part|place on file|compromised)/i

const day = (date: string | null) =>
  /^\d{4}-\d{2}-\d{2}/.exec(date ?? "")?.[0] ?? null

/** Every committee and member code a thread's reports name, to look up. */
export function codesIn(
  bills: { recommendations: CommitteeRecommendation[] | undefined }[]
): { committees: string[]; members: string[] } {
  const reports = bills.flatMap(b => committeeReports(b.recommendations))
  const unique = (codes: (string | null)[]) =>
    Array.from(new Set(codes.filter((c): c is string => !!c)))
  return {
    committees: unique(reports.map(r => r.committeeCode)),
    members: unique(
      reports.flatMap(r =>
        r.votes.flatMap(v => [
          ...v.favorable,
          ...v.adverse,
          ...v.reserveRight,
          ...v.noVoteRecorded
        ])
      )
    )
  }
}

/**
 * A thread's committee reports in the order of its bills, each bill's as
 * its record has them. `names` gives the name for a committee or member
 * code, or undefined where MAPLE has none; the code is kept either way.
 */
export function reportsOf(
  bills: {
    id: string
    recommendations: CommitteeRecommendation[] | undefined
  }[],
  names: {
    committee: (code: string) => string | undefined
    member: (code: string) => string | undefined
  }
): ThreadReport[] {
  const named = (codes: string[]): NamedMember[] =>
    codes.map(code => ({ code, name: names.member(code) ?? null }))
  return bills.flatMap(bill =>
    committeeReports(bill.recommendations)
      .filter(r => r.votes.length > 0 || SUBSTANTIVE.test(r.action))
      .map(
        (report): ThreadReport => ({
          bill: bill.id,
          committee: {
            code: report.committeeCode,
            name: report.committeeCode
              ? names.committee(report.committeeCode) ?? null
              : null
          },
          action: report.action,
          votes: report.votes.map(vote => ({
            question: vote.question,
            date: day(vote.date),
            favorable: named(vote.favorable),
            adverse: named(vote.adverse),
            reserveRight: named(vote.reserveRight),
            noVoteRecorded: named(vote.noVoteRecorded)
          }))
        })
      )
  )
}
