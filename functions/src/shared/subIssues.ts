import { HOUSING_SUB_ISSUES } from "./housingSubIssues"
import { homedBills, isSorted, SortedBill, sortedBills } from "./sortedBills"

/**
 * The sub-issues people follow from one session to the next. A sub-issue is a
 * subject; a hearing is an event, which can take up several.
 *
 * An issue goes by these sub-issues in a session once its bills there have
 * been sorted into them one by one (sortedBills/), and every issue does from
 * the 195th session on. In the 194th the parts of an issue not yet sorted are
 * its hearings: what one committee heard on one day. That mixes subjects,
 * leaves a new session with nothing to follow until committees schedule their
 * hearings, and committees group and name them differently each time (of the
 * 194th's named hearings, 8 in 100 kept a name from the 193rd).
 *
 * Housing was sorted first. The sub-issues of the other issues are still
 * whole hearings of the 194th, joined and renamed. To move an issue over,
 * list its sub-issues here with no hearings (as Housing's are) and add its
 * sorted bills. Nothing else names an issue that has moved.
 *
 * To add a sub-issue, add an entry with a number of MAPLE's own
 * (OWN_NUMBERS). To close one, delete its entry: its followers are told, by
 * the name they followed it under, and their record of it goes
 * (functions/src/subIssues). Never reuse a number or change one. To rename
 * one, change its name and nothing else.
 *
 * The names were drafted with AI, and are for MAPLE to review.
 */
export type SubIssue = {
  /** Its number, in its address and its followers' records: that of the
   * first hearing it was drawn from, or one of MAPLE's own. */
  id: number
  /** The issue it is under, by its key (ISSUE_COMMITTEES). */
  issue: IssueName
  name: string
  /** What it covers, in a sentence: what its bills are sorted by, and what
   * its page says under its name. Only sorted issues have it. */
  covers?: string
  /** The hearings it stands for, by the Legislature's numbers. A bill filed
   * again under the title of one heard at any of them goes here. None in an
   * issue whose bills are sorted one by one. */
  from: readonly number[]
}

/**
 * The first number for a sub-issue that keeps no hearing's. The Legislature
 * numbers its hearings upward as it schedules them: about 5,800 of them in
 * the years to 2026, a few hundred a year. It would not reach a million for
 * thousands of years, so a number from here up can never be a hearing's.
 */
export const OWN_NUMBERS = 1_000_001

/** The committees that work on each issue of the guided sign-up, by the
 * Legislature's codes (components/getStarted/issues.ts). */
export const ISSUE_COMMITTEES = {
  housing: ["J28"],
  transportation: ["J27"],
  arts: ["J30"],
  "public-health": ["J16"],
  "health-costs": ["J24"],
  "mental-health": ["J18"],
  "older-adults": ["J44", "J46"],
  veterans: ["J31"],
  schools: ["J14"],
  colleges: ["J29"],
  families: ["J13"],
  energy: ["J37"],
  environment: ["J21"],
  farming: ["J45", "J38"],
  elections: ["J15"],
  courts: ["J19"],
  "public-safety": ["J22"],
  "state-government": ["J25"],
  "local-government": ["J10"],
  "public-employees": ["J23"],
  emergencies: ["J52"],
  jobs: ["J43"],
  taxes: ["J26"],
  technology: ["J33"],
  economy: ["J12"],
  consumers: ["J17"],
  insurance: ["J11"],
  cannabis: ["J50"],
  "small-business": ["J47"]
} as const satisfies Record<string, readonly string[]>

export type IssueName = keyof typeof ISSUE_COMMITTEES

/** The last session in which an issue can still go by its hearings. */
const LAST_BY_HEARING = 194

/** Whether an issue's parts in a session are the sub-issues of this list, and
 * not its hearings: from the 195th session on, and before it for an issue
 * whose bills have been sorted (sortedBills/). */
export const goesBySubIssues = (court: number, issue: string) =>
  court > LAST_BY_HEARING || isSorted(court, issue)

/** The session a sub-issue's bills were last heard in, whose titles place a
 * new session's bills. */
export const PRIOR_COURT = LAST_BY_HEARING

const under = (
  issue: IssueName,
  entries: [name: string, ...from: number[]][]
): SubIssue[] =>
  entries.map(([name, ...from]) => ({ id: from[0], issue, name, from }))

