import { flags } from "../featureFlags"
import type { IssueConfig } from "./types"

/** Where and how residents get care: the pilot's two hearings. */
const careLine =
  "Bills that shape where and how Massachusetts residents get care: primary care, community health centers, the health care workforce, MassHealth and the Health Safety Net."

const careHearings: IssueConfig["subIssues"] = [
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

/**
 * The issue pages, written by hand. This is a pilot of two ideas
 * (docs/issue-pages.md):
 *
 * - Bills that a committee heard at the same hearing belong together, so a
 *   hearing's agenda can stand in for a sub-issue. Such a sub-issue names its
 *   hearing here and nothing else; its name and bills come from the hearing.
 * - An issue can open with what communities say they need, counted from
 *   published assessments, and lead from each need to the bills that touch
 *   it.
 */
export const issues: IssueConfig[] = [
  {
    id: "community-health",
    court: 194,
    name: "Community Health",
    description:
      "What Massachusetts communities say they need to be healthy, and the bills before the Legislature that touch those needs.",
    needs: {
      intro:
        "Hospitals, health departments and community coalitions publish assessments of what their region's residents need to be healthy, written from resident input and local health data. MAPLE read five from across Massachusetts, dated 2024 and 2025, and counted how many name each need as a priority.",
      method:
        "A need is counted for an assessment when the assessment, or the plan built on it, lists it among its priorities. Wordings that mean the same thing are counted together, such as “Behavioral Health” and “Mental Health and Substance Use”. Two counts rest on MAPLE's reading. Beth Israel Deaconess's “Social Determinants of Health” is counted under social and economic conditions. Western Massachusetts is counted under access to care and under social and economic conditions because its 2025 assessment carries those priority areas forward from 2022. Five assessments are a sample, not the whole state.",
      also: "Named by one assessment, Greater Worcester's: broadband, the health care workforce, help navigating public benefits, and culturally representative health care.",
      assessments: [
        {
          id: "boston",
          place: "Boston",
          title: "Community Health Improvement Plan 2025–2028",
          by: "Boston Community Health Collaborative",
          url: "https://www.boston.gov/community-health-planning"
        },
        {
          id: "bidmc",
          place: "Beth Israel Deaconess",
          title: "FY26–FY28 Implementation Strategy",
          by: "Beth Israel Deaconess Medical Center",
          url: "https://www.bidmc.org/-/media/files/beth-israel-org/about-bidmc/helping-our-community/community-initiatives/community-benefits/bidmc-community-health-implementation-strategy-2026.pdf"
        },
        {
          id: "western-ma",
          place: "Western Massachusetts",
          title: "2025 Community Health Needs Assessment",
          by: "Coalition of Western Massachusetts Hospitals and Insurer",
          url: "https://www.publichealthwm.org/CHNA/2025methods"
        },
        {
          id: "worcester",
          place: "Greater Worcester",
          title: "2024 Greater Worcester Community Health Assessment",
          by: "Worcester Division of Public Health and partners",
          url: "https://www.worcesterma.gov/building-a-healthy-community/cha"
        },
        {
          id: "south-coast",
          place: "South Coast",
          title: "2025 Community Health Needs Assessment",
          by: "South Coast Community Health Alliance",
          url: "https://www.southcoast.org/?p=282792"
        }
      ],
      needs: [
        {
          id: "access-to-care",
          name: "Access to care",
          namedBy: ["boston", "bidmc", "western-ma", "south-coast"],
          issueId: "access-to-care"
        },
        {
          id: "social-and-economic-conditions",
          name: "Social and economic conditions",
          namedBy: ["boston", "bidmc", "western-ma", "south-coast"]
        },
        {
          id: "housing",
          name: "Housing",
          namedBy: ["boston", "worcester", "south-coast"]
        },
        {
          id: "mental-health-and-substance-use",
          name: "Mental health and substance use",
          namedBy: ["bidmc", "western-ma", "south-coast"],
          subIssueId: "mental-health"
        },
        {
          id: "food-access",
          name: "Food access",
          namedBy: ["boston", "south-coast"]
        },
        {
          id: "maternal-health",
          name: "Maternal health",
          namedBy: ["western-ma", "south-coast"],
          subIssueId: "maternal-health"
        },
        {
          id: "chronic-disease",
          name: "Chronic disease",
          namedBy: ["bidmc", "south-coast"],
          subIssueId: "heart-health",
          note: "None of the five names heart health on its own."
        },
        {
          id: "built-environment",
          name: "Built environment",
          namedBy: ["worcester", "south-coast"]
        }
      ]
    },
    subIssues: [
      {
        id: "mental-health",
        name: "Mental Health",
        billIds: ["H4667", "H5230", "S1394", "H4897", "H4895", "S874", "H1396"]
      },
      {
        id: "maternal-health",
        name: "Maternal Health",
        billIds: [
          "S761",
          "H1311",
          "H4343",
          "S171",
          "H272",
          "S1171",
          "H1314",
          "H4899",
          "H1268"
        ]
      },
      {
        id: "heart-health",
        name: "Heart Health",
        billIds: ["H2552", "S1631", "H4945", "H2485"]
      }
    ]
  },
  {
    id: "access-to-care",
    court: 194,
    name: "Access to Care",
    description: careLine,
    partOf: "community-health",
    subIssues: careHearings
  }
]

/** The same where the needs are not shown (issueNeeds): Community Health as
 * it was before them, the two hearings Access to Care holds. */
export const issuesWithoutNeeds: IssueConfig[] = [
  {
    id: "community-health",
    court: 194,
    name: "Community Health",
    description: careLine,
    subIssues: careHearings
  }
]

export const findIssue = (court: number, id: string) =>
  (flags().issueNeeds ? issues : issuesWithoutNeeds).find(
    i => i.court === court && i.id === id
  )
