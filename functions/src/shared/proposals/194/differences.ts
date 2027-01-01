import type { Difference } from "../differences"

/**
 * How the bills of each proposal of 2025-2026 differ: a list for each proposal
 * that has something a reader would care about. AI read the bills' full texts on
 * December 31, 2026 and January 1, 2027, as llm/same_proposal_guide.md says, and no
 * person has checked what it wrote. A table that is wrong is put right here.
 */
const differences: Difference[][] = [
  [
    {
      what: "Sex crimes with victims under 18",
      says: {
        H19: "Count only if the member had contact with the victim through work",
        H28: "Count with or without contact through work"
      }
    },
    {
      what: "Taking away the whole pension",
      says: {
        H19: "Must be consistent with the prosecutor's recommendation",
        H28: "The prosecutor's recommendation is only one of the things to consider"
      }
    },
    {
      what: "Members who steal public money",
      says: {
        H19: "Their pension contributions may be used to repay it",
        H28: "No pension or refund of contributions until all of it is repaid"
      }
    },
    {
      what: "Hidden or misreported pay",
      says: {
        H19: "Doesn't count toward a pension if hidden or misreported intentionally",
        H28: "Doesn't count toward a pension if hidden, or if misreported knowingly"
      }
    },
    {
      what: "Survivor's pension after the crime",
      says: {
        H19: "Paid if the board finds that the survivor had no part in it",
        H28: "Paid if the survivor proves, after a hearing, having had no part in it"
      }
    }
  ],
  [
    {
      what: "Alcohol sold for charity",
      says: {
        H37: "Must be donated at no charge",
        H442: "Must be donated at no charge",
        H5351: "May be donated at no charge"
      }
    },
    {
      what: "Who may donate the alcohol",
      says: {
        H37: "Not mentioned",
        H442: "Not mentioned",
        H5351:
          "Individuals and licensed alcohol makers, wholesalers and retailers"
      }
    },
    {
      what: "Existing law on licenses (section 14)",
      says: {
        H37: "Removes its second paragraph",
        H442: "Removes its second paragraph",
        H5351: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "New employees it covers",
      says: {
        H39: "Those hired on or after June 1, 2024",
        H2824: "Those hired on or after June 1, 2022"
      }
    }
  ],
  [
    {
      what: "Past years that must be paid",
      says: {
        H44: "2016, 2017 and 2018",
        H2960: "2016 through 2024",
        S1836: "2016 through 2024"
      }
    }
  ],
  [
    {
      what: "When a child must be born",
      says: {
        H48: "July 1, 2026, or later",
        H3429: "July 1, 2024, or later",
        S2146: "July 1, 2024, or later"
      }
    }
  ],
  [
    {
      what: "Broadcasts that are exempt",
      says: {
        H76: "Newscasts, news interviews, news documentaries and live news, with a warning",
        S44: "Newscasts, news interviews, news documentaries and live news, with a warning",
        S2631:
          "The same, and also commentary of general interest, with a warning"
      }
    }
  ],
  [
    {
      what: "Rules from the Attorney General",
      says: {
        H86: "Not mentioned",
        S197: "The Attorney General may write rules to carry out and enforce the law"
      }
    }
  ],
  [
    {
      what: "Where penalties on streaming companies go",
      says: {
        H91: "Not mentioned",
        S41: "Not mentioned",
        S2556: "Into the Streaming Entertainment Fund"
      }
    }
  ],
  [
    {
      what: "How the grants are split",
      says: {
        H119: "By how much money farms and fisheries each ask for",
        H4420: "By looking at goals for regions and for farms and fisheries",
        S60: "By how much money farms and fisheries each ask for"
      }
    },
    {
      what: "Who runs the fund",
      says: {
        H119: "The secretary of energy and environmental affairs",
        H4420: "The commissioner of agricultural resources",
        S60: "The secretary of energy and environmental affairs"
      }
    }
  ],
  [
    {
      what: "CBD products that people eat",
      says: {
        H143: "Not mentioned",
        S54: "Not mentioned",
        S2800: "Defined as a separate product, with only trace amounts of THC"
      }
    },
    {
      what: "Where the money goes",
      says: {
        H143: "Hemp education fund for five fiscal years, then the state's General Fund",
        S54: "Hemp education fund, with no end date",
        S2800: "Hemp education fund, with no end date"
      }
    },
    {
      what: "10.75% charge on hemp products",
      says: {
        H143: "A tax on the sale",
        S54: "A fee that the seller charges",
        S2800: "A fee that the seller charges"
      }
    }
  ],
  [
    {
      what: "Reasons for the bill",
      says: {
        H158: "Opens with a list, such as cannabis businesses closing and jobs lost",
        S99: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Health questions in youth surveys",
      says: {
        H192: "Health effects, including psychosis symptoms, mood disorders and cannabinoid hyperemesis syndrome",
        S97: "Psychosis symptoms"
      }
    },
    {
      what: "Hospital visits to be studied",
      says: {
        H192: "Include psychiatric emergencies and care for cannabinoid hyperemesis syndrome",
        S97: "Include psychiatric emergencies"
      }
    },
    {
      what: "School discipline to be counted",
      says: {
        H192: "Suspensions, expulsions and diversion programs",
        S97: "Suspensions and expulsions"
      }
    }
  ],
  [
    {
      what: "Illnesses the warnings must name",
      says: {
        H193: "Psychosis, schizophrenia, suicidal thoughts, mood disorders, cannabis use disorder and cannabinoid hyperemesis syndrome",
        S95: "Psychosis, schizophrenia and suicide"
      }
    },
    {
      what: "Products with over 10% THC",
      says: {
        H193: "Warnings must tell of the higher risk",
        S95: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Who leads the commission",
      says: {
        H218: "Chairs of the Legislature's joint committee on children, families and persons with disabilities",
        S164: "Chairs of the Legislature's joint committee on children, families and persons with disabilities",
        S2602:
          "Those chairs, the child advocate and a former first justice (a judge)"
      }
    },
    {
      what: "What the study builds on",
      says: {
        H218: "Work of the Trial Court's Care and Protection Working Group",
        S164: "Work of the Trial Court's Care and Protection Working Group",
        S2602: "Reports from the Trial Court's Permanency Core Working Group"
      }
    },
    {
      what: "The working group's recommendations",
      says: {
        H218: "Not mentioned",
        S164: "Not mentioned",
        S2602:
          "Commission must look into them further or make sure they are carried out"
      }
    }
  ],
  [
    {
      what: "First yearly report due",
      says: { H223: "July 1, 2025", S130: "July 1, 2026" }
    },
    {
      what: "Target date used in reports",
      says: {
        H223: "Pay gap closed by July 1, 2028",
        S130: "Pay gap closed by July 1, 2029"
      }
    }
  ],
  [
    {
      what: "Who children can ask about treatment",
      says: {
        H235: "The department and a health care provider",
        H4599: "The department, a health care provider and their attorney",
        S107: "The department and a health care provider"
      }
    },
    {
      what: "Telling children about support for adulthood",
      says: {
        H235: "Not mentioned as a separate duty",
        H4599:
          "Department must tell them about housing, education and job support",
        S107: "Not mentioned as a separate duty"
      }
    },
    {
      what: "Yearly report on complaints",
      says: {
        H235: "Goes to lawmakers",
        H4599: "Goes to lawmakers and is posted on the department's website",
        S107: "Goes to lawmakers"
      }
    },
    {
      what: "Young adult services up to 23",
      says: {
        H235: "Given in line with federal requirements",
        H4599: "Given, with no mention of federal requirements as a condition",
        S107: "Given in line with federal requirements"
      }
    }
  ],
  [
    {
      what: "When it takes effect",
      says: { H237: "Date left blank", S162: "Within 90 days of its passage" }
    }
  ],
  [
    {
      what: "Parents' immigration status",
      says: {
        H246: "Removed from the case file before the review",
        S142: "Not mentioned"
      }
    },
    {
      what: "Training for review teams",
      says: { H246: "Not mentioned", S142: "At least once a year" }
    }
  ],
  [
    {
      what: "Board members who must be parents",
      says: {
        H247: "At least 1 of 3 members with juvenile justice involvement",
        H4417: "At least 2 of 3 members with juvenile justice involvement",
        S116: "At least 1 of 3 members with juvenile justice involvement"
      }
    }
  ],
  [
    {
      what: "Shelter",
      says: {
        H290: "Not named; services include help with getting stable housing",
        S132: "Named beside services in the rules on consent and refusal"
      }
    }
  ],
  [
    {
      what: "Dollar figure in two tax laws",
      says: {
        H297: "Not mentioned",
        S1942: "Raised from $10,000,000 to $30,000,000",
        S1947: "Raised from $10,000,000 to $30,000,000"
      }
    },
    {
      what: "Report on housing development projects",
      says: {
        H297: "Not mentioned",
        S1942: "Must list each certified project, its rents and its tax credit",
        S1947: "Must list each certified project, its rents and its tax credit"
      }
    },
    {
      what: "Housing study due",
      says: {
        H297: "December 31, 2026",
        S1942: "December 31, 2025",
        S1947: "December 31, 2021"
      }
    }
  ],
  [
    {
      what: "Deadline to register based on experience",
      says: {
        H327: "July 1, 2025",
        S248: "July 1, 2026",
        S1511: "July 1, 2025"
      }
    }
  ],
  [
    {
      what: "Earliest a landlord can require signing",
      says: {
        H336: "Three months before the current lease ends",
        H5095: "Four months before the current lease ends"
      }
    }
  ],
  [
    {
      what: "Racing and betting laws extended until",
      says: { H341: "December 15, 2027", S238: "December 15, 2026" }
    }
  ],
  [
    {
      what: "Agency over the new board",
      says: {
        H348: "Department of Public Health",
        S220: "Division of Occupational Licensure"
      }
    },
    {
      what: "Professional seats on the counselors' board",
      says: {
        H348: "At least one for each of four professions, then by number of license holders",
        S220: "Two for each of four professions"
      }
    },
    {
      what: "Union seat on the counselors' board",
      says: { H348: "Not mentioned", S220: "One member must belong to a union" }
    },
    {
      what: "Figure in the counselors' board law",
      says: { H348: "Not mentioned", S220: "Changed from 13 to 11" }
    }
  ],
  [
    {
      what: "Using the information for other purposes",
      says: {
        H378: "Not allowed",
        S258: "Not allowed",
        S2821: "Allowed if the person is told why in writing and approves"
      }
    }
  ],
  [
    {
      what: "Cities' and towns' own bans",
      says: {
        H426: "Not mentioned",
        S263: "Not mentioned",
        S2744: "Not allowed unless identical to this one"
      }
    }
  ],
  [
    {
      what: "Who must send in discrimination cases",
      says: {
        H431: "Agencies with power to refer cases; Attorney General's office not named",
        S245: "Agencies with power to refer cases; Attorney General's office not named",
        S2671:
          "Agencies with power to refer cases, including the Attorney General's office"
      }
    }
  ],
  [
    {
      what: "Misleading claims that are banned",
      says: {
        H457: "That a product can be recycled",
        H4810:
          "That a product can be recycled, is biodegradable or can be composted"
      }
    },
    {
      what: "Proof a company must keep",
      says: {
        H457: "That the product can be recycled in Massachusetts",
        H4810:
          "That it can be recycled, biodegrades or can be composted in Massachusetts"
      }
    },
    {
      what: "Products that follow the federal guide",
      says: {
        H457: "No exemption",
        H4810: "May show the recycling symbol without being called misleading"
      }
    }
  ],
  [
    {
      what: "Restaurant at 2054 Bridge St.",
      says: { H466: "A new restaurant, not named", H4282: "Ernestina’s LLC" }
    }
  ],
  [
    {
      what: "Citizenship of applicants",
      says: {
        H473: "Must be U.S. citizens or have legally declared they intend to be",
        H4283: "Not mentioned"
      }
    },
    {
      what: "Character of applicants",
      says: { H473: "Must show good moral character", H4283: "Not mentioned" }
    }
  ],
  [
    {
      what: "Kind of admission lottery",
      says: {
        H519: "Weighted toward protected groups, such as students of color and students with disabilities",
        H626: "Blind"
      }
    }
  ],
  [
    {
      what: "Creating a “Portrait of a Graduate”",
      says: {
        H527: "Required: the education department “shall” do it",
        S431: "Allowed: the education department “may” do it"
      }
    }
  ],
  [
    {
      what: "Start date",
      says: { H556: "September 1, 2025", S447: "September 1, 2026" }
    }
  ],
  [
    {
      what: "Expulsion for breaking dress rules",
      says: {
        H576: "Not mentioned; only suspension is banned",
        S368: "Not mentioned; only suspension is banned",
        S2955: "Banned, as is suspension"
      }
    }
  ],
  [
    {
      what: "When it starts",
      says: { H584: "Not mentioned", S350: "As soon as it passes" }
    }
  ],
  [
    {
      what: "Regional vocational district comes first",
      says: {
        H631: "Not mentioned",
        H5174:
          "Town may run a program only if the district can't or won't meet demand"
      }
    },
    {
      what: "Need for a town's vocational program",
      says: {
        H631: "Must meet the region's labor market needs, as regional workforce boards decide",
        H5174:
          "Must show student and labor market demand, based on the Regional Labor Market Blueprint"
      }
    }
  ],
  [
    {
      what: "Data schoolmates or staff could recognize",
      says: {
        H633: "Not mentioned",
        H4405:
          "Protected if it could let someone at the school identify the student",
        S364: "Not mentioned"
      }
    },
    {
      what: "Activities for students' growth",
      says: {
        H633: "Not mentioned",
        H4405: "Count as a school purpose that student data may be used for",
        S364: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Lessons about seizures for students",
      says: {
        H635: "Every public school must teach all students, in a way that fits their age",
        H4641: "Not mentioned",
        S422: "Every public school must teach all students, in a way that fits their age"
      }
    }
  ],
  [
    {
      what: "Teachers’ group with a commission seat",
      says: {
        H646: "Massachusetts Teachers Association",
        H5285: "Massachusetts American Federation of Teachers"
      }
    }
  ],
  [
    {
      what: "Where the grant money comes from",
      says: {
        H651: "Revenue from the Fair Share Amendment voters passed in November 2022",
        S358: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Guidelines due",
      says: { H689: "June 30, 2024", S315: "June 30, 2025" }
    }
  ],
  [
    {
      what: "Direct threats",
      says: {
        H705: "Not mentioned",
        H748: "Named as an example of an incident the rule covers",
        S359: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Home Care Alliance of Massachusetts",
      says: { H775: "Not mentioned", H4558: "Has a seat on the commission" }
    }
  ],
  [
    {
      what: "People with income over the limit",
      says: {
        H781: "Must pay the provider part of the income above it",
        H4804: "Not mentioned",
        S477: "Must pay the provider part of the income above it",
        S2825: "Not mentioned"
      }
    },
    {
      what: "Who counts as an enrollee",
      says: {
        H781: "People with Medicare and MassHealth, MassHealth alone, or private pay, by MassHealth's criteria",
        H4804: "Anyone who meets the federal criteria",
        S477: "People with Medicare and MassHealth, MassHealth alone, or private pay, by MassHealth's criteria",
        S2825: "Anyone who meets the federal criteria"
      }
    },
    {
      what: "Federal approval of MassHealth's contracts",
      says: {
        H781: "Not mentioned",
        H4804: "Needed for contracts with the program's organizations",
        S477: "Not mentioned",
        S2825: "Needed for contracts with the program's organizations"
      }
    }
  ],
  [
    {
      what: "Companies matching workers with clients",
      says: {
        H789: "Not mentioned",
        H4306: "Count as home care agencies",
        S470: "Not mentioned",
        S2555: "Count as home care agencies"
      }
    },
    {
      what: "Advisory council and license fees",
      says: {
        H789: "Not mentioned",
        H4306: "Council may look at what fees are needed to run the licensing",
        S470: "Not mentioned",
        S2555: "Council may look at what fees are needed to run the licensing"
      }
    },
    {
      what: "Suspending or revoking licenses",
      says: {
        H789: "Allowed for cause, and listed among the regulator's duties",
        H4306: "Allowed for cause, and listed among the regulator's duties",
        S470: "Allowed for cause, and listed among the regulator's duties",
        S2555: "Allowed for cause, but not listed among the regulator's duties"
      }
    }
  ],
  [
    {
      what: "Working group members advocating for homeowners",
      says: {
        H890: "3 named by the attorney general, 1 from Residents Against Crumbling Foundations",
        S580: "2 named by the attorney general, 2 from Residents Against Crumbling Foundations"
      }
    }
  ],
  [
    {
      what: "If a part is ruled invalid",
      says: { H912: "The other parts stay in force", S629: "Not mentioned" }
    }
  ],
  [
    {
      what: "Containers customers can have reusable",
      says: {
        H913: "Drink containers",
        H914: "Any containers, such as plates, bowls and dishes"
      }
    },
    {
      what: "$0.01 fee on disposable containers",
      says: { H913: "Drink containers only", H914: "All disposable containers" }
    },
    {
      what: "Paper liners at new restaurants",
      says: {
        H913: "Liners for trays and plates must be compostable",
        H914: "Any paper liners for trays and plates"
      }
    }
  ],
  [
    {
      what: "When bottle cap rules start",
      says: { H916: "January 1, 2024", S630: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Projects that get the easier permits",
      says: {
        H939: "Any climate project that local officials name as good for the public",
        S560: "Those projects, if they are also nature-based and sustainably developed"
      }
    }
  ],
  [
    {
      what: "When the law takes effect",
      says: {
        H965: "January 1, 2027",
        H5217: "January 1, 2028",
        S644: "January 1, 2027"
      }
    }
  ],
  [
    {
      what: "Commission's report due",
      says: { H981: "March 1, 2026", S628: "September 1, 2026" }
    }
  ],
  [
    {
      what: "Depends on money being set aside",
      says: {
        H988: "Not mentioned",
        H5218: "Yes, the Legislature must set aside money for the programs",
        S605: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Training hours at later renewals",
      says: {
        H998: "At most 30 for people certified under subsection 12(B)",
        S593: "At most 36 for people certified under subsection 12(B)"
      }
    }
  ],
  [
    {
      what: "When it takes effect",
      says: { H1015: "January 1, 2025", S653: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Deadline for the water system study",
      says: {
        H1042: "December 31, “20256”, a typing mistake in the bill",
        S546: "December 31, 2026"
      }
    }
  ],
  [
    {
      what: "Takes effect",
      says: { H1067: "January 1, 2024", S655: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Counseling for homeowners",
      says: {
        H1106: "Not mentioned",
        S705: "Not mentioned",
        S3179: "Must finish a state-approved counseling program before the deal"
      }
    },
    {
      what: "Whether the deal is a loan",
      says: {
        H1106: "Says it isn't a mortgage loan or other form of loan",
        S705: "Says it isn't a mortgage loan or other form of loan",
        S3179: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Enforcement by the state commissioner",
      says: {
        H1126: "May enforce the rules and issue penalties",
        S762: "Must enforce the rules and issue penalties"
      }
    },
    {
      what: "Largest penalty for each violation",
      says: {
        H1126: "$2,500 for a health care provider or insurer",
        S762: "$5,000 for a health care provider or insurer"
      }
    }
  ],
  [
    {
      what: "Task force report on telehealth due",
      says: {
        H1130: "October 1, 2025",
        H5017: "October 1, 2026",
        S763: "October 1, 2025"
      }
    }
  ],
  [
    {
      what: "Health plans issued or renewed from",
      says: { H1133: "January 1, 2025", H4492: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Health plans' chronic pain strategy due",
      says: {
        H1134: "By the fiscal year 2026 contract year",
        H4934: "January 1, 2027",
        S863: "By the fiscal year 2026 contract year"
      }
    },
    {
      what: "Examples of indirect costs to study",
      says: {
        H1134:
          "Missed work, public and private disability, and lower productivity",
        H4934:
          "Missed work, public and private disability, and lower productivity",
        S863: "Missed work and lower productivity"
      }
    }
  ],
  [
    {
      what: "Rules to enforce the bill",
      says: {
        H1142: "Not mentioned",
        H4618: "The commissioner of insurance must write them",
        S783: "Not mentioned",
        S2938: "The commissioner of insurance must write them"
      }
    }
  ],
  [
    {
      what: "Who can sue to force enrollment",
      says: {
        H1143: "The worker or a state official",
        S722: "The worker or a state official",
        S2987: "Only a state official"
      }
    },
    {
      what: "Businesses using professional employer organizations",
      says: {
        H1143: "Not mentioned",
        S722: "Not mentioned",
        S2987:
          "Business must enroll workers, unless that organization offers them a retirement plan"
      }
    },
    {
      what: "Federal check before starting",
      says: {
        H1143:
          "Must ask for a federal ruling; can't start if accounts lose tax benefits",
        S722: "Must ask for a federal ruling; can't start if accounts lose tax benefits",
        S2987: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Price limit when selling home back",
      says: {
        H1145: "20% above what the seller paid, or market value if lower",
        S731: "25% above what the seller paid, or market value if lower"
      }
    }
  ],
  [
    {
      what: "Care given outside a hospital",
      says: {
        H1151:
          "Insurers can't deny coverage just because care isn't in a hospital",
        H4335:
          "Insurers can't deny coverage just because care isn't in a hospital",
        S742: "Not mentioned"
      }
    },
    {
      what: "Brain injury programs named as qualified",
      says: {
        H1151:
          "State-regulated programs, and programs accredited in brain injury care",
        H4335:
          "State-regulated programs, and programs accredited in brain injury care",
        S742: "Not mentioned"
      }
    }
  ],
  [
    {
      what: 'What counts as "spread pricing"',
      says: {
        H1167:
          "Amounts kept, charged or claimed beyond the drug's costs and fees, including rebates",
        H1334:
          "Amounts charged or claimed beyond the drug's costs and fees; rebates aren't mentioned"
      }
    }
  ],
  [
    {
      what: "Scalp cooling devices",
      says: {
        H1223: "Not mentioned",
        H4552: "Not mentioned",
        S832: "Must be covered by accident and sickness policies and hospital service plans"
      }
    }
  ],
  [
    {
      what: "Employers' health and welfare funds",
      says: {
        H1227: "Not mentioned",
        H4339:
          "Must cover biomarker testing if they pay hospital and surgical expenses",
        S809: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Takes effect",
      says: { H1230: "Not mentioned", S690: "As soon as it passes" }
    }
  ],
  [
    {
      what: "Where the health insurance bureau sits",
      says: {
        H1238: "In the division of insurance",
        H4949: "In the new division of health insurance"
      }
    }
  ],
  [
    {
      what: "Law broken by misusing payment data",
      says: {
        H1259:
          "Left blank, for a state consumer protection law to be filled in",
        S205: "Chapter 93A of the state's laws"
      }
    }
  ],
  [
    {
      what: "Debt payment before time limit ends",
      says: {
        H1275:
          "Doesn't restart or extend the time limit for suing over the debt",
        H4316: "Not mentioned",
        S735: "Doesn't restart or extend the time limit for suing over the debt",
        S2537:
          "Doesn't restart or extend the time limit for suing over the debt"
      }
    },
    {
      what: "New rules start",
      says: {
        H1275: "January 1, 2026",
        H4316: "January 1, 2026",
        S735: "January 1, 2025",
        S2537: "January 1, 2026"
      }
    }
  ],
  [
    {
      what: "Which insurance must cover treatment",
      says: {
        H1277:
          'In one section, any policy that state law counts as "creditable coverage"',
        H4898:
          "In that section, hospital and surgical policies, and employers' health and welfare funds",
        S771: 'In one section, any policy that state law counts as "creditable coverage"'
      }
    }
  ],
  [
    {
      what: "Who picks the two lawmakers",
      says: {
        H1279: "The House speaker picks one, the Senate president the other",
        S768: "Left open: “without a designating party”"
      }
    }
  ],
  [
    {
      what: "When the law takes effect",
      says: {
        H1282: "January 1, 2026",
        H4914: "January 1, 2026",
        S684: "January 1, 2027"
      }
    },
    {
      what: "End of the switch-over period",
      says: {
        H1282: "One year after the law takes effect (January 1, 2027)",
        H4914: "One year after the law takes effect (January 1, 2027)",
        S684: "One year after January 1, 2027 (January 1, 2028)"
      }
    }
  ],
  [
    {
      what: "Which insurance policies are covered",
      says: {
        H1315:
          "Those issued, delivered or renewed on or after September 1, 2026",
        H4957: "No start date mentioned",
        S824: "Those issued, delivered or renewed on or after September 1, 2026"
      }
    }
  ],
  [
    {
      what: "Insurance that must cover the pumps",
      says: {
        H1317: "Any policy that counts as health coverage under state law",
        H4345:
          "Group and individual health policies, and employers' health and welfare funds",
        S682: "Any policy that counts as health coverage under state law"
      }
    }
  ],
  [
    {
      what: "Deadline for the final report",
      says: {
        H1319: "October 1, 2028",
        H4900: "October 1, 2028",
        S772: "October 1, 2026, in one place; October 1, 2028, in another"
      }
    }
  ],
  [
    {
      what: "Employers' health and welfare funds",
      says: {
        H1346: "Not mentioned",
        H4554:
          "Must cover fertility preservation too, if they pay hospital and surgical costs"
      }
    },
    {
      what: "Deadlines for MassHealth's sickle cell work",
      says: {
        H1346: "The 2024 and 2025 contract years, and January 1, 2025",
        H4554: "January 1, 2027"
      }
    }
  ],
  [
    {
      what: "Deadlines for Medicaid's sickle cell work",
      says: {
        H1347:
          "Fiscal year 2024 or 2025 contract year, or January 1, 2025, depending on the step",
        H4555: "January 1, 2027, for each step",
        S788: "Fiscal year 2024 or 2025 contract year, or January 1, 2025, depending on the step"
      }
    }
  ],
  [
    {
      what: "Takes effect",
      says: { H1353: "As soon as it passes", S890: "Not mentioned" }
    }
  ],
  [
    {
      what: "Doctors' orders for life-sustaining treatment",
      says: {
        H1360:
          "Named among the papers a hospital can't demand before treatment",
        S869: "Not named, but any instruction on life-sustaining care is covered"
      }
    }
  ],
  [
    {
      what: "Report due",
      says: { H1367: "April 1, 2025", H4880: "April 1, 2027" }
    }
  ],
  [
    {
      what: "How the rate is set",
      says: {
        H1368: 'Not mentioned; the test is only "separately payable"',
        H5385:
          "A separate rate, outside bundled hospital payments, based on the test's cost",
        S847: 'Not mentioned; the test is only "separately payable"'
      }
    },
    {
      what: "Notice to hospitals",
      says: {
        H1368: "Not mentioned",
        H5385: "Within 12 months after the rules are issued",
        S847: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Where the pilot adds beds",
      says: { H1412: "Skilled nursing facilities", S903: "Nursing facilities" }
    }
  ],
  [
    {
      what: "How long the exam is dropped",
      says: {
        H1423: "For good",
        H4650: "From January 1, 2027 until December 31, 2030",
        S218: "For good"
      }
    },
    {
      what: "Who the study must hear from",
      says: {
        H1423:
          "Groups for social workers, schools, testing, patients and advocates",
        H4650: "The same groups, and providers",
        S218: "Groups for social workers, schools, testing, patients and advocates"
      }
    }
  ],
  [
    {
      what: "Teaching load for state health insurance",
      says: {
        H1429: "At least two courses of three or more credits each semester",
        S940: "At least two courses each semester, with no number of credits given"
      }
    }
  ],
  [
    {
      what: "Who gets the annual reports",
      says: {
        H1434:
          "Education secretary, higher education commissioner and the higher education committee's chairs",
        S934: "Not mentioned"
      }
    },
    {
      what: "Who appoints the employment expert",
      says: {
        H1434: "The commissioner of higher education",
        S934: "Not mentioned"
      }
    },
    {
      what: "When the law ends",
      says: {
        H1434: "June 30, 2028",
        S934: "June 30, 2028, unless a law extends it"
      }
    }
  ],
  [
    {
      what: "Total to be spent",
      says: {
        H1447: "At least $30,000,000",
        S936: "At least $20,000,000",
        S948: "At least $30,000,000"
      }
    },
    {
      what: "For state universities",
      says: { H1447: "$10,000,000", S936: "$5,000,000", S948: "$10,000,000" }
    },
    {
      what: "For community colleges",
      says: { H1447: "$10,000,000", S936: "$5,000,000", S948: "$10,000,000" }
    }
  ],
  [
    {
      what: "New students the start date covers",
      says: {
        H1452:
          "Those entering any college in the 2026-2027 school year or later",
        S928: "Those entering a public college in the 2026-2027 school year"
      }
    }
  ],
  [
    {
      what: "Cooperative education programs",
      says: {
        H1455:
          "Included in college credit policies and in high schools' college and career programs",
        S923: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "What starts a review",
      says: {
        H1459:
          "A two-thirds vote of the financial aid commission, if it chooses",
        S411: "Automatic when over 25% of rejected applications are appealed in a year"
      }
    },
    {
      what: "Independent investigation",
      says: {
        H1459: "Not mentioned",
        S411: "Required in any year with that many appeals"
      }
    }
  ],
  [
    {
      what: "Who must act before graduation",
      says: {
        H1467: "Each student must submit a federal financial aid form",
        H4409:
          "Public school districts must ensure all students submit a federal financial aid form",
        S921: "Each student must submit a federal financial aid form"
      }
    },
    {
      what: "Depends on state money",
      says: {
        H1467: "Not mentioned",
        H4409:
          "The districts' duty is subject to the Legislature providing money",
        S921: "Not mentioned"
      }
    },
    {
      what: "Financial aid form rules start",
      says: {
        H1467: "October 1, 2026",
        H4409: "October 1, 2027",
        S921: "October 1, 2026"
      }
    },
    {
      what: "Fund to support the work starts",
      says: {
        H1467: "October 1, 2025",
        H4409: "October 1, 2026",
        S921: "October 1, 2025"
      }
    }
  ],
  [
    {
      what: "Local zoning rules",
      says: {
        H1493: "Not a condition for getting a title",
        H4707:
          "Houses must meet reasonable ones, such as septic systems, setbacks, height and size"
      }
    },
    {
      what: "Choice for cities and towns",
      says: {
        H1493: "Not mentioned",
        H4707: "The process for titles lets them opt in"
      }
    }
  ],
  [
    {
      what: "Time lived in Massachusetts",
      says: { H1505: "At least six months", H1536: "At least three months" }
    },
    {
      what: "Veterans and their immediate family",
      says: {
        H1505: "Not mentioned",
        H1536: "Don't have to meet the time requirement"
      }
    }
  ],
  [
    {
      what: "Disruption that counts as bullying",
      says: {
        H1525:
          "Seriously disrupts the orderly operation of the housing community",
        S1007:
          "Seriously disrupts the peaceful enjoyment of the housing community"
      }
    },
    {
      what: "Office that leads the work",
      says: {
        H1525: "The attorney general's public safety division",
        S1007: "The attorney general's civil rights division"
      }
    }
  ],
  [
    {
      what: "“Community housing” under chapter 44B",
      says: {
        H1554: "Priority for people leaving, or formerly in, prison or jail",
        S996: "Priority for people leaving, or formerly in, prison or jail",
        S2764: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Publishing fair market rents",
      says: {
        H1564: "Not mentioned",
        H5222: "Allowed when worked out from public data",
        S1016: "Not mentioned"
      }
    },
    {
      what: "Price data that counts as coordinating",
      says: {
        H1564: "Collecting “prices”",
        H5222: "Collecting “actual rent prices”",
        S1016: "Collecting “prices”"
      }
    }
  ],
  [
    {
      what: "911 recordings that are private",
      says: {
        H1643: "Sound recordings",
        H4634: "Sound or video recordings",
        S1156: "Sound recordings"
      }
    }
  ],
  [
    {
      what: "Takes effect",
      says: { H1646: "January 1, 2026", H5056: "January 1, 2027" }
    },
    {
      what: "Where to file the request",
      says: {
        H1646: "With a clerk of court in the county",
        H5056: "With a clerk of the superior or district court in the county"
      }
    }
  ],
  [
    {
      what: "Abuse charges that allow pretrial detention",
      says: {
        H1667: "Abuse while a protection order was in effect",
        H4860: "Abuse, or an offense while a protection order was in effect"
      }
    },
    {
      what: "Breaking a harassment order",
      says: {
        H1667: "Can mean pretrial detention if the order involves abuse",
        H4860: "Can mean pretrial detention; the order need not involve abuse"
      }
    },
    {
      what: "Breaking an emergency gun-removal order",
      says: {
        H1667: "Not on the list for pretrial detention",
        H4860: "Can mean pretrial detention"
      }
    },
    {
      what: "Other charges allowing pretrial detention",
      says: {
        H1667:
          "Leaves out section 52 of chapter 265 and section 11B of chapter 269",
        H4860: "Adds section 52 of chapter 265 and section 11B of chapter 269"
      }
    }
  ],
  [
    {
      what: "Number of judicial case managers",
      says: {
        H1673: "Not mentioned",
        H4328: "Changes a number in the law on them from 1 to 2",
        S1044: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "When it takes effect",
      says: { H1679: "Not mentioned", S1236: "As soon as it passes" }
    }
  ],
  [
    {
      what: "Agent's right after the person dies",
      says: {
        H1692: "Not mentioned",
        H4329: "Can last up to six months, if the person gave permission"
      }
    }
  ],
  [
    {
      what: "Figure in the trial court law",
      says: {
        H1806: "Not mentioned",
        H1912: "Changed from 7 to 8; the bill doesn't say what it counts"
      }
    }
  ],
  [
    {
      what: "Penalty for workers who don't answer",
      says: {
        H1810:
          "Mentions a $50 penalty, but the words that order it are missing",
        S1229: "$50 for each violation in each pay period"
      }
    }
  ],
  [
    {
      what: "One more old law repealed",
      says: {
        H1849: "Not mentioned",
        S1034: "Repeals section 36 of chapter 272",
        S2564: "Repeals section 36 of chapter 272"
      }
    },
    {
      what: "Sentence cut from chapter 265",
      says: {
        H1849: "Not mentioned",
        S1034: "Not mentioned",
        S2564: "Cuts the third sentence of section 1"
      }
    },
    {
      what: "Who gets the commission's reports",
      says: {
        H1849:
          "The Legislature's clerks, budget committees and judiciary committee",
        S1034:
          "The Legislature's clerks, budget committees and judiciary committee",
        S2564: "The same, and the chief justice of the trial court"
      }
    }
  ],
  [
    {
      what: "If someone challenges the chosen person",
      says: {
        H1874:
          "The choice counts as valid unless the challenger proves it isn't",
        S1047: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Reentry help for ages 18–25",
      says: {
        H1897:
          "Separate contract for services after release from prison or jail",
        S1643: "Not mentioned"
      }
    },
    {
      what: "First yearly report due",
      says: { H1897: "January 15, 2026", S1643: "January 15, 2021" }
    }
  ],
  [
    {
      what: "Flaws in signing for a trust",
      says: {
        H1898: "Not listed separately",
        H1939: "Listed among the flaws in land papers excused after ten years",
        H5030: "Not listed separately"
      }
    },
    {
      what: "Takes effect",
      says: {
        H1898: "January 1, 2026",
        H1939: "No date given",
        H5030: "January 1, 2027"
      }
    }
  ],
  [
    {
      what: "Finding a trust's founding document",
      says: {
        H1901:
          "Mortgage transfer names its registry entry, and its place elsewhere in the public record",
        S1177: "Mortgage transfer names its registry entry"
      }
    }
  ],
  [
    {
      what: "Virtual private network (VPN) providers",
      says: {
        H1915: "Not mentioned",
        S1108:
          "Named among companies not liable for content that others provide"
      }
    }
  ],
  [
    {
      what: "Crime of injuring someone",
      says: {
        H1936: "Covers only injuries that don't result in a death",
        H4998: "Covers injuries, with no mention of death"
      }
    }
  ],
  [
    {
      what: "Ties that keep a case here",
      says: {
        H1942:
          "The child's, a parent's, or those of somebody acting as a parent",
        S1052:
          "The child's, a parent's, or those of somebody acting as a parent",
        S2550: "The child's; a parent's ties alone don't count"
      }
    },
    {
      what: "Who a prosecutor acts for",
      says: { H1942: "The state", S1052: "The state", S2550: "The court" }
    },
    {
      what: "When it starts",
      says: {
        H1942: "December 31, 2024",
        S1052: "December 31, 2025",
        S2550: "December 31, 2025"
      }
    }
  ],
  [
    {
      what: "Range when alimony isn't tax deductible",
      says: {
        H1943: "21% to 28% of the difference between the two incomes",
        S1100: "23% to 28% of the difference between the two incomes"
      }
    },
    {
      what: "Which tax deduction counts",
      says: { H1943: "Says only “tax deductible”", S1100: "Federal" }
    }
  ],
  [
    {
      what: "State police help with license checks",
      says: {
        H1946: "Not mentioned",
        H4640:
          "May use face recognition to help the Registry check who people are",
        S1053: "Not mentioned"
      }
    },
    {
      what: "Registry's use of face recognition",
      says: {
        H1946: "To verify who people are",
        H4640: "To investigate and verify who people are",
        S1053: "To verify who people are"
      }
    },
    {
      what: "What a face search looks at",
      says: { H1946: "An image", H4640: "An image or video", S1053: "An image" }
    },
    {
      what: "Records of FBI searches",
      says: {
        H1946:
          "Written record of searches and requests; yearly count of searches performed",
        H4640:
          "Written record of requests only; yearly count of searches requested",
        S1053:
          "Written record of searches and requests; yearly count of searches performed"
      }
    }
  ],
  [
    {
      what: "Sedatives and restraint chairs",
      says: {
        H1948:
          "Can't be used to ease distress when a mother and baby are parted",
        S1167: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Fines for untrained workers",
      says: {
        H2075:
          "$2,500 the first time, $5,000 the second, $10,000 each time after",
        H4448:
          "$1,500 the first time, $2,500 the second, $5,000 each time after"
      }
    },
    {
      what: "Projects exempt from the law",
      says: { H2075: "$10,000 or less", H4448: "$25,000 or less" }
    }
  ],
  [
    {
      what: "Violations subcontractors and trench diggers report",
      says: {
        H2096: "Any federal workplace safety violation",
        H4449:
          "Only serious, willful or repeat federal workplace safety violations",
        S1323: "Any federal workplace safety violation"
      }
    },
    {
      what: "How far back violations count",
      says: { H2096: "4 years", H4449: "2 years", S1323: "4 years" }
    },
    {
      what: "Size of contracts covered",
      says: {
        H2096: "Contracts and subcontracts over $50,000",
        H4449: "Contracts and subcontracts over $100,000",
        S1323: "Contracts and subcontracts over $50,000"
      }
    }
  ],
  [
    {
      what: "Apprentice programs must have recent graduates",
      says: {
        H2099: "From January 1, 2025",
        H2165: "From January 1, 2023",
        S1358:
          "From January 1, 2025, or January 1, 2027 for contracts under section 39M"
      }
    }
  ],
  [
    {
      what: "Credit reports required by a rule",
      says: {
        H2119: "Allowed if a law or industry rule requires the report itself",
        H4450:
          "Allowed if a law or industry rule requires background checks the report helps with"
      }
    }
  ],
  [
    {
      what: "Employers that must offer the benefit",
      says: {
        H2153: "Those with at least 50 workers",
        H4451: "Those with at least 500 workers",
        S1345: "Those with at least 50 workers"
      }
    },
    {
      what: "Waiving or reducing fines",
      says: {
        H2153: "Not mentioned",
        H4451: "Allowed for employers who try in good faith or show hardship",
        S1345: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Smallest employer covered",
      says: {
        H2154: "10 employees",
        H4658: "50 employees",
        S1346: "10 employees"
      }
    },
    {
      what: "Employers without their own parking",
      says: {
        H2154: "Not mentioned",
        H4658: "Exempt if they don’t own or lease parking spaces",
        S1346: "Not mentioned"
      }
    },
    {
      what: "Waiver for hardship",
      says: {
        H2154: "Not mentioned",
        H4658:
          "Employers may ask for a temporary one, for financial or administrative hardship",
        S1346: "Not mentioned"
      }
    },
    {
      what: "Daily or monthly payments",
      says: {
        H2154:
          "10 to 99 employees: either one. 100 or more: daily after the first year",
        H4658: "Daily after the first year, for every employer covered",
        S1346:
          "10 to 99 employees: either one. 100 or more: daily after the first year"
      }
    }
  ],
  [
    {
      what: "Workers who are permanently replaced",
      says: {
        H2168: "Get benefits without the 30-day wait",
        S1319: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "A sentence in today's law",
      says: {
        H2185: "Takes out the third sentence and puts the salary rule there",
        S1365: "Keeps it, and adds the salary rule after the second sentence"
      }
    },
    {
      what: "Salaries held to the national average",
      says: {
        H2185: "Faculty and staff in Massachusetts, by broad job category",
        S1365:
          "Faculty and staff at public colleges and universities, by job category"
      }
    }
  ],
  [
    {
      what: "Employers with 25 or fewer workers",
      says: {
        H2190:
          "Must have a harassment policy and train workers, like all employers",
        H5023: "Exempt from the harassment policy and training rules",
        S1295:
          "Must have a harassment policy and train workers, like all employers"
      }
    }
  ],
  [
    {
      what: "New job descriptions due",
      says: { H2218: "September 1, 2023", S1380: "September 1, 2025" }
    }
  ],
  [
    {
      what: "Report on how payments are set",
      says: {
        H2233: "Once, within 90 days of the law's start",
        S1404: "Within 90 days of the law's start, then every year"
      }
    }
  ],
  [
    {
      what: "Most of the bill starts",
      says: { H2316: "July 1, 2022", S1462: "July 1, 2026" }
    },
    {
      what: "Pedestrian safety group's report due",
      says: { H2316: "December 31, 2021", S1462: "December 31, 2025" }
    }
  ],
  [
    {
      what: "Deadline to adopt the program",
      says: { H2396: "December 1, 2025", S1535: "December 1, 2023" }
    },
    {
      what: "Deadline to get the equipment",
      says: { H2396: "December 30, 2028", S1535: "December 30, 2024" }
    }
  ],
  [
    {
      what: "Diseases associated with Long COVID",
      says: {
        H2399: "Not mentioned",
        H4608:
          "Program must study them, including chronic fatigue syndrome, heart disease, fibromyalgia and diabetes",
        S1577: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Youngest age to buy kratom",
      says: { H2454: "18", H4394: "21", H5127: "21" }
    }
  ],
  [
    {
      what: "Words before a safety date",
      says: { H2460: '"Use by"', S1555: '"Expires on"' }
    }
  ],
  [
    {
      what: "If a court strikes part down",
      says: { H2468: "The rest stays in force", S1571: "Not mentioned" }
    }
  ],
  [
    {
      what: "Contracts with insurers",
      says: {
        H2486: "Not mentioned",
        S1534:
          "Outside management companies may not set the terms between practices and insurers or other payers",
        S1628: "Not mentioned"
      }
    }
  ],
  [
    {
      what: 'Ambulance "point of entry" rules',
      says: {
        H2491: "Not mentioned",
        S1513: "Report must study them in cities, suburbs and rural areas"
      }
    },
    {
      what: "Fire chiefs on the task force",
      says: {
        H2491: "Not mentioned",
        S1513:
          "One representative of the Fire Chiefs Association of Massachusetts"
      }
    }
  ],
  [
    {
      what: "Start date",
      says: { H2504: "Not mentioned", S1481: "January 1, 2024" }
    }
  ],
  [
    {
      what: "Community hospitals",
      says: {
        H2507: "Not mentioned",
        S1610: "Named among the acute care hospitals to study"
      }
    }
  ],
  [
    {
      what: "Measuring results of cardiac arrest care",
      says: {
        H2510: "Lists goals, but names nobody to carry them out",
        S1589:
          "Public health department helps communities, using a national cardiac arrest registry"
      }
    }
  ],
  [
    {
      what: "Rights under the Massachusetts Constitution",
      says: {
        H2547: "Not mentioned",
        S1521:
          "Protected, along with rights under the United States Constitution"
      }
    }
  ],
  [
    {
      what: "Town public works vehicles",
      says: {
        H2599:
          "May use green lights for emergencies and official public works activities",
        S1768: "Not among the vehicles that may use green lights"
      }
    },
    {
      what: "MassDOT vehicles",
      says: {
        H2599: "Not covered by the ban on green lights",
        S1768: "Not mentioned"
      }
    },
    {
      what: "Fines for breaking the rules",
      says: { H2599: "$500 to $1,000", S1768: "$100 to $300" }
    },
    {
      what: "Who must carry the permit",
      says: {
        H2599:
          "Anyone driving a private or commercial vehicle with the green lights",
        S1768: "Anyone driving a vehicle with the green lights"
      }
    }
  ],
  [
    {
      what: "Training year for veteran officers",
      says: { H2671: "2025", S1755: "2026" }
    }
  ],
  [
    {
      what: "Training must be set up by",
      says: { H2686: "January 1, 2024", S1741: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Training on responding to trafficking",
      says: {
        H2726: "Not mentioned",
        S1729: "Must cover how to respond to a known or suspected case"
      }
    }
  ],
  [
    {
      what: "Extra for veterans retired by injury",
      says: {
        H2834: "$50 for each year of service",
        H2956: "$50 for each year of service",
        S1918: "$45 for each year of service in one place, $50 in another"
      }
    }
  ],
  [
    {
      what: "Date the report is due",
      says: { H2934: "January 1, 2027", S1892: "January 1, 2026" }
    }
  ],
  [
    {
      what: "Interest on the payment",
      says: {
        H2946: "Not mentioned",
        H4901: "The member also pays buyback interest"
      }
    }
  ],
  [
    {
      what: "Share of state room occupancy tax",
      says: {
        H3031: "2.5% of the year before’s tax",
        S2003: "1.5% of the year before’s tax"
      }
    }
  ],
  [
    {
      what: "Most you can deduct each year",
      says: {
        H3041: "$10,000, or $20,000 on a joint tax return",
        H3192: "$5,000, or $10,000 on a joint tax return",
        S2002: "$5,000, or $10,000 on a joint tax return",
        S2089: "$5,000, or $10,000 on a joint tax return"
      }
    },
    {
      what: "Most you can deduct in total",
      says: {
        H3041: "$100,000 over 15 years",
        H3192: "$50,000 over 15 years",
        S2002: "$50,000 over 15 years",
        S2089: "$50,000 over 15 years"
      }
    },
    {
      what: "Accounts can be opened from",
      says: {
        H3041: "January 1, 2026",
        H3192: "January 1, 2024",
        S2002: "January 1, 2026",
        S2089: "January 1, 2024"
      }
    },
    {
      what: "First tax year for an account",
      says: { H3041: "2026", H3192: "2024", S2002: "2025", S2089: "2024" }
    }
  ],
  [
    {
      what: "When the new minimum taxes start",
      says: {
        H3057: "Not mentioned",
        S2015: "Tax years beginning on or after January 1, 2026"
      }
    }
  ],
  [
    {
      what: "Making settlements public",
      says: {
        H3062: "Not mentioned",
        S2027: "Not mentioned",
        S3010:
          "Yearly list of names and amounts; agreements open to the public on request"
      }
    },
    {
      what: "Judging a taxpayer's offer",
      says: {
        H3062: "Can't be rejected only because of its amount",
        S2027: "Can't be rejected only because of its amount",
        S3010: "All the circumstances must be considered"
      }
    },
    {
      what: "Attorney General reviews the settlement",
      says: {
        H3062: "When it is at least $50,000 less than the tax owed",
        S2027: "When it is at least $50,000 less than the tax owed",
        S3010: "When it is at least $20,000 less than the tax owed"
      }
    },
    {
      what: "Filing and paying on time afterward",
      says: {
        H3062: "May be required for up to 3 years",
        S2027: "May be required for up to 3 years",
        S3010: "May be required for up to 5 years"
      }
    },
    {
      what: "Reopening a settlement for fraud",
      says: {
        H3062: "For any fraud",
        S2027: "For any fraud",
        S3010: "Only for fraud by the taxpayer"
      }
    }
  ],
  [
    {
      what: "Largest renter's tax credit",
      says: { H3063: "$200", S1970: "$3,000" }
    },
    {
      what: "Income limit for the credit",
      says: { H3063: "$50,000", S1970: "$75,000" }
    },
    {
      what: "How the credit is figured",
      says: {
        H3063: "5% of half the rent paid above $12,000",
        S1970: "15% of half the rent paid above $12,000"
      }
    },
    {
      what: "Income tax figure, now $3,000",
      says: { H3063: "Raised to $6,000", S1970: "Raised to $9,000" }
    }
  ],
  [
    {
      what: "Disability rating needed",
      says: { H3069: "100%", S2046: "Partial or 100%" }
    },
    {
      what: "Where it applies",
      says: {
        H3069: "Only in cities and towns that accept it",
        S2046: "In every city and town"
      }
    }
  ],
  [
    {
      what: "Who sets the income limit",
      says: {
        H3078: "The city council",
        H3120: "The city council or select board"
      }
    }
  ],
  [
    {
      what: "Change to an existing tax law",
      says: {
        H3105: "Not mentioned",
        S2096: "Adds “or $80,000, whichever is greater” to a property tax law"
      }
    }
  ],
  [
    {
      what: "New rate the bill adds",
      says: { H3106: "1.5%", H3158: "1.25%", S1972: "1.5%" }
    }
  ],
  [
    {
      what: "Money left at year's end",
      says: { H3122: "Not mentioned", S2013: "Stays in the fund" }
    }
  ],
  [
    {
      what: "Donating home-cooked food without a license",
      says: {
        H3154: "Allowed if the nonprofit gives the food away free",
        H4373:
          "Allowed if the nonprofit charges nothing or enough to cover handling the food",
        S1043: "Allowed if the nonprofit gives the food away free"
      }
    },
    {
      what: "New food safety rules",
      says: {
        H3154: "Not mentioned",
        H4373:
          "Department of Public Health must write rules and give advice on donated food",
        S1043: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Tax years for the heating credit",
      says: { H3230: "2026 through 2030", S1998: "2024 through 2028" }
    },
    {
      what: "Deadline for gas quality standards",
      says: { H3230: "July 1, 2027", S1998: "July 1, 2025" }
    }
  ],
  [
    {
      what: "First tax year begins",
      says: { H3263: "January 1, 2026", S2017: "January 1, 2024" }
    }
  ],
  [
    {
      what: "Study of a new building",
      says: {
        H3291:
          "State studies whether to build a new facility for Bridgewater State Hospital’s patients",
        H3313:
          "State studies whether to build a new facility for Bridgewater State Hospital’s patients",
        S1386: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Share of workers with disabilities",
      says: { H3293: "Up to 2%", H4620: "Up to 10%", S2107: "Up to 10%" }
    },
    {
      what: "Call centers",
      says: {
        H3293: "Not mentioned",
        H4620: "Not mentioned",
        S2107: "Named in the list of services"
      }
    }
  ],
  [
    {
      what: "When the report is due",
      says: { H3368: "December 31, 2023", S2191: "December 31, 2026" }
    }
  ],
  [
    {
      what: "State bodies that may sue",
      says: {
        H3384:
          "The attorney general and the Massachusetts Commission Against Discrimination",
        S2125:
          "The attorney general and the Massachusetts Commission Against Discrimination",
        S2622: "Only the attorney general"
      }
    }
  ],
  [
    {
      what: "Parking at Boston Medical Center",
      says: {
        H3422: "Not mentioned",
        S2114: "Not mentioned",
        S2944:
          "Corrections department can't own, lease or use off-street parking there, starting after 5 years"
      }
    },
    {
      what: "Moving 30 beds from closed jails",
      says: {
        H3422: "A sheriff may move up to 30 for 5 years",
        S2114: "A sheriff may move up to 30 for 5 years",
        S2944:
          "Allowed in one section, but another ends that permission without the 5-year wait"
      }
    }
  ],
  [
    {
      what: "$50,000 figure in section 6",
      says: { H3436: "Replaced with $100,000", S2165: "Left in place" }
    }
  ],
  [
    {
      what: "Railroad land",
      says: {
        H3478: "Not mentioned",
        H5290:
          "The new rules don't apply to railroad rights of way or property on them"
      }
    }
  ],
  [{ what: "New number in place of 35", says: { H3481: "49", S2314: "48" } }],
  [
    {
      what: "Who writes the detailed rules",
      says: {
        H3499: "Says only “the department”",
        S2240: "The Department of Public Utilities"
      }
    }
  ],
  [
    {
      what: "Which municipal utilities count as new",
      says: {
        H3515: "Those formed after December 31, 2026",
        S2257: "Those formed after December 31, 2022 (2024 in one section)"
      }
    },
    {
      what: "State formula for property value due",
      says: { H3515: "December 31, 2026", S2257: "December 31, 2022" }
    }
  ],
  [
    {
      what: "Where the winning amount is given",
      says: {
        H3524: "In the written notice to each responsible bidder",
        S2307: "On the company's website"
      }
    },
    {
      what: "How long the work will last",
      says: {
        H3524: "The company must post it on its website",
        S2307: "Not mentioned"
      }
    },
    {
      what: "Which work on public ways counts",
      says: {
        H3524: "Work upon, along or across a public way",
        S2307: "Work upon, along, under or across a public way"
      }
    }
  ],
  [
    {
      what: "When updates to workforce plans begin",
      says: { H3531: "July 1, 2026", S2300: "July 1, 2024" }
    }
  ],
  [
    {
      what: "Earliest date for clean truck rules",
      says: { H3535: "July 1, 2027", H3572: "July 1, 2029" }
    }
  ],
  [
    {
      what: "Biomass plants the bill doesn't touch",
      says: {
        H3548: "Those qualified as of January 1, 2023",
        S2287: "Those qualified as of January 1, 2026"
      }
    }
  ],
  [
    {
      what: "Emissions rules for transportation and heating",
      says: {
        H3554: "In effect by July 1, 2025",
        S2261: "In effect by July 1, 2023"
      }
    },
    {
      what: "Emissions rules for industry",
      says: {
        H3554: "In effect by July 1, 2027",
        S2261: "In effect by July 1, 2025"
      }
    }
  ],
  [
    {
      what: "Opponents of nuclear power",
      says: {
        H3571: "Not mentioned",
        S2258:
          "At least one opposing organization must have a seat on the commission"
      }
    }
  ],
  [
    {
      what: "Commission's report due",
      says: { H3595: "December 31, 2026", S2330: "October 15, 2025" }
    }
  ],
  [
    {
      what: "Places promised 35% of the fund",
      says: {
        H3636: '"Environmental Justice areas", which the bill doesn\'t define',
        S1423:
          'Low-income communities, Boston, and "gateway municipalities" as state law defines them'
      }
    }
  ],
  [
    {
      what: "Tickets that count toward insurance surcharges",
      says: {
        H3695: "Every ticket, from the first offense",
        H4976: "Only tickets for a third or later offense"
      }
    }
  ],
  [
    {
      what: "People applying for an airport badge",
      says: {
        H3713:
          "Must state in writing they've read the noise policy and will follow it",
        H5278: "Must be given a copy of the noise policy"
      }
    }
  ],
  [
    {
      what: "When the report is due",
      says: { H3734: "June 30, 2024", S2439: "June 30, 2026" }
    }
  ],
  [
    {
      what: "Drones covered",
      says: {
        H3749: "Those under 55 pounds",
        H4546: "Those of any weight",
        S2438: "Those under 55 pounds"
      }
    },
    {
      what: "Commercial use and privacy",
      says: {
        H3749: "Not mentioned",
        H4546:
          "Legitimate commercial use doesn't count as breaking the privacy law",
        S2438: "Not mentioned"
      }
    },
    {
      what: "Watching that needs the person's consent",
      says: {
        H3749: "Watching a person, their private property or their home",
        H4546: "Watching a person on private property they own or rent",
        S2438: "Watching a person, their private property or their home"
      }
    }
  ],
  [
    {
      what: "Relatives who can get the plate",
      says: {
        H3816:
          "Parents, siblings, children and spouses of officers killed in the line of duty",
        S1719:
          "Parents, children and spouses of officers killed in the line of duty"
      }
    },
    {
      what: "Campus police officers' families",
      says: {
        H3816:
          "Included, for officers of public college and university campuses",
        S1719: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Projects that get preference",
      says: {
        H3945:
          "In an environmental justice municipality, or within 1 mile of one",
        H5268:
          "In an environmental justice municipality, or within 1 mile of an environmental justice population"
      }
    }
  ],
  [
    {
      what: "What the fund pays for",
      says: {
        H4112:
          "Fire safety and prevention programs, including firefighting water cisterns",
        S2739: "Only firefighting water cisterns"
      }
    },
    {
      what: "Cistern study due",
      says: { H4112: "January 1, 2027", S2739: "January 1, 2026" }
    }
  ],
  [
    {
      what: "$10,000,000 transfer due",
      says: {
        H4114: "June 30, 2026",
        S2174: "June 30, 2026",
        S2177: "June 30, 2024"
      }
    },
    {
      what: "Who appoints the survivors' representatives",
      says: {
        H4114: "The governor",
        S2174: "Not mentioned",
        S2177: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Special election to replace the mayor",
      says: {
        H4146: "Within 90 days of the vacancy",
        H4263: "Within 150 days of the vacancy",
        S2597: "Within 150 days of the vacancy"
      }
    },
    {
      what: "Ballot summary of a citizens' measure",
      says: {
        H4146: "Written by the petitioners and approved by the city solicitor",
        H4263: "Written and approved by the city solicitor",
        S2597: "Written and approved by the city solicitor"
      }
    },
    {
      what: "First signatures on a citizens' petition",
      says: {
        H4146: "Certified, with no deadline given",
        H4263: "Certified, with no deadline given",
        S2597: "Certified by the election board within 5 days"
      }
    },
    {
      what: "Candidates' signatures due for checking",
      says: {
        H4146:
          "14 days before the final deadline, which is 45 days before the preliminary election",
        H4263: "45 days before the preliminary election",
        S2597: "45 days before the preliminary election"
      }
    },
    {
      what: "Preliminary before a special election",
      says: {
        H4146: "28 days before the special election",
        H4263: "35 days before the special election",
        S2597: "At least 35 days before the special election"
      }
    },
    {
      what: "Special preliminary for a ward seat",
      says: {
        H4146: "Held only in the affected ward",
        H4263: "Held only in the affected ward",
        S2597: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Who counts as a city voter",
      says: {
        H4153: "Anyone who may vote in city elections under the charter",
        H4264: "Somerville residents who may vote under state and federal law",
        S2604: "Somerville residents who may vote under state and federal law"
      }
    },
    {
      what: "Replacing a mayor mid-term",
      says: {
        H4153:
          "Election within 90 days; winner starts once the vote is certified",
        H4264: "Election within 150 days; winner’s start not mentioned",
        S2604: "Election within 150 days; winner’s start not mentioned"
      }
    },
    {
      what: "Who elects school committee members",
      says: {
        H4153: "The city’s voters, one member from each ward",
        H4264: "The voters in each ward, one member from each ward",
        S2604: "The voters in each ward, one member from each ward"
      }
    },
    {
      what: "Preliminary election day",
      says: {
        H4153: "Third Tuesday in September",
        H4264: "Second Tuesday in September",
        S2604: "Second Tuesday in September"
      }
    },
    {
      what: "Petitions signed by 50 voters",
      says: {
        H4153: "Council acts within 3 months of filing",
        H4264:
          "Signatures checked within 5 days; council acts within 3 months of filing",
        S2604:
          "Signatures checked within 5 days; council acts within 3 months of first agenda"
      }
    },
    {
      what: "When candidates’ signature forms come out",
      says: {
        H4153: "Not before April 2",
        H4264: "Not before April 2",
        S2604: "Between April 2 and June 18"
      }
    }
  ],
  [
    {
      what: "Private insurance that must pay",
      says: {
        H4162:
          'Any policy that counts as "creditable coverage" under state law',
        H4961:
          "Blanket, general, accident and sickness policies, and employers' health and welfare funds"
      }
    }
  ],
  [
    {
      what: "Deadline for members running again",
      says: {
        H4185: "Tell the town clerk at least 30 days before the election",
        S3233:
          "Tell the town clerk at least 30 days before nomination papers are due"
      }
    }
  ],
  [
    {
      what: "Notice to customers for extra time",
      says: {
        H4298: "By October 1, 2025",
        H5382: "By October 1, 2026",
        S2579: "By October 1, 2025"
      }
    }
  ],
  [
    {
      what: "Animals pet shops may not sell",
      says: {
        H4319: "Dogs, cats, rabbits and guinea pigs",
        S618: "Dogs, cats, rabbits and guinea pigs",
        S650: "Dogs, cats and rabbits"
      }
    }
  ],
  [
    {
      what: "Income limit for housing help",
      says: {
        H4378: "Up to 150% of the county's median household income",
        H5447: "Up to 180% of the county's median household income"
      }
    }
  ],
  [
    {
      what: "Reports of Select Board investigations",
      says: {
        H4399:
          "Filed with the town clerk and printed in the annual town report",
        S3053: "Not mentioned"
      }
    },
    {
      what: "Turnout for a recall to count",
      says: {
        H4399: '"A majority of 12%" of voters must vote',
        S3053: "At least 12% of voters must vote"
      }
    },
    {
      what: "Pay of an acting town administrator",
      says: {
        H4399: "No limit given; the sentence on who sets it breaks off",
        S3053:
          "Set by at least 3 Select Board members, up to the administrator's approved pay"
      }
    },
    {
      what: "When town boards may meet privately",
      says: {
        H4399: "Only when the General Laws allow it",
        S3053:
          "Only when the General Laws or the regulations under them allow it"
      }
    }
  ],
  [
    {
      what: "Advanced Placement exams",
      says: {
        H4407: "Public colleges must have credit rules for all of them",
        S2591:
          'Public colleges must have credit rules for them, without saying "all"'
      }
    },
    {
      what: "Who shapes the working group",
      says: {
        H4407: "The secretary of education",
        S2591:
          "The commissioners of elementary and secondary education and of higher education"
      }
    },
    {
      what: "Job market news for early colleges",
      says: { H4407: "From time to time", S2591: "At least once every 3 years" }
    },
    {
      what: "Later start for a school law",
      says: {
        H4407: "Section 100 of chapter 71 starts September 1, 2028",
        S2591: "Not mentioned"
      }
    }
  ],
  [
    {
      what: "Opting out of required enrollment",
      says: {
        H4559:
          "Commission studies required enrollment with a choice to opt out",
        S2645: "Not mentioned; commission studies required enrollment"
      }
    }
  ],
  [
    {
      what: "Schooling needed for a license",
      says: {
        H4869: "Graduate of an accredited dental therapy program",
        S2854:
          "Graduate of an approved master's level program, or its equivalent"
      }
    },
    {
      what: "Hours under a dentist's direct supervision",
      says: {
        H4869: "A minimum number set by the dentistry board",
        S2854: "At least 1,000 hours"
      }
    },
    {
      what: "Who recruits and supports dental providers",
      says: {
        H4869: "The commissioner of public health, or somebody they name",
        S2854: "The dental director"
      }
    }
  ],
  [
    {
      what: "Year of one earlier license law",
      says: {
        H5051: "Chapter 14 of the laws of 2014",
        H5344: "Chapter 14 of the laws of 2004"
      }
    }
  ],
  [
    {
      what: "Court cases over presidential electors",
      says: {
        H5086: "Not mentioned",
        S3186:
          "State's highest court only; must rule by the day before electors meet"
      }
    },
    {
      what: "National popular vote agreement",
      says: {
        H5086: "Not mentioned",
        S3186: "Its rules come first in deciding which electors win"
      }
    }
  ],
  [
    {
      what: "Large data centers",
      says: {
        H5151: "Not mentioned",
        H5175:
          "New or bigger ones need at least 80% renewable power; other customers shielded from costs"
      }
    },
    {
      what: "Heating oil and propane sellers",
      says: {
        H5151: "Must report prices, stock and deliveries to the state",
        H5175: "Not mentioned"
      }
    },
    {
      what: "Offshore wind bids (2023 request)",
      says: {
        H5151: "Not mentioned",
        H5175:
          "Prices can change; developers can quit without penalty for reasons beyond their control"
      }
    },
    {
      what: "Town power companies working for others",
      says: {
        H5151: "Not mentioned",
        H5175:
          "May work for other public utilities and governments, even outside Massachusetts"
      }
    },
    {
      what: "Warning when gas use jumps",
      says: {
        H5151: "Not mentioned",
        H5175: "Gas companies must tell customers who pay even monthly bills"
      }
    },
    {
      what: "Extra studies",
      says: {
        H5151: "Not mentioned",
        H5175:
          "Rooftop solar, renewable power rules, and a public power company for Fitchburg and Lunenburg"
      }
    }
  ],
  [
    {
      what: "Guidelines for schools",
      says: {
        H5305: "Not mentioned",
        H5316:
          "Governor must publish them, on dealing with officers enforcing immigration law"
      }
    },
    {
      what: "Faster answer on crime victims' visas",
      says: {
        H5305: "If facing removal, or an immigration hearing within 45 days",
        H5316: "Also if a family member will become too old within 45 days"
      }
    },
    {
      what: "Police agencies limited in immigration work",
      says: {
        H5305: "Those defined in another state law, chapter 6E",
        H5316:
          "Listed in the bill, including sheriffs' departments and college and hospital police"
      }
    },
    {
      what: "Release dates kept from federal authorities",
      says: {
        H5305: "Anybody's, except the end of a completed sentence",
        H5316:
          "The same, and names people convicted under chapter 265, except some sections"
      }
    }
  ],
  [
    {
      what: "Pay from public jobs without penalty",
      says: {
        H5391: "Up to the full amount of his pension",
        S3185: "Up to half the amount of his pension"
      }
    }
  ],
  [
    {
      what: "Grants to regional tourism councils",
      says: {
        H5493: "Not mentioned",
        H5496:
          "Grants for fiscal years 2026 and 2027 must be paid by December 31, 2026"
      }
    },
    {
      what: "Commission on registries of deeds",
      says: {
        H5493: "7 members",
        H5496:
          "9 members, adding one each for county commissioners and county treasurers"
      }
    }
  ],
  [
    {
      what: "What the new licenses cover",
      says: {
        H5652: "Wine and malt beverages, such as beer",
        H5653: "All alcoholic beverages"
      }
    }
  ],
  [
    {
      what: "People who support the fishing trades",
      says: {
        H5668: "Covered, along with those who work in the trades",
        H5742: "Not mentioned; only those who work in the trades"
      }
    }
  ],
  [
    {
      what: "Used cars with a 30-day warranty",
      says: {
        S228: "At least 100,000 but less than 200,000 miles",
        S2945: "At least 100,000 but less than 175,000 miles"
      }
    }
  ],
  [
    {
      what: "Bets on out-of-state greyhound races",
      says: {
        S234: "Has payout rules for them, and the racing board regulates them",
        S2820: "Not mentioned in the payout rules or the board's powers"
      }
    }
  ],
  [
    {
      what: "Date the findings are due",
      says: { S406: "June 30, 2025", S2610: "June 30, 2026" }
    }
  ],
  [
    {
      what: "Who runs the funded programs",
      says: {
        S457: "Local school districts",
        S2862: "Local school districts and community partners"
      }
    }
  ],
  [
    {
      what: "Donors under 18",
      says: {
        S515: "Not mentioned",
        S2935: "May give no more than $25 in all in a year"
      }
    },
    {
      what: "Public employees on unpaid leave",
      says: {
        S515: "May ask for and take campaign money",
        S2935: "Not exempt from the ban on raising campaign money"
      }
    },
    {
      what: "Donors' street addresses",
      says: {
        S515: "Left off the public website",
        S2935: "No exception that keeps them off the public website"
      }
    },
    {
      what: "Other campaign finance penalties and fines",
      says: {
        S515: "Not mentioned",
        S2935: "Paid to the Local Election Voting Fund"
      }
    },
    {
      what: "Gaming license holders with lower limits",
      says: {
        S515: "Those with licenses under chapter 23K",
        S2935: "Those with licenses under chapter 23K and chapter 23N"
      }
    },
    {
      what: "Largest fine for breaking contribution rules",
      says: { S515: "$500", S2935: "$1,000" }
    }
  ],
  [
    {
      what: "Waiving a rule",
      says: {
        S1618: "Not mentioned",
        S2623:
          "Programs need the health department's written approval, which lasts up to one year"
      }
    },
    {
      what: "New immunization rules start",
      says: { S1618: "July 1, 2025", S2623: "July 1, 2026" }
    }
  ],
  [
    {
      what: "Deadline for the state's rules",
      says: {
        S1959: "No deadline",
        S2039: "Within 180 days after the law takes effect"
      }
    }
  ],
  [
    {
      what: "Freight vehicles freed from sales tax",
      says: {
        S2081: "Trucks, tractors and trailers",
        S2082: "Trucks, tractors, trailers and railcars"
      }
    }
  ],
  [
    { what: "Commission members", says: { S2155: "20", S2725: "21" } },
    {
      what: "Members chosen by transgender-led groups",
      says: { S2155: "5", S2725: "6" }
    },
    { what: "Fewest transgender members", says: { S2155: "10", S2725: "11" } }
  ],
  [
    {
      what: "Debt payment before time limit ends",
      says: {
        S2551: "Not mentioned",
        S2559: "Doesn't extend the time limit for suing over the debt"
      }
    }
  ],
  [
    {
      what: "Choosing the assistant town clerk",
      says: {
        S2573:
          "The town clerk chooses, and the town administrator must approve",
        S2716: "The town clerk chooses; no approval is mentioned"
      }
    }
  ],
  [
    {
      what: "Location data gathered in Massachusetts",
      says: {
        S2608: "Can't be sold if it's about a Massachusetts resident",
        S2619: "Can't be sold, even if it's about a visitor"
      }
    },
    {
      what: "Sensitive data held by exempt groups",
      says: {
        S2608:
          "Exempt groups, such as some banks, aren't barred from selling it",
        S2619:
          "Exempt groups, such as some banks, can't sell it if they'd otherwise be covered"
      }
    },
    {
      what: "Related companies",
      says: {
        S2608: "Not mentioned",
        S2619: "Also covered if they passed sensitive data to a covered company"
      }
    },
    {
      what: "When another company takes over data",
      says: {
        S2608: "Not mentioned",
        S2619: "The new company must tell people it has their data"
      }
    },
    {
      what: "Minors shielded from targeted ads",
      says: { S2608: "Those 18 and younger", S2619: "Those under 18" }
    },
    {
      what: "Data for a company's own operations",
      says: {
        S2608: "Not mentioned",
        S2619: "May be used in ways its customers would expect"
      }
    }
  ],
  [
    {
      what: "Utility vehicles protected at the roadside",
      says: {
        S2642: "Only those run by utility companies' workers or contractors",
        S2653:
          "Those of utility companies, and also those of counties, cities and towns"
      }
    }
  ],
  [
    {
      what: "Ways to publish each notice",
      says: {
        S2894: "At least one of the five listed",
        S3004: "At least two of the five listed"
      }
    }
  ],
  [
    {
      what: "Children's ages for the family credit",
      says: {
        S2899: "Under 6",
        S2917: "Under 6, but a city or town may extend it to 17 and under"
      }
    }
  ],
  [
    {
      what: "Motor fuel sales",
      says: {
        S2965: "Not mentioned",
        S2978: "Left out when a store's sales are counted"
      }
    }
  ],
  [
    {
      what: "Shields on building lights",
      says: {
        S3145: "Must be fully shielded",
        S3162: "Must be shielded, but not “fully”"
      }
    },
    {
      what: "Wildlife safety in road lighting report",
      says: { S3145: "Not mentioned", S3162: "Report must cover it" }
    }
  ],
  [
    {
      what: "Home care workers in evacuations",
      says: {
        S3170: "Not mentioned",
        S3183:
          "Agencies need safe evacuation plans and backup care, so workers avoid discipline"
      }
    },
    {
      what: "Clients with neurocognitive disorders",
      says: {
        S3170: "Not mentioned",
        S3183:
          "Committee's training advice must include ways to calm tense situations with them"
      }
    },
    {
      what: "Minority-party legislators",
      says: {
        S3170: "Not mentioned",
        S3183:
          "Top minority-party members of the committees named also get seats on the panels"
      }
    },
    {
      what: "Governor's picks for long-term care commission",
      says: {
        S3170: "17",
        S3183: "19, adding MassPACE and the Alzheimer's Association"
      }
    }
  ],
  [
    {
      what: "Arrests without a warrant",
      says: {
        S3171: "At every covered facility from the start",
        S3184:
          "Hospitals first, every covered facility after one year; police must use de-escalation"
      }
    },
    {
      what: "Federally qualified health centers",
      says: {
        S3171: "Not mentioned",
        S3184: "Left out of the facilities the bill covers"
      }
    },
    {
      what: "Workers hired through outside companies",
      says: {
        S3171: "Covered if they give care, volunteer or study at the facility",
        S3184:
          "Covered whatever their work; volunteers and students are covered too"
      }
    },
    {
      what: "Paid leave for mental health care",
      says: {
        S3171: "Not mentioned",
        S3184:
          "Covers urgent mental health needs directly related to the injury"
      }
    },
    {
      what: "Workers protected when they speak up",
      says: {
        S3171:
          "When they file a complaint or notify the state health department",
        S3184: "Also when they notify their employer"
      }
    },
    {
      what: "Report on patients in criminal cases",
      says: {
        S3171: "Covers patients with mental or behavioral health diagnoses",
        S3184:
          "Also covers autism, other developmental disabilities, and calming conflicts in group homes"
      }
    }
  ]
]
export default differences