export const SUB_ISSUES: readonly SubIssue[] = [
  ...HOUSING_SUB_ISSUES.map(
    (entry): SubIssue => ({ ...entry, issue: "housing", from: [] })
  ),
  ...under("transportation", [
    ["Public transit", 5345],
    ["Biking, walking and self-driving vehicles", 5226, 5694],
    ["Traffic cameras and vehicle safety", 5195],
    ["Driver's licenses and education", 5270],
    ["Vehicle sales and registration", 5174],
    ["Tolls and transportation funding", 5407, 5115, 5573],
    ["Trucks, school buses, aviation and veterans' plates", 5294],
    ["License plates, data and railroads", 5400],
    ["Accessibility, motorcycles and water transportation", 5431],
    ["Road maintenance, impaired driving and dedications", 5454, 5782]
  ]),
  ...under("arts", [
    ["Access to library materials", 5295],
    ["Arts, culture and tourism", 5430]
  ]),
  ...under("public-health", [
    ["Vaccines", 5211],
    ["Emergency medical services and local public health", 5239],
    ["Reproductive health and vital records", 5268, 5532],
    ["Children's health and tobacco", 5288],
    ["Disease prevention, screening and pharmacies", 5221],
    ["Nursing, home care staffing and patient safety", 5236],
    ["Hospitals, health workforce and disposition of remains", 5390],
    ["End-of-life options, defibrillators and athletic training", 5111]
  ]),
  ...under("health-costs", [
    ["Primary care and medical debt", 5162],
    ["Hospital costs, oversight and drug prices", 5193],
    ["Single-payer health care", 5210],
    ["MassHealth for children and people with disabilities", 5264],
    ["MassHealth for older adults", 5265],
    ["MassHealth benefits and payments to providers", 5267]
  ]),
  ...under("mental-health", [
    ["Youth mental health", 5261],
    ["Mental health workforce and studies", 5319],
    ["Harm reduction", 5328],
    ["Involuntary commitment", 5401],
    ["Patient rights and care in prisons", 5421],
    ["Insurance parity and opioids", 5450],
    ["Treatment settings and psychedelics", 5466]
  ]),
  ...under("older-adults", [
    ["Home care and assisted living", 5154, 5686],
    ["Nursing homes and long-term care", 5355],
    ["Elder abuse, safety and dementia care", 5186],
    ["Aging services and councils on aging", 5120]
  ]),
  ...under("veterans", [
    ["Veterans' benefits and families", 5233],
    ["Veterans' services and health care", 5316],
    ["National Guard and Reserves", 5354],
    ["Veterans' taxes and annuities", 5444],
    ["Recognition, and who counts as a veteran", 5394],
    ["Resolutions to Congress", 5469]
  ]),
  ...under("schools", [
    ["Special education", 5486],
    ["Early education and child care", 5335],
    ["Curriculum and teaching", 5362],
    ["Testing and school governance", 5459],
    ["School climate and safety", 5220],
    ["Discipline and student support", 5263],
    ["Student health", 5299],
    ["Teachers and school staff", 5429, 5500],
    ["School buildings, funding and technology", 5168],
    ["Charter, vocational and innovation schools", 5396],
    ["Career readiness, rural schools and transportation", 5189],
    ["English learners, sports and activities", 5141]
  ]),
  ...under("colleges", [
    ["Tuition and student aid", 5289],
    ["Admissions and college credit", 5148],
    ["Faculty, staff and endowments", 5356],
    ["Campus buildings and investment", 5183]
  ]),
  ...under("families", [
    ["Child welfare and foster care", 5271, 5279, 5169],
    ["Developmental disability services", 5214, 5334],
    ["Cash and food assistance", 5353],
    ["Accessibility for people with disabilities", 5377],
    ["Caregivers and human services agencies", 5432]
  ]),
  ...under("energy", [
    ["Utility rates and electricity suppliers", 5202, 5726, 5241],
    ["Energy efficiency and Mass Save", 5379],
    ["Solar power", 5411],
    ["Offshore wind and energy storage", 5318],
    ["Gas and heating fuels", 5467],
    ["Electric vehicles", 5175],
    ["Cutting carbon emissions", 5445],
    ["The electric grid and environmental justice", 5420],
    ["Municipal utilities and smart meters", 5218],
    ["Biomass, the bottle bill and recycling", 5230],
    ["Telecommunications and towing", 5158]
  ]),
  ...under("environment", [
    ["Water, wetlands and climate change", 5190],
    ["Plastics, recycling and waste", 5145],
    ["Toxic chemicals and pollution", 5225],
    ["Climate, energy and environmental justice", 5344],
    ["Pesticides and pollinators", 5442],
    ["Animals, hunting and fishing", 5301],
    ["Parks, land and forests", 5302],
    ["Local projects and environmental agencies", 5252, 5121]
  ]),
  ...under("farming", [
    ["Food system", 5155],
    ["Farming and fisheries", 5348],
    ["Farmland and local food", 5266]
  ]),
  ...under("elections", [
    ["Voting access and registration", 5322],
    ["Who can vote in local elections", 5151],
    ["Election administration", 5224],
    ["Election security", 5272],
    ["Campaign finance", 5426],
    ["Ranked choice voting", 5451, 5545],
    ["Constitutional amendments", 5113]
  ]),
  ...under("courts", [
    ["Family law, probate and estates", 5143],
    ["Crimes and penalties", 5153, 5388],
    ["Criminal and court procedure", 5201],
    ["Criminal justice administration", 5358],
    ["Juvenile justice", 5216],
    ["Sexual assault and domestic violence", 5227],
    ["Immigration and civil rights", 5494],
    ["Prisons, commitment and access to care", 5478],
    ["Property, tenants and foreclosure", 5434],
    ["Privacy and emerging technology", 5281],
    ["Lawsuits and court administration", 5229, 5452]
  ]),
  ...under("public-safety", [
    ["Firearms", 5440],
    ["Law enforcement", 5378],
    ["Prisons and corrections", 5243, 5409],
    ["Fire safety, building standards and emergency response", 5205],
    ["Immigration", 5471]
  ]),
  ...under("state-government", [
    ["Public records and state agencies", 5246],
    ["Open meetings and government accountability", 5422],
    ["Ethics, lobbying and state finance", 5456],
    ["Government purchasing", 5286],
    ["Public construction", 5176, 5391],
    ["State land and property", 5128, 5509, 5808],
    ["State regulations", 5307, 5361],
    ["Boards and commissions", 5441],
    ["State holidays, symbols and honors", 5208, 5489]
  ]),
  ...under("local-government", [
    [
      "Home rule petitions",
      ...[5152, 5330, 5368, 5397, 5438, 5462, 5495, 5503, 5516, 5637],
      ...[5684, 5719, 5741, 5751, 5779, 5802, 5821, 5829]
    ] as [string, ...number[]],
    ["Land use, zoning and permitting", 5291, 5297],
    ["Local governance and finance", 5238, 5326],
    ["Animals, enforcement and town administration", 5212, 5572]
  ]),
  ...under("public-employees", [
    ["Pensions and retirement boards", 5248, 5273, 5134],
    ["Cost of living and retirement benefits", 5376],
    ["Retirement group classifications", 5404, 5405],
    ["Retirement credit for past service", 5364],
    ["Disability and line-of-duty benefits", 5192, 5203],
    ["Health insurance for public employees", 5206],
    ["Pension fund investments", 5285],
    ["Civil service, earnings limits and age limits", 5371],
    [
      "Bills for individual employees",
      ...[5163, 5177, 5359, 5415, 5496, 5534, 5586, 5658, 5701, 5732],
      ...[5770, 5800, 5826]
    ] as [string, ...number[]]
  ]),
  ...under("emergencies", [["Emergency preparedness", 5383]]),
  ...under("jobs", [
    ["Workers' rights and protections", 5161, 5290, 5293],
    ["Wage theft and prevailing wage", 5443],
    ["Unemployment insurance and the minimum wage", 5468],
    ["Workers' compensation and workplace safety", 5228],
    ["Job training and hiring", 5385, 5188]
  ]),
  ...under("taxes", [
    ["Property and local taxes", 5306, 5458],
    ["Income and estate taxes", 5479],
    ["Sales and excise taxes", 5393],
    ["Corporate taxes", 5389],
    ["Real estate transfer fees and higher education", 5351],
    ["Tax credits for families and health", 5369],
    ["Taxes for seniors and people with disabilities", 5234],
    ["Taxes for veterans", 5244],
    ["Farm, land and environment taxes", 5262],
    ["Transportation, telecom and utility taxes", 5427],
    ["Advertising taxes and economic development", 5447],
    ["Payments in lieu of taxes and tax administration", 5406],
    ["Constitutional amendments on taxes", 5108]
  ]),
  ...under("technology", [
    ["Data privacy and cybersecurity", 5114],
    ["Artificial intelligence", 5349],
    ["Social media, broadband and cryptocurrency", 5274]
  ]),
  ...under("economy", [
    ["Gaming and sports betting", 5461],
    ["Business fees and emerging industries", 5199],
    ["Regional development and corporate disclosure", 5387]
  ]),
  ...under("consumers", [
    ["Alcohol sales and licensing", 5171, 5269],
    ["Local liquor licenses", 5630, 5692, 5795, 5810, 5830],
    ["Real estate", 5282],
    ["Car sales and repair", 5416],
    ["Telemarketing, personal data and right to repair", 5395],
    ["Credit cards, event tickets and new professional licenses", 5194],
    ["Trades licenses and product safety", 5147],
    ["Health professions and medical debt", 5357],
    ["Horse racing, gaming and the lottery", 5237],
    ["Retail and animals", 5433, 5656]
  ]),
  ...under("insurance", [
    ["Home insurance", 5372],
    ["Auto insurance", 5187, 5436],
    ["Health insurance", 5146, 5242, 5374, 5392, 5417, 5439],
    ["Health benefits insurers must cover", 5402],
    ["Prescription drug coverage", 5213],
    ["Prior authorization and provider contracts", 5283],
    ["Mental health coverage", 5352],
    ["Life insurance and the insurance industry", 5457],
    ["Flood insurance and insurance company rules", 5170],
    ["Banking", 5448, 5473],
    ["Credit unions, mortgages and debt", 5125],
    ["Financial literacy and fraud", 5403]
  ]),
  ...under("cannabis", [
    ["Cannabis market and licensing", 5118, 5235],
    ["Cannabis testing and public health", 5165],
    ["Cannabis workers, equity and advertising", 5292]
  ]),
  ...under("small-business", [
    ["Small business and community development", 5284, 5251]
  ])
]

