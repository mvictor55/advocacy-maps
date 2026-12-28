import { Meta, StoryObj } from "@storybook/react"
import digestEmail from "functions/src/email/digestEmail.handlebars"
import { EmailTemplateRenderer } from "./EmailTemplateRenderer"
import {
  BillChangeDigest,
  CosignedEditDigest,
  BillDigest,
  BillResult,
  ConferenceDigest,
  MovesDigest,
  NewNumbersDigest,
  NotificationEmailDigest,
  SubIssueNewsDigest,
  UserDigest
} from "functions/src/notifications/emailTypes"
import { CONFERENCE_STANCES } from "functions/src/shared/conferences"
import { Frequency } from "components/auth"

const meta: Meta = {
  title: "Email Templates/Notifications Digest",
  component: EmailTemplateRenderer,
  decorators: [
    Story => (
      // Use a narrow window to represent an email client
      // TODO: May need to update to match styling of a real email client
      <div style={{ background: "white", width: "600px", minHeight: "80vh" }}>
        <Story />
      </div>
    )
  ]
}

export default meta

type Story = StoryObj<typeof EmailTemplateRenderer>

// Generate test data for the digest email

// Summary of Bills
const bills: BillDigest[] = [
  {
    billId: "H868",
    billName:
      "An Act improving campaign finance reporting by state ballot question committees",
    billCourt: "194",
    endorseCount: 2,
    neutralCount: 0,
    opposeCount: 1
  },
  {
    billId: "H1436",
    billName: "An Act relative to debt-free public higher education",
    billCourt: "194",
    endorseCount: 2,
    neutralCount: 0,
    opposeCount: 0
  },
  {
    billId: "H533",
    billName: "An Act to expand the use of career and academic plans",
    billCourt: "194",
    endorseCount: 10,
    neutralCount: 2,
    opposeCount: 24
  },
  {
    billId: "H841",
    billName:
      "An Act granting the city of Boston the authority to endow legal voting rights in municipal elections for city of Boston residents aged 16 and 17 years old",
    billCourt: "194",
    endorseCount: 35,
    neutralCount: 20,
    opposeCount: 10
  },
  {
    billId: "H54",
    billName:
      "An Act to build resilient infrastructure to generate higher-ed transformation",
    billCourt: "194",
    endorseCount: 0,
    neutralCount: 0,
    opposeCount: 1
  }
]

const billResults: BillResult[] = [
  {
    billId: "H868",
    court: "194",
    position: "endorse"
  },
  {
    billId: "H1436",
    court: "194",
    position: "neutral"
  },
  {
    billId: "S2581",
    court: "194",
    conferenceId: "student-learning-and-mental-health",
    stance: "Pass the Senate version"
  },
  {
    billId: "H533",
    court: "194",
    position: "oppose"
  },
  {
    billId: "H841",
    court: "194",
    position: "endorse"
  },
  {
    billId: "H54",
    court: "194",
    position: "oppose"
  },
  {
    billId: "H66",
    court: "194",
    position: "neutral"
  },
  {
    billId: "H30",
    court: "194",
    position: "endorse"
  }
]

const generateTestUserData = (
  userId: string,
  userName: string,
  numBillsWithTestimony: number
): UserDigest => {
  return {
    userId,
    userName,
    bills: billResults.slice(0, Math.min(7, numBillsWithTestimony)), // need a potential 7th bill to trigger 'See more' option
    newTestimonyCount: numBillsWithTestimony
  }
}

const users = [
  generateTestUserData("0BvO7rSlFjRVHuLfd7RlHRYg2DN1", "John Doe", 7),
  generateTestUserData("2jBTpZQ1kXVVSaJvLy2mxfduoc64", "Jane Roe", 6),
  generateTestUserData(
    "381slAnGbzP6atlF4Af4D9pYQT24",
    "Society for the Humane Prevention of Testimony",
    5
  ),
  generateTestUserData("Nyvk23VDNQSoK9TQ9LK5xF1DwT64", "Person McPersonson", 4),
  generateTestUserData("QDPq42rNB0O6wqVzfMmDHmNE8sN3", "Iranout Ofnameideas", 3)
]

// Invented conference committees, counted by stance.
const conferenceStances = (counts: number[]) =>
  Object.values(CONFERENCE_STANCES).map((stance, i) => ({
    stance,
    count: counts[i]
  }))
const conferences: ConferenceDigest[] = [
  {
    conferenceId: "quiet-libraries",
    conferenceName: "Quiet Libraries",
    court: "194",
    newTestimonyCount: 6,
    stances: conferenceStances([3, 1, 0, 2])
  },
  {
    conferenceId: "harbor-ferries",
    conferenceName: "Harbor Ferries",
    court: "194",
    newTestimonyCount: 1,
    stances: conferenceStances([0, 0, 1, 0])
  }
]

// Invented steps, on the bills above: many bills in one step, bills in
// several, and a bill followed on its own.
const movedBill = ({ billId, billCourt, billName }: BillDigest) => ({
  billId,
  billCourt,
  billName
})
const moves: MovesDigest[] = [
  {
    name: "Voting access and registration",
    url: "https://mapletestimony.org/issues",
    billCount: 15,
    steps: [
      {
        branch: "House",
        action: "Accompanied a study order, see H9999",
        words: "Sent to study",
        bills: bills.slice(0, 3).map(movedBill),
        moreBills: 11
      },
      {
        branch: "House",
        action:
          "Bill reported favorably by committee and referred to the committee on House Ways and Means",
        words: "Advanced by a committee",
        bills: bills.slice(3, 4).map(movedBill),
        moreBills: 0
      }
    ],
    moreSteps: 0
  },
  {
    name: null,
    url: null,
    billCount: 1,
    steps: [
      {
        branch: "Senate",
        action: "Passed to be engrossed",
        words: "Passed the Senate",
        bills: bills.slice(4).map(movedBill),
        moreBills: 0
      }
    ],
    moreSteps: 0
  }
]
const subIssueNews: SubIssueNewsDigest[] = [
  { name: "Home insurance", carried: true, closed: false, billCount: 0 },
  { name: "Public transit", carried: false, closed: false, billCount: 4 },
  { name: "Lighthouses", carried: false, closed: true, billCount: 0 }
].map(news => ({ ...news, url: "https://mapletestimony.org/issues" }))

