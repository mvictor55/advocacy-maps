import type { BiggerBill } from "../types"

/**
 * The economic development bill of 2026, for housing.
 *
 * The places and passages are the comparison's (scripts/bigger-bills); the
 * summaries are AI's, from the texts. Nobody has checked a match yet: a
 * person's answer goes in its places' `checked`. docs/bigger-bills.md
 */
export const economicDevelopment194: BiggerBill = {
  court: 194,
  key: "economic-development",
  name: "economic development bill",
  versions: [
    {
      branch: "House",
      bill: "H5576"
    },
    {
      branch: "Senate",
      bill: "S3228"
    }
  ],
  final: null,
  compared: null,
  matches: [
    {
      number: 1,
      proposal: "H2347",
      summarizes: "H2347",
      asBill:
        "Would allow apartments by right on land a religious group has owned for at least 3 years: up to 30 homes an acre if 20% are affordable, and up to 50 with more affordable homes. A city or town could exempt them from property tax.",
      now: {
        bill: "S3161",
        differs:
          "It does not allow the homes to be exempt from property tax. At least 25% of them would be for people with low incomes and at least 50% for people with middle incomes. It would also limit rent increases and start in 2028."
      },
      inBigger: {
        House:
          "Much the same, but for no more than 4 acres, and not on land used or zoned for a school. A city or town could still exempt the homes from property tax."
      },
      places: [
        {
          kind: "shares",
          bill: "H2347",
          section: "1",
          version: "H5576",
          bigSection: "42",
          law: null,
          passage:
            "this section. Any local preference shall comply with all applicable federal and state fair housing laws and shall include current residents, employees of the municipality and local businesses, including persons hired to work in the municipality and households with children attending the municipality’s schools",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H2347",
          section: "1",
          version: "H5576",
          bigSection: "62",
          law: null,
          passage:
            "accepts this section may grant an exemption of up to the full amount of the taxable valuation of multifamily housing developed on land owned by a religious sect or denomination",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 2,
      proposal: "H2298",
      summarizes: "H2298",
      asBill:
        "Would set one set of rules for site plan review, the look a local board takes at a project's layout and safety: clear written standards, a decision within 90 days, and only a few grounds for saying no.",
      inBigger: {
        House: "The same rules, nearly word for word.",
        Senate:
          "The same rules, nearly word for word. It adds that a city or town may set uniform design guidelines."
      },
      places: [
        {
          kind: "shares",
          bill: "H2298",
          section: "2",
          version: "H5576",
          bigSection: "41",
          law: "40A:1A",
          passage:
            "the review and approval process under a municipality’s zoning ordinance or by-law that establishes criteria for the layout, safety and impacts of a proposed use or development, and whether a proposed use of land or structures is in compliance with reasonable performance standards",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H2298",
          section: "3",
          version: "H5576",
          bigSection: "48",
          law: null,
          passage:
            "right, or for a use requiring a special permit but reviewed by a separate designated authority, shall require a simple majority vote of the designated authority and shall be made within the time limits prescribed by ordinance or by-law, not to exceed 90 days from the date of filing of a complete application or such extended time as may be agreed in writing by the petitioner. The submission and review process for a site plan required in connection with the issuance of a special permit, and subject to review by the same permit granting authority as the special permit application, shall be conducted with the review of the special permit application in a coordinated process and may require the same quantum of vote required for approval of a special permit",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H2298",
          section: "1",
          version: "S3228",
          bigSection: "63",
          law: "40A:1A",
          passage:
            "the articulation and roof lines of structures; provided, however, that performance standards governing bulk and height of structures may not be more restrictive than the dimensional requirements set forth",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H2298",
          section: "2",
          version: "S3228",
          bigSection: "64",
          law: "40A:1A",
          passage:
            "whether a proposed use of land or structures is in compliance with reasonable performance standards as defined in section 7A; provided, however, that “site plan review”, and the performance standards applicable thereto, in connection with any",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H2298",
          section: "3",
          version: "S3228",
          bigSection: "72",
          law: null,
          passage:
            "right, or for a use requiring a special permit but reviewed by a separate designated authority, shall require a simple majority vote of the designated authority and shall be made within the time limits prescribed by ordinance or by-law, not to exceed 90 days from the date of filing of a complete application or such extended time as may be agreed in writing by the petitioner. The submission and review process for a site plan required in connection with the issuance of a special permit, and subject to review by the same permit granting authority as the special permit application, shall be conducted with the review of the special permit application in a coordinated process and may require the same",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 3,
      proposal: "S2835",
      summarizes: "S2835",
      asBill:
        "A wide bill to speed up home building. It would set statewide rules for site plan review and time limits for zoning boards, let the state Housing Appeals Committee hear several cases at once, and favor some cities and towns for state grants.",
      inBigger: {
        House: "Only the rules for site plan review.",
        Senate:
          "The rules for site plan review, the time limits for zoning boards, the change to the appeals committee, and a record of local wetlands rules stricter than the state's. Both give a preference in state grants, but with a different test for which places get it: in the bill, meeting the state's affordable housing measure; here, zoning that encourages housing."
      },
      places: [
        {
          kind: "shares",
          bill: "S2835",
          section: "9",
          version: "H5576",
          bigSection: "41",
          law: "40A:1A",
          passage:
            "the review and approval process under a municipality’s zoning ordinance or by-law that establishes criteria for the layout, safety and impacts of a proposed use or development, and whether a proposed use of land or structures is in compliance with reasonable performance standards",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "14",
          version: "H5576",
          bigSection: "48",
          law: null,
          passage:
            "right, or for a use requiring a special permit but reviewed by a separate designated authority, shall require a simple majority vote of the designated authority and shall be made within the time limits prescribed by ordinance or by-law, not to exceed 90 days from the date of filing of a complete application or such extended time as may be agreed in writing by the petitioner. The submission and review process for a site plan required in connection with the issuance of a special permit, and subject to review by the same permit granting authority as the special permit application, shall be conducted with the review of the special permit application in a coordinated process and may require the same quantum of vote required for approval of a special permit",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "1",
          version: "S3228",
          bigSection: "12",
          law: null,
          passage:
            "in consultation with the deputy commissioner of local services and the secretary of housing and livable communities, shall direct all departments, commissions, offices, boards, divisions, institutions",
          final: null,
          checked: null,
          note: "Both give a preference in state grants, but with a different test for which places get it."
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "3",
          version: "S3228",
          bigSection: "17",
          law: "23B:5A",
          passage:
            "shall be a current or recent member of a city council or similar governing body of a city. The members shall serve for terms of 2 years",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "5",
          version: "S3228",
          bigSection: "58",
          law: "40:8C",
          passage:
            "provided, however, that the commission shall retain a record of any such rules and regulations and any other applicable ordinance or by-law, subject to the provisions of section 7 of chapter 4, which denotes whether each such rule, regulation, ordinance or by-law is more restrictive than the requirements of section 40 of chapter 131 and any accompanying regulations promulgated by the department of environmental protection",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "8",
          version: "S3228",
          bigSection: "63",
          law: "40A:1A",
          passage:
            "the articulation and roof lines of structures; provided, however, that performance standards governing bulk and height of structures may not be more restrictive than the dimensional requirements set forth",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "9",
          version: "S3228",
          bigSection: "64",
          law: "40A:1A",
          passage:
            "whether a proposed use of land or structures is in compliance with reasonable performance standards as defined in section 7A; provided, however, that “site plan review”, and the performance standards applicable thereto, in connection with any",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "14",
          version: "S3228",
          bigSection: "72",
          law: null,
          passage:
            "or, if appeal has been taken, after receipt of certified records of the court in which such appeal is adjudicated, indicating that such approval has become final, the city or town clerk shall issue a certificate stating the date of approval, the fact that the designated authority failed to take final action and that the approval resulting from such failure has become final, and such certificate shall be forwarded to the petitioner.\n(g) A site plan approval granted under this section shall lapse within a specified period of time, not less than 3 years from the date of the filing of such approval with the city or town clerk, if substantial use or construction has not yet begun, except as extended for good cause by the designated authority",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2835",
          section: "21",
          version: "S3228",
          bigSection: "76",
          law: "40A:15",
          passage:
            "who seeks such approval by reason of the failure of the board to act within the time prescribed shall notify the city or town clerk, in writing, within 14 days from the expiration of said period or extended time, if applicable, of such approval and that notice has been sent by the",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 4,
      proposal: "H1544",
      summarizes: "H1544",
      asBill:
        "Would let a city or town give tenants the first chance to buy their building when the owner sells. Tenants would have 30 days to make a first offer. People with fewer than 10 rental homes in the city or town would be exempt.",
      inBigger: {
        House:
          "Also a choice for each city or town. Tenants would have 15 days to make a first offer. People who live in Massachusetts and have 6 or fewer rental homes in the city or town would be exempt."
      },
      places: [
        {
          kind: "shares",
          bill: "H1544",
          section: "",
          version: "H5576",
          bigSection: "133A",
          law: null,
          passage:
            "and the municipality adopting this section, by regular and certified mail, of any bona fide offer that the mortgagee intends to accept. Before any short-sale or transfer by deed in lieu, the owner shall give each tenant household such a notice of the offer only if households constituting at least 51 per cent of the households occupying the housing accommodation notify the owner, in writing, that they collectively desire to receive information relating to the proposed sale. Tenants may indicate this desire within the same notice described in paragraph (2). Any notice of the offer required to be given under this subsection shall include the price, calculated as a single lump sum amount",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 5,
      proposal: "S2002",
      summarizes: "H3192",
      asBill:
        "Would let people save for a first home in a special account and take what they put in off their state taxable income: up to $5,000 a year for one person, or $10,000 for a couple, for up to 15 years.",
      now: {
        bill: "S2002",
        differs:
          "Its terms are the same, but accounts could be opened from 2026, not 2024."
      },
      inBigger: {
        Senate:
          "The same kind of account with higher limits: up to $25,000 a year for one person, $50,000 for a couple, and $250,000 in all. It adds a second account, for the first costs of renting."
      },
      places: [
        {
          kind: "shares",
          bill: "H3192",
          section: "2",
          version: "S3228",
          bigSection: "112",
          law: null,
          passage:
            "shall be included in the account holder’s taxable income; and (2) the account holder shall pay a penalty to the department of revenue equal to the tax that would have been collected had the withdrawn funds been subject to income tax. Such penalty shall not apply to funds withdrawn from an account that were: (i) withdrawn by reason of the account holder’s death or disability; (ii) a disbursement of assets of the account pursuant to a filing for protection under the United States Bankruptcy Code, 11 U.S.C. § 101 et seq.; or (iii) a transfer of the funds from a first-time home buyer savings account to a new first-time home buyer savings account held by a different financial institution or the same financial institution",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 6,
      proposal: "H3040",
      summarizes: "H3040",
      asBill:
        "Would let a city or town set up a program that pays for repairs to homes, such as roofs, flood protection and saving energy. The owner pays it back through a charge on the property.",
      now: {
        bill: "S1969",
        differs: "Its terms are the same."
      },
      inBigger: {
        Senate:
          "The same kind of program, in a shorter text. Its list of repairs also names concrete foundations."
      },
      places: [
        {
          kind: "shares",
          bill: "H3040",
          section: "1",
          version: "S3228",
          bigSection: "139",
          law: null,
          passage:
            "A new property owner shall take title to the qualifying residential property subject to the betterment assessment and related lien. The lien shall be levied and collected in the same manner as the property taxes of the participating municipality on real property, including, in the event of default or delinquency, with respect to any penalties, fees and lien priorities. Each lien may be continued, recorded and released upon repayment in full of the betterment assessment in the manner provided for property tax liens",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 7,
      proposal: "S2827",
      summarizes: "H309",
      asBill:
        "Would double what the state pays a city or town that sets up a smart growth zoning district, to between $20,000 and $1.2 million, with $6,000 for each new home built there. After 10 years the payments would go back to what they were.",
      now: {
        bill: "S2827",
        differs:
          "It has the same payments, but they would not go back after 10 years, and developers could be charged for up to half of the $6,000."
      },
      inBigger: {
        Senate:
          "The same payments, nearly word for word. They would not go back after 10 years, and developers would not be charged for part of them."
      },
      places: [
        {
          kind: "shares",
          bill: "H309",
          section: "1",
          version: "S3228",
          bigSection: "84",
          law: "40R:9",
          passage:
            "a) The commonwealth shall pay from the trust fund or other funds from appropriations or other money authorized by the general court a zoning incentive payment, according to the following schedule:\nProjected Units of New Construction % Payment\nUp to 20% $20,000\n21 to 100% $150,000\n101 to 200% $400,000\n201 to 500% $740,000\n501% or more $1,200,000\nSubject to any conditions imposed by the department as a condition of approving a smart growth zoning district or starter home zoning district, the zoning incentive payment shall be payable upon confirmation of approval of the district by the department. The projected",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 8,
      proposal: "S2959",
      summarizes: "S2959",
      asBill:
        "Would have people learn fair housing law for 4 hours to get a real estate license and 2 hours to renew it, double the suspension for a second act of discrimination within two years to 180 days, and have the licensing board publish complaints and what it did about them at least once a year.",
      inBigger: {
        House:
          "The same four changes. The hours could be on fair housing or on diversity and inclusion."
      },
      places: [
        {
          kind: "shares",
          bill: "H431",
          section: "2",
          version: "H5576",
          bigSection: "6A",
          law: "13:55",
          passage:
            "finding has become final, of discrimination against any classes protected by chapter 151B or otherwise protected by any other general or special law or federal statute, and the name of the affected license holder",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2959",
          section: "7",
          version: "H5576",
          bigSection: "120A",
          law: "112:87SS",
          passage:
            "Every individual applicant for a license as a salesperson who is required to take an examination therefor shall, as a prerequisite to taking such examination, submit proof satisfactory to the board that",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2959",
          section: "16",
          version: "H5576",
          bigSection: "120B",
          law: null,
          passage:
            "that attendance at such courses or programs of instruction shall be not less than 6 hours but not more than 12 hours as determined by the board. The curriculum contained in such courses or programs shall contain",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "H4457",
          section: "3",
          version: "H5576",
          bigSection: "120C",
          law: "112:87AAA",
          passage:
            "The board shall, after notice by the Massachusetts commission against discrimination, or any other agency that administers fair housing laws and is certified by the federal Assistant Secretary for Fair Housing and Equal Opportunity pursuant to the federal Fair Housing Act",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 9,
      proposal: "H1572",
      summarizes: "S2836",
      asBill:
        "Would allow small apartment buildings wherever homes are allowed, up to 5 homes with public water and sewer and up to 3 without. It would also end minimum lot sizes and allow apartments on religious groups' land.",
      inBigger: {
        House:
          "Only the part on religious groups' land, for no more than 4 acres and with limits on how many homes an acre.",
        Senate:
          "Only duplexes: one building with 2 homes, by right, on any lot where a single-family home is allowed."
      },
      places: [
        {
          kind: "shares",
          bill: "S2836",
          section: "6",
          version: "H5576",
          bigSection: "42",
          law: null,
          passage:
            "this section. Any local preference shall comply with all applicable federal and state fair housing laws and shall include current residents, employees of the municipality and local businesses, including persons hired to work in the municipality and households with children attending",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2836",
          section: "6",
          version: "H5576",
          bigSection: "62",
          law: null,
          passage:
            "city or town that accepts this section may grant an exemption of up to the full amount of the taxable valuation of",
          final: null,
          checked: null
        },
        {
          kind: "shares",
          bill: "S2836",
          section: "4",
          version: "S3228",
          bigSection: "66",
          law: null,
          passage:
            "may be subject to reasonable regulations, including, but not limited to, 310 CMR 15.000 et seq., if applicable, site plan review and regulations concerning dimensional setbacks and the bulk and height of structures",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 10,
      proposal: "S2833",
      summarizes: "S2833",
      asBill:
        "Would let a city or town start a five-year trial that gives tenants a chance to buy their building, in zip codes with many renters, many evictions and a high poverty rate. The city or town would report on how it went.",
      inBigger: {
        Senate:
          "A trial run by the state in no more than 5 communities, for up to 5 years in each. The state would report on it every year."
      },
      places: [
        {
          kind: "similar",
          bill: "S2833",
          section: "1",
          version: "S3228",
          bigSection: "335",
          law: null,
          passage:
            "including, but not limited to, the number of housing units purchased, number of evictions or other displacement avoided",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 11,
      proposal: "S981",
      summarizes: "S981",
      asBill:
        "Would have the state housing office train everyone on a city or town board that deals with land use, such as planning and zoning boards. Members would have to finish within 6 months of joining and train again every 4 years, or lose their seat.",
      inBigger: {
        House:
          "Also has the state housing office train planning and zoning board members, and consult the same four planning groups. Members would have to finish within 60 days of joining and train again every 2 years. They would not lose their seat."
      },
      places: [
        {
          kind: "similar",
          bill: "S981",
          section: "",
          version: "H5576",
          bigSection: "8",
          law: null,
          passage:
            "Massachusetts Association of Regional Planning Agencies, the",
          added: true,
          note: "Both have the state housing office train planning and zoning board members, and consult the same planning groups.",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 12,
      proposal: "H305",
      summarizes: "H305",
      asBill:
        "Would make several changes to zoning. One sets rules for site plan review: a simple majority of the planning board decides within 90 days, and only on set grounds can it say no. An approval would last at least 2 years.",
      now: {
        bill: "H4757",
        differs:
          "It leaves out the rules for site plan review, so nothing in it is like the sections listed here. It keeps the other changes to zoning."
      },
      inBigger: {
        House:
          "Also a simple majority, 90 days and set grounds for saying no, mostly in other words. An approval would last at least 3 years.",
        Senate:
          "Also a simple majority, 90 days and set grounds for saying no, mostly in other words. An approval would last at least 3 years."
      },
      places: [
        {
          kind: "similar",
          bill: "H305",
          section: "5",
          version: "H5576",
          bigSection: "48",
          law: null,
          passage:
            "rules and regulations to implement the local site plan review ordinance or by-law, including provisions for the imposition of reasonable fees for the employment of outside consultants in the same manner as set forth in section 53G of chapter 44",
          final: null,
          checked: null
        },
        {
          kind: "similar",
          bill: "H305",
          section: "5",
          version: "S3228",
          bigSection: "72",
          law: null,
          passage:
            "rules and regulations to implement the local site plan review ordinance or by-law, including provisions for the imposition of reasonable fees for the employment of outside consultants in the same manner as set forth in section 53G of chapter 44.\n(c",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 13,
      proposal: "S176",
      summarizes: "S176",
      asBill:
        "Would double what the state pays a city or town that sets up a smart growth zoning district, to between $20,000 and $1.2 million, with $6,000 for each new home built there.",
      inBigger: {
        Senate: "The same, nearly word for word."
      },
      places: [
        {
          kind: "shares",
          bill: "S176",
          section: "",
          version: "S3228",
          bigSection: "84",
          law: null,
          passage:
            "a) The commonwealth shall pay from the trust fund or other funds from appropriations or other money authorized by the general court a zoning incentive payment, according to the following schedule:\nProjected Units of New Construction % Payment\nUp to 20% $20,000\n21 to 100% $150,000\n101 to 200% $400,000\n201 to 500% $740,000\n501% or more $1,200,000\nSubject to any conditions imposed by the department as a condition of approving a smart growth zoning district or starter home zoning district, the zoning incentive payment shall be payable upon confirmation of approval of the district by the department. The projected",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 15,
      proposal: "S2089",
      summarizes: "S2089",
      asBill:
        "Would let people save for a first home in a special account and take up to $5,000 a year off their state taxable income, or $10,000 for a couple, for up to 15 years.",
      inBigger: {
        Senate:
          "The same kind of account with higher limits: up to $25,000 a year for one person, $50,000 for a couple, and $250,000 in all. It adds a second account, for the first costs of renting."
      },
      places: [
        {
          kind: "shares",
          bill: "S2089",
          section: "2",
          version: "S3228",
          bigSection: "112",
          law: null,
          passage:
            "shall be included in the account holder’s taxable income; and (2) the account holder shall pay a penalty to the department of revenue equal to the tax that would have been collected had the withdrawn funds been subject to income tax. Such penalty shall not apply to funds withdrawn from an account that were: (i) withdrawn by reason of the account holder’s death or disability; (ii) a disbursement of assets of the account pursuant to a filing for protection under the United States Bankruptcy Code, 11 U.S.C. § 101 et seq.; or (iii) a transfer of the funds from a first-time home buyer savings account to a new first-time home buyer savings account held by a different financial institution or the same financial institution",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 16,
      proposal: "H890",
      summarizes: "H890",
      asBill:
        "Would create a state fund to help homeowners repair foundations that are crumbling because of pyrite or pyrrhotite, and a working group to recommend what else to do.",
      inBigger: {
        Senate:
          "The same fund, nearly word for word. The working group is left out."
      },
      places: [
        {
          kind: "shares",
          bill: "H890",
          section: "1",
          version: "S3228",
          bigSection: "49",
          law: null,
          passage:
            "paid for and replaced their concrete foundation that deteriorated due to the presence of pyrite or pyrrhotite prior to the establishment of the fund; provided, however, that the reimbursement shall not exceed the funding the owner would have received had they applied for financial assistance through the fund. The secretary shall seek to maximize available federal reimbursements for money spent from the fund.\nThe fund shall be credited with: (i) appropriations or other money authorized by the general court and specifically designated to be credited to the fund; (ii) funds from public and private sources, including, but not limited to, gifts, grants, donations and settlements received by the commonwealth that are specifically designated to be credited to the fund; (iii) federal funds received under subsection (b); and (iv) interest earned on the assets of the fund. Any balance in the fund at the close of a fiscal year shall be available for expenditure in subsequent fiscal years and shall not be transferred to any other fund or revert to the General Fund.\n(b) The secretary of housing and livable communities may apply for, receive and deposit",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 17,
      proposal: "S3091",
      summarizes: "S3091",
      asBill:
        "Would create a state fund to help homeowners replace crumbling foundations, and a program to run it at the Community Economic Development Assistance Corporation, a state agency.",
      inBigger: {
        Senate:
          "The fund, run by the state's housing secretary. The program is left out."
      },
      places: [
        {
          kind: "shares",
          bill: "S3091",
          section: "2",
          version: "S3228",
          bigSection: "49",
          law: null,
          passage:
            "The fund shall be credited with: (i) appropriations or other money authorized by the general court and specifically designated to be credited to the fund; (ii) funds from public and private sources, including, but not limited to, gifts, grants, donations and settlements received by the commonwealth that are specifically designated to be credited to the fund; (iii) federal funds received under subsection (b); and (iv) interest earned on the assets of the fund",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 18,
      proposal: "S642",
      summarizes: "S642",
      asBill:
        "Would create a state fund to help homeowners with crumbling foundations, paid for in part by home insurers, and set rules for testing concrete and for home inspections.",
      now: {
        bill: "H983",
        differs: "Its terms are the same."
      },
      inBigger: {
        Senate:
          "The fund, without the payments from insurers. The rules for testing and inspections are not in this section."
      },
      places: [
        {
          kind: "shares",
          bill: "S642",
          section: "4",
          version: "S3228",
          bigSection: "49",
          law: null,
          passage:
            "the fund. Any balance in the fund at the close of a fiscal year shall be available for expenditure in subsequent fiscal years and shall not be transferred to any other fund or revert to the General Fund.\n(b) The",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 19,
      proposal: "H343",
      summarizes: "H343",
      asBill:
        "Would have people learn about fair housing or diversity and inclusion to get a real estate license, and for at least 2 hours each time they renew it.",
      now: {
        bill: "S232",
        differs: "Its terms are the same."
      },
      inBigger: {
        House: "The same 2 hours at each renewal, in a reworded paragraph."
      },
      places: [
        {
          kind: "shares",
          bill: "H343",
          section: "2",
          version: "H5576",
          bigSection: "120B",
          law: null,
          passage:
            "shall, within their renewal period, satisfactorily complete courses or programs of instruction approved by the board; provided, that attendance at such courses or programs of instruction shall be",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 20,
      proposal: "H3910",
      summarizes: "H3910",
      asBill:
        "Would let the city of Somerville give tenants, their groups or the city a chance to buy a building at the price another buyer has offered.",
      inBigger: {
        House:
          "Would let any city or town give tenants the first chance to buy, in mostly different words."
      },
      places: [
        {
          kind: "similar",
          bill: "H3910",
          section: "",
          version: "H5576",
          bigSection: "133A",
          law: null,
          passage:
            "Sale”, an act by which an owner conveys, transfers or disposes of property by deed or otherwise, whether through a single transaction or a series of transactions; provided, that a disposition of housing by an owner to an affiliate of such owner shall not constitute a sale",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 21,
      proposal: "H5464",
      summarizes: "H5464",
      asBill:
        "A bill for Boston only. It would allow a fee on property sales above $2 million, and raise the property tax break for older homeowners with low incomes.",
      inBigger: {
        Senate:
          "Only the property tax break for older homeowners is alike, with nearly the same new limits. Any city or town could choose it. The fee on property sales is not in the economic development bill."
      },
      places: [
        {
          kind: "shares",
          bill: "H5464",
          section: "9",
          version: "S3228",
          bigSection: "107",
          law: null,
          passage:
            "the relevant year of the calculation shall be the most recent figure available as of July 1 of the start of the fiscal year to which the exemption is sought",
          final: null,
          checked: null
        }
      ]
    },
    {
      number: 22,
      proposal: "S2762",
      summarizes: "S2762",
      asBill:
        "Would create a state program that helps build homes to be sold at prices kept affordable for good, in projects of 1 to 25 homes, for buyers with low and moderate incomes.",
      inBigger: {
        Senate:
          "A pilot program for the same thing, with at least $2.5 million, in the Senate's list of money. It too is for projects of 1 to 25 homes."
      },
      places: [
        {
          kind: "similar",
          bill: "S2762",
          section: "1",
          version: "S3228",
          bigSection: "3A",
          law: null,
          passage:
            "only be used on permanently affordable homeownership units affordable to low and moderate income households",
          final: null,
          checked: null
        }
      ]
    }
  ],
  lookedAt: [
    {
      number: 14,
      proposal: "H4411",
      version: "S3228",
      bigSection: "84",
      why: "AI compared the two texts and found they are not a match. No person has confirmed it. They share one table of payments. H.4411 would put it in chapter 40Y of the General Laws, and section 84 changes chapter 40R."
    }
  ],
  issues: {
    housing: {
      whole: true,
      changes: [
        {
          title: "Site plan review",
          House: {
            sections: ["41", "48", "160"],
            says: "One set of rules for the look a local board takes at a project's layout and safety. Standards must be written and objective, and a plan is approved if the board does not decide within 90 days. Places that already have such a review get a year to change."
          },
          Senate: {
            sections: ["63", "64", "72", "339"],
            says: "The same rules, nearly word for word. It adds that a city or town may set uniform design guidelines. Places that already have such a review get a year to change."
          }
        },
        {
          title: "Homes where stores and offices are",
          matches: [],
          House: {
            sections: ["42", "43", "45", "46", "47", "49", "60", "61", "62"],
            says: "Lets a city or town allow homes by right wherever stores and offices are allowed, in reused or new buildings. It could ask for no more than 1 parking space a home, and none near transit. Homes in reused buildings could get a property tax break. Reused buildings would follow the state's base energy code, even where a stricter one was adopted."
          },
          Senate: {
            sections: ["67", "69", "70", "71", "74", "75", "109"],
            says: "Much the same. A city or town that adopted a stricter energy code could still require it."
          }
        },
        {
          title: "Apartments on religious groups' land",
          House: {
            sections: ["42", "62"],
            says: "Allows apartments by right on up to 4 acres that a religious group has owned for at least 3 years, if some are affordable. A city or town could exempt them from property tax."
          }
        },
        {
          title: "Duplexes",
          Senate: {
            sections: ["66"],
            says: "Allows one building with 2 homes, by right, on any lot where a single-family home is allowed."
          }
        },
        {
          title: "Accessory apartments",
          Senate: {
            sections: ["65"],
            says: "Today's law lets an accessory apartment be added by right in single-family zones. This takes out the words that limit it to those zones."
          }
        },
        {
          title: "Tenants' chance to buy",
          House: {
            sections: ["133A"],
            says: "Lets a city or town give tenants the first chance to buy their building when the owner sells, and in short sales and foreclosures."
          },
          Senate: {
            sections: ["335"],
            says: "A trial in no more than 5 communities, run by the state, for tenants to buy their building together when it is for sale."
          }
        },
        {
          title: "Zoning boards",
          House: {
            sections: ["8", "157"],
            says: "Has the state offer free training to members of planning and zoning boards. Members would have to take it within 60 days of joining and every 2 years after that."
          },
          Senate: {
            sections: ["76"],
            says: "Has zoning boards of appeals open a hearing within 30 days and close it within 60. The 100 days they have to decide stay."
          }
        },
        {
          title: "Who can propose a zoning change",
          House: {
            sections: ["44"],
            says: "Adds mayors to those who can propose one."
          },
          Senate: {
            sections: ["68"],
            says: "Adds mayors to those who can propose one."
          }
        },
        {
          title: "The state Housing Appeals Committee",
          Senate: {
            sections: ["17"],
            says: "The committee hears builders' appeals of local decisions on affordable housing. It could hear several at once, each by at least 3 of its 5 members. Members would serve 2 years, not 1."
          }
        },
        {
          title: "State payments for zoning that allows more homes",
          Senate: {
            sections: ["84"],
            says: "Doubles what the state pays a city or town that sets up a smart growth zoning district, to between $20,000 and $1.2 million, with $6,000 for each new home built there."
          }
        },
        {
          title: "State grants for places that allow more homes",
          Senate: {
            sections: ["12"],
            says: "Has state agencies favor cities and towns whose zoning encourages housing when they give out grants."
          }
        },
        {
          title: "Property tax breaks for new housing",
          House: {
            sections: ["7A", "7B", "40A"],
            says: "Rewrites the property tax break a city or town can agree on with a builder of homes, for up to 20 years. It drops the need to set up an urban center housing zone first. It also lets another tax break, for projects that help the local economy, count new homes."
          }
        },
        {
          title: "Property taxes for homeowners",
          Senate: {
            sections: ["107", "109"],
            says: "Lets a city or town give a larger property tax break to people 65 or older with low incomes, and send rebates to people who live in the home they own."
          }
        },
        {
          title: "Saving for a first home, or to rent",
          Senate: {
            sections: ["112"],
            says: "Creates two kinds of savings accounts with a state income tax break. One is for buying a first home, up to $25,000 a year for one person. The other is for the first costs of renting, up to $15,000 a year."
          }
        },
        {
          title: "Paying for repairs to homes",
          Senate: {
            sections: ["139"],
            says: "Lets a city or town set up a program that pays for repairs such as roofs, flood protection and saving energy. The owner pays it back through a charge on the property."
          }
        },
        {
          title: "Crumbling foundations",
          Senate: {
            sections: ["49"],
            says: "Creates a state fund to help homeowners repair foundations that are crumbling because of pyrite or pyrrhotite."
          }
        },
        {
          title: "Real estate licenses and fair housing",
          House: {
            sections: ["6A", "120A", "120B", "120C", "120D", "120E", "120F"],
            says: 'Has people learn about fair housing to get or renew a license, doubles the suspension for a second act of discrimination within two years to 180 days, and has the licensing board publish complaints once a year. Three of the sections only change the word "salesman" to "salesperson".'
          }
        },
        {
          title: "Wetlands rules",
          Senate: {
            sections: ["58"],
            says: "Has local conservation commissions keep a record of which of their rules are stricter than the state's."
          }
        },
        {
          title: "Building on former railroad land",
          Senate: {
            sections: ["61", "62"],
            says: "Lets the state's consent to build on former railroad land be asked for up to 2 years before the building permit."
          }
        },
        {
          title: "Grants for neighborhoods with deep poverty",
          Senate: {
            sections: ["18"],
            says: "Creates a fund at the state's housing office for local groups that work together to reduce poverty in a neighborhood."
          }
        },
        {
          title: "Money for housing",
          House: {
            sections: ["2"],
            says: "$50 million to turn commercial buildings into homes, $50 million to clean up former state buildings for housing, and $20 million for veterans' housing. There is also money for named housing authorities, towns and projects."
          },
          Senate: {
            sections: ["3A"],
            says: "$10 million for year-round housing in seasonal communities and at least $2.5 million for homes to be sold at prices kept affordable for good. There is also money for named housing authorities, towns and projects."
          }
        }
      ]
    }
  }
}