/** The sub-issues of an issue, in the order readers see. */
export const subIssuesOf = (issue: string) =>
  SUB_ISSUES.filter(s => s.issue === issue)

/** The sub-issue with a number, by its own. */
export const subIssueOf = (id: number) => SUB_ISSUES.find(s => s.id === id)

/** The sub-issue that stands for a hearing. None for the hearings of an issue
 * whose bills are sorted one by one: 5474 is the number of a hearing and of a
 * sub-issue of Housing, and what that hearing heard went to several. */
export const subIssueFrom = (hearingId: number) =>
  SUB_ISSUES.find(s => s.from.includes(hearingId))

/** The words of a title that tell one bill from another, or "" where there
 * are too few to ("An Act relative to transportation" is a dozen bills). The
 * House and Senate often file one bill as "to prevent" and "preventing". */
export const titleKey = (title: string) => {
  const words = title
    .toLowerCase()
    .replace(/^\s*(an act|resolves?)\s+/, "")
    .replace(
      /^(relative to|relating to|related to|concerning|regarding|to)\s+/,
      ""
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map(word => word.replace(/ing$/, "").replace(/e$/, ""))
  return words.length > 1 ? words.join(" ") : ""
}

type Titled = { id: string; title: string }

/** Bills by number, and by title, with the issue each belongs to. */
type Homes = { byId: Map<string, IssueName>; byTitle: Map<string, IssueName> }

const homes = new Map<number, Promise<Homes>>()

const readHomes = async (court: number): Promise<Homes> => {
  const read: Homes = { byId: new Map(), byTitle: new Map() }
  for (const bill of await homedBills(court)) {
    const { id, title } = bill
    // Every key in the files is an issue's (sortedBills/sorted.test.ts).
    const issue = bill.issue as IssueName
    read.byId.set(id, issue)
    const key = titleKey(title)
    if (key && !read.byTitle.has(key)) read.byTitle.set(key, issue)
  }
  return read
}

/** The bills sorted in a session, read once. */
const homesIn = (court: number) => {
  let read = homes.get(court)
  if (!read) {
    read = readHomes(court)
    homes.set(court, read)
    // Files that could not be fetched are asked for again next time.
    read.catch(() => homes.delete(court))
  }
  return read
}

/**
 * The issue a bill belongs to by its subject, whichever committee has it:
 * where someone sorted it or, in a new session, where last session's bill of
 * the same title was sorted. Null for a bill nobody has sorted: it belongs to
 * its committee's issue.
 */
export async function homeOf(
  court: number,
  { id, title }: Titled
): Promise<IssueName | null> {
  const sorted = (await homesIn(court)).byId.get(id)
  if (sorted || court <= PRIOR_COURT) return sorted ?? null
  return (await homesIn(PRIOR_COURT)).byTitle.get(titleKey(title)) ?? null
}

/** The issue a proposal belongs to, by the first of its bills that was
 * sorted. */
export async function homeOfAny(
  court: number,
  bills: Titled[]
): Promise<IssueName | null> {
  for (const bill of bills) {
    const home = await homeOf(court, bill)
    if (home) return home
  }
  return null
}

/**
 * Which part of an issue each of some bills goes under. A bill is under one
 * at most: where someone sorted it, or else where last session's bill of the
 * same title was. The rest are left out, to be shown as not sorted: guessing
 * from the words of a title put half of last session's bills in the wrong
 * place, and followers would be sent them.
 *
 * Of last session's bills, the first of two with one title counts.
 */
export function placeBills(
  bills: Titled[],
  { sorted = [], last = [] }: { sorted?: SortedBill[]; last?: SortedBill[] }
): Map<string, number> {
  const byHand = new Map(sorted.map(bill => [bill.id, bill.part]))
  const byTitle = new Map<string, number>()
  for (const { title, part } of last) {
    const key = titleKey(title)
    if (key && !byTitle.has(key)) byTitle.set(key, part)
  }
  const placed = new Map<string, number>()
  for (const { id, title } of bills) {
    const part = byHand.get(id) ?? byTitle.get(titleKey(title))
    if (part !== undefined) placed.set(id, part)
  }
  return placed
}

/** The bills an issue's sub-issues heard at the hearings they stand for, each
 * with its part. `heard` is the bills of each hearing. */
export const heardUnder = (
  issue: string,
  heard: Map<number, Titled[]>
): SortedBill[] =>
  subIssuesOf(issue).flatMap(({ id: part, from }) =>
    from.flatMap(hearing =>
      (heard.get(hearing) ?? []).map(({ id, title }) => ({ id, title, part }))
    )
  )

/**
 * The bills of the session before, each with its part of an issue: those
 * sorted one by one, where the issue's were, and otherwise those of the
 * hearings its sub-issues stand for. `heardAt` reads the bills of hearings of
 * PRIOR_COURT, and is asked only for those.
 */
export async function lastSession(
  court: number,
  issue: string,
  heardAt: (hearings: number[]) => Promise<Map<number, Titled[]>>
): Promise<SortedBill[]> {
  if (court <= PRIOR_COURT) return []
  if (isSorted(PRIOR_COURT, issue)) return sortedBills(PRIOR_COURT, issue)
  const from = subIssuesOf(issue).flatMap(s => s.from)
  return from.length > 0 ? heardUnder(issue, await heardAt(from)) : []
}

/**
 * Which part of an issue each of some bills of a session goes under, in an
 * issue that goes by sub-issues there (placeBills, lastSession). A bill that
 * belongs to another issue is under none of this one's.
 */
export async function placeUnder(
  court: number,
  issue: string,
  bills: Titled[],
  heardAt: (hearings: number[]) => Promise<Map<number, Titled[]>>
): Promise<Map<string, number>> {
  const own: Titled[] = []
  for (const bill of bills)
    if (((await homeOf(court, bill)) ?? issue) === issue) own.push(bill)
  if (own.length === 0) return new Map()
  return placeBills(own, {
    sorted: await sortedBills(court, issue),
    last: await lastSession(court, issue, heardAt)
  })
}

/**
 * A proposal's part of an issue in a session, told from the sorted bills
 * alone, for a page that has one proposal at hand. `bills` are its numbers.
 * Null where it is not sorted yet. Undefined where the issue goes by hearings,
 * or where telling would take reading what last session's hearings heard.
 */
export async function partOf(
  court: number,
  issue: string,
  bills: Titled[]
): Promise<number | null | undefined> {
  if (!goesBySubIssues(court, issue)) return undefined
  if (!isSorted(court, issue) && !isSorted(PRIOR_COURT, issue)) return undefined
  const placed = await placeUnder(court, issue, bills, async () => new Map())
  return bills.map(b => placed.get(b.id)).find(p => p !== undefined) ?? null
}

/** The record of a sub-issue in what a reader follows. */
export const subIssueTopicName = (court: number, id: number) =>
  `sub-issue-${court}-${id}`