const newNumbers: NewNumbersDigest[] = [
  {
    name: "An Act to expand the use of career and academic plans",
    url: "https://mapletestimony.org/issues",
    hearing: false,
    bills: [{ billId: "H9001", billCourt: "194" }],
    moreBills: 0,
    billCount: 1
  },
  {
    name: "Voting access and registration",
    url: "https://mapletestimony.org/issues",
    hearing: true,
    bills: ["H9002", "S9003", "S9004"].map(billId => ({
      billId,
      billCourt: "194"
    })),
    moreBills: 2,
    billCount: 5
  }
]

const billChanges: BillChangeDigest[] = [
  {
    billId: "H9005",
    billCourt: "194",
    billName: "An Act to expand the use of career and academic plans",
    action: "Accompanied a new draft, see H9001",
    newNumber: {
      billId: "H9001",
      billName: "An Act relative to career and academic plans"
    },
    favorable: false,
    adverse: false,
    study: false,
    open: true
  },
  ...(["favorable", "adverse", "study"] as const).map((kind, i) => ({
    billId: `S900${6 + i}`,
    billCourt: "194",
    billName: "An Act relative to voter registration",
    action: {
      favorable:
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means",
      adverse: "Committee recommended ought NOT to pass",
      study: "Accompanied a study order, see S9010"
    }[kind],
    newNumber: null,
    favorable: kind === "favorable",
    adverse: kind === "adverse",
    study: kind === "study",
    open: true
  }))
]

const cosignedEdits: CosignedEditDigest[] = [
  {
    testimonyId: "testimony-1",
    authorName: "Jordan Example",
    billId: "H9005",
    billCourt: "194",
    billName: "An Act to expand the use of career and academic plans",
    signedVersion: 1,
    kept: true,
    changed: false,
    returned: false,
    was: "supported the bill",
    now: "supports the bill"
  },
  {
    testimonyId: "testimony-2",
    authorName: "Example Housing Coalition",
    billId: "S9006",
    billCourt: "194",
    billName: "An Act relative to voter registration",
    signedVersion: 2,
    kept: false,
    changed: true,
    returned: false,
    was: "supported the bill",
    now: "opposes the bill"
  }
]

const generateTestData = (
  frequency: Exclude<Frequency, "None">,
  numBills: number,
  numUsers: number,
  numConferences = 0
): NotificationEmailDigest => {
  const endDateDay = {
    Monthly: "30",
    Weekly: "07",
    Daily: "02"
  }[frequency]
  return {
    notificationFrequency: frequency,
    startDate: new Date("2025-04-01T04:00:00Z"),
    endDate: new Date(`2025-04-${endDateDay}T04:00:00Z`),
    bills: bills.slice(0, Math.min(4, numBills)),
    users: users.slice(0, Math.min(4, numUsers)),
    numBillsWithNewTestimony: numBills,
    numUsersWithNewTestimony: numUsers,
    ballotQuestions: [],
    numBallotQuestionsWithNewTestimony: 0,
    conferences: conferences.slice(0, numConferences),
    numConferencesWithNewTestimony: numConferences,
    moves: [],
    numBillsMoved: 0,
    numMoreMoves: 0,
    subIssues: [],
    newNumbers: [],
    billChanges: [],
    numMoreBillChanges: 0,
    cosignedEdits: [],
    numMoreCosignedEdits: 0
  }
}

// Frequency is guaranteed to be Monthly, Weekly or Daily,
// and there must be at least 1 bill OR 1 user with testimony
// or else a digest wouldn't be generated
const createDigestStory = (context: NotificationEmailDigest) => {
  return {
    args: {
      templateSrcUrl: digestEmail,
      context
    }
  }
}

export const FullDigest: Story = createDigestStory(
  generateTestData("Monthly", 4, 4)
)
export const DailyDigest: Story = createDigestStory(
  generateTestData("Daily", 5, 5)
)
export const OnlyBills: Story = createDigestStory(
  generateTestData("Weekly", 5, 0)
)

export const OnlyConferences: Story = createDigestStory(
  generateTestData("Weekly", 0, 0, 2)
)

export const BillsThatMoved: Story = createDigestStory({
  ...generateTestData("Weekly", 0, 0),
  moves,
  numBillsMoved: 16,
  subIssues: subIssueNews,
  newNumbers
})

export const BillsYouTestifiedOn: Story = createDigestStory({
  ...generateTestData("Weekly", 0, 0),
  billChanges,
  numMoreBillChanges: 2
})

export const TestimonyYouCosigned: Story = createDigestStory({
  ...generateTestData("Weekly", 0, 0),
  cosignedEdits,
  numMoreCosignedEdits: 1
})

export const OnlyUsers: Story = createDigestStory(
  generateTestData("Weekly", 0, 5)
)

export const TooManyBills: Story = createDigestStory(
  generateTestData("Monthly", 100, 0)
)

export const TooManyUsers: Story = createDigestStory(
  generateTestData("Monthly", 0, 100)
)

export const TooManyBillsAndUsers: Story = createDigestStory(
  generateTestData("Monthly", 100, 100)
)
