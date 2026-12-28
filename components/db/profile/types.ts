import { Frequency, Role } from "../../auth"
import { OrgCategory } from "../../auth"

export type ProfileMember = {
  district: string
  id: string
  name: string
}

export type ContactInfo = {
  publicEmail: string
  publicPhone?: number
  website?: string
}

export const SOCIAL_NETWORKS = [
  "linkedIn",
  "twitter",
  "instagram",
  "fb",
  "blueSky",
  "mastodon"
] as const

export type SocialLinks = Partial<
  Record<(typeof SOCIAL_NETWORKS)[number], string>
>

export type Profile = {
  topicName: string
  role: Role
  fullName?: string
  email?: string | null
  representative?: ProfileMember
  senator?: ProfileMember
  public?: boolean
  notificationFrequency?: Frequency
  nextDigestAt?: FirebaseFirestore.Timestamp
  about?: string
  social?: SocialLinks
  profileImage?: string
  billsFollowing?: string[]
  contactInfo?: ContactInfo
  location?: string
  orgCategories?: OrgCategory[] | ""
  phoneVerified?: boolean
  /** For a legislator account, whose page it is: the member code. */
  memberId?: string | null
  website?: string
  /** A legislator's statement and priorities, written by their office. Read
   * them with `readOwnWords` and `readPriorities`
   * (components/LegislatorProfile/priorities.ts). */
  inTheirOwnWords?: string
  priorityOneIcon?: string
  priorityOneIssue?: string
  priorityOneName?: string
  priorityOneText?: string
  priorityTwoIcon?: string
  priorityTwoIssue?: string
  priorityTwoName?: string
  priorityTwoText?: string
  priorityThreeIcon?: string
  priorityThreeIssue?: string
  priorityThreeName?: string
  priorityThreeText?: string
  priorityFourIcon?: string
  priorityFourIssue?: string
  priorityFourName?: string
  priorityFourText?: string
  priorityFiveIcon?: string
  priorityFiveIssue?: string
  priorityFiveName?: string
  priorityFiveText?: string
}
