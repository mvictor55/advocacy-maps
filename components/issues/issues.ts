import type { IssueConfig } from "./types"

/**
 * The issue pages, written by hand. This is a pilot of one idea: bills that a
 * committee heard at the same hearing belong together, so a hearing's agenda
 * can stand in for a sub-issue. An issue names its hearings here and nothing
 * else; each sub-issue's name and bills come from the hearing
 * (docs/issue-pages.md).
 */
export const issues: IssueConfig[] = [
  {
    id: "community-health",
    court: 194,
    name: "Community Health",
    description:
      "Bills that shape where and how Massachusetts residents get care: primary care, community health centers, the health care workforce, MassHealth and the Health Safety Net.",
    subIssues: [
      {
        id: "primary-care-workforce-medical-debt",
        // Joint Committee on Health Care Financing, May 12, 2025.
        hearingId: "hearing-5162",
        // S867, heard here, was redrafted as S3116 and passed as S3141.
        conferenceIds: ["primary-care"]
      },
      {
        id: "masshealth-health-equity-health-safety-net",
        // Joint Committee on Health Care Financing, July 15, 2025.
        hearingId: "hearing-5267"
      }
    ]
  }
]

export const findIssue = (court: number, id: string) =>
  issues.find(i => i.court === court && i.id === id)
