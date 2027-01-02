import type { InsideProposal } from "../types"

/**
 * The proposals inside the economic development bill of 2026, for housing.
 *
 * AI read the Governor's, the House's and the Senate's texts, said which
 * sections are one proposal, and wrote the sentences. A second agent did the
 * same without seeing the first's answers. A sub-issue is listed where both
 * chose it. No person has checked any of it.
 *
 * `own` and `before` are bills whose sections match by fixed rule (../pieces.ts),
 * read by both for whether they are just this proposal. A key with a page is an
 * address, and never changes: inside.test.ts holds each to it.
 */
export const inside: readonly InsideProposal[] = [
  {
    key: "site-plan-review",
    carrier: "economic-development",
    name: "Site plan review",
    would:
      "It would set the same basic rules across the state for how cities and towns review the site plan of a building project.",
    texts: {
      H5386: {
        sections: ["35", "36", "42", "120"],
        says: "Cities and towns must use clear, written standards, and the standards can't be about how a building looks. A plan is approved if there is no decision in 90 days, and an approval lasts at least 3 years. Places that already review site plans get 1 year to change their rules."
      },
      H5576: {
        sections: ["41", "48", "160"],
        says: "The same as the Governor's version."
      },
      S3228: {
        sections: ["63", "64", "72", "339"],
        says: "The same, and a city or town may also set uniform design guidelines."
      }
    },
    subIssues: [5367, 5291],
    own: ["H2298"],
    before: ["S2835"],
    page: false
  },
  {
    key: "homes-where-stores-are-allowed",
    carrier: "economic-development",
    name: "Homes where stores and offices are",
    would:
      "It would let a city or town allow homes wherever stores and offices are allowed, without a special permit.",
    texts: {
      H5386: {
        sections: [
          "37",
          "39",
          "40",
          "41",
          "43",
          "44",
          "45",
          "54",
          "55",
          "63",
          "65",
          "122"
        ],
        says: "A city or town chooses whether to do this. If it does, it can ask for no more than 1 parking space per home, can give a property tax break for 5 to 20 years, and gets a preference for some state housing money. It would start July 1, 2027."
      },
      H5576: {
        sections: [
          "42:3C",
          "43",
          "45",
          "46",
          "47",
          "49",
          "50",
          "51",
          "60",
          "61",
          "62:5P",
          "71",
          "72",
          "74",
          "75"
        ],
        says: "It is close to the Governor's version, but the preferences for state housing money and community preservation money end on September 1, 2031."
      },
      S3228: {
        sections: ["67", "69", "70", "71", "74", "75", "109:5P", "120", "124"],
        says: "It leaves out the preference for community preservation money. A city or town that has adopted the state's stricter energy code may ask reused buildings to meet it, while the other two versions say they only have to meet the basic one."
      }
    },
    subIssues: [5367, 5291],
    own: [],
    before: [],
    page: true
  },
  {
    key: "homes-on-religious-land",
    carrier: "economic-development",
    name: "Apartments on religious groups' land",
    would:
      "It would allow apartments on land that a religious group owns, without a special permit, if some of the homes are affordable.",
    texts: {
      H5576: {
        sections: ["42:3D", "62:5Q"],
        says: "It covers up to 4 acres that the group has owned for at least 3 years, but not school land. It allows up to 30 homes an acre if 20% are affordable, and up to 50 an acre with more affordable homes. A city or town could also choose not to charge property tax on the homes. It would start July 1, 2027."
      }
    },
    subIssues: [5367, 5240],
    own: ["H2347", "S1430"],
    before: [],
    page: false
  },
  {
    key: "duplexes",
    carrier: "economic-development",
    name: "Duplexes wherever single-family homes are allowed",
    would:
      "It would allow a duplex wherever a single-family home is allowed, without a special permit.",
    texts: {
      S3228: {
        sections: ["66"],
        says: "The owner doesn't have to live there, and a city or town can't set a height limit below 3 stories. Local rules can't be stricter than the rules for single-family homes."
      }
    },
    subIssues: [5367],
    own: [],
    before: [],
    page: true
  },
  {
    key: "accessory-apartments",
    carrier: "economic-development",
    name: "Accessory apartments in more places",
    would:
      "It would allow an accessory apartment without a special permit in more places, not only in areas zoned for single-family homes.",
    texts: {
      S3228: {
        sections: ["65"],
        says: "The law now allows one in areas zoned for single-family homes. This takes out that limit on where."
      }
    },
    subIssues: [5367],
    own: [],
    before: [],
    page: true
  },
  {
    key: "tenants-chance-to-buy",
    carrier: "economic-development",
    name: "Tenants' chance to buy their building",
    would:
      "It would give tenants a chance to buy their building together when the owner sells it, in places that choose to have this.",
    texts: {
      H5576: {
        sections: ["133A"],
        says: "Any city or town could adopt it, and it would last until they end it. Tenants of at least 51% of the rented homes must take part, and they get 15 days to make an offer and 30 days to match another buyer. The owner never has to sell to them, and some small owners are exempt."
      },
      S3228: {
        sections: ["335"],
        says: "It is a trial in up to 5 cities and towns, for up to 5 years in each. The state housing office would write the rules within 180 days and report each year on how it goes."
      }
    },
    subIssues: [5474],
    own: [],
    before: [],
    page: true
  },
  {
    key: "zoning-board-training",
    carrier: "economic-development",
    name: "Training for planning and zoning boards",
    would:
      "It would offer free training every year to members of local planning and zoning boards, and have them take it.",
    texts: {
      H5576: {
        sections: ["8", "157"],
        says: "Members take the training within 60 days of joining and every 2 years after that. The state has 1 year to start it."
      }
    },
    subIssues: [5291, 1000052],
    own: [],
    before: [],
    page: true
  },
  {
    key: "zoning-board-deadlines",
    carrier: "economic-development",
    name: "Deadlines for zoning board hearings",
    would:
      "It would set deadlines for a local zoning board to hold a hearing and decide.",
    texts: {
      S3228: {
        sections: ["76"],
        says: "The board must open a hearing within 30 days, close it within 60 days and decide within 100 days of getting the application. If it doesn't decide in time, the application is approved."
      }
    },
    subIssues: [5291, 5367],
    own: [],
    before: ["H2317", "S2835"],
    page: true
  },
  {
    key: "mayors-zoning-changes",
    carrier: "economic-development",
    name: "Mayors proposing zoning changes",
    would: "It would let a mayor propose a zoning change.",
    texts: {
      H5386: {
        sections: ["38"],
        says: "It adds the mayor to those who can propose a zoning change."
      },
      H5576: {
        sections: ["44"],
        says: "The same as the Governor's version."
      },
      S3228: {
        sections: ["68"],
        says: "The same as the Governor's version."
      }
    },
    subIssues: [5291],
    own: [],
    before: [],
    page: true
  },
  {
    key: "housing-appeals-committee",
    carrier: "economic-development",
    name: "Who sits on the state Housing Appeals Committee",
    would:
      "It would change who sits on the state Housing Appeals Committee, and let the committee hear several cases at once.",
    texts: {
      S3228: {
        sections: ["17"],
        says: "The committee has 5 members. The state housing secretary picks 3 and the governor picks 2, one from a select board and one from a city council. At least 3 members hear each case."
      }
    },
    subIssues: [5367],
    own: [],
    before: ["S993", "S2835"],
    page: true
  },
  {
    key: "zoning-payments",
    carrier: "economic-development",
    name: "State payments for zoning that allows more homes",
    would:
      "It would raise what the state pays cities and towns that set up special zoning districts for more homes.",
    texts: {
      S3228: {
        sections: ["84"],
        says: "A city or town would get from $20,000 to $1.2 million, depending on how many new homes the zoning allows. It would also get $6,000 for each new home built."
      }
    },
    subIssues: [5367],
    own: ["H309", "H313", "H4759", "S176", "S1021", "S2827"],
    before: [],
    page: false
  },
  {
    key: "zoning-grant-preference",
    carrier: "economic-development",
    name: "State grants for places that allow more homes",
    would:
      "It would give cities and towns a preference for state grants if their zoning encourages homes.",
    texts: {
      S3228: {
        sections: ["12"],
        says: "Examples are allowing apartments without a special permit, not requiring parking, and not requiring large lots. The state would hold at least 2 public hearings before it sets the rules."
      }
    },
    subIssues: [5367, 1000048],
    own: [],
    before: [],
    page: true
  },
  {
    key: "tax-breaks-for-new-homes",
    carrier: "economic-development",
    name: "Property tax breaks for new homes",
    would:
      "It would let a city or town agree with a builder on a property tax break for new homes.",
    texts: {
      H5576: {
        sections: ["7A", "7B", "40A"],
        says: "The break could be up to 100% for up to 20 years, and the city or town must send each agreement to the state housing office. New homes would also count for another local tax break program."
      }
    },
    subIssues: [5367, 5306],
    own: [],
    before: [],
    page: true
  },
  {
    key: "older-homeowners-tax-break",
    carrier: "economic-development",
    name: "Bigger property tax breaks for older people with low incomes",
    would:
      "It would let a city or town give a bigger property tax break to more older people with low incomes.",
    texts: {
      S3228: {
        sections: ["107"],
        says: "The break could go from $500 to $1,500, for people as young as 65. A city or town could raise the income limit to half of the area's median income. It could raise the limit on what people own to $80,000 for one person and $110,000 for a couple."
      }
    },
    subIssues: [5234],
    own: [],
    before: ["S2915"],
    page: true
  },
  {
    key: "homeowner-tax-rebates",
    carrier: "economic-development",
    name: "Property tax rebates for homeowners",
    would:
      "It would let a city or town give property tax rebates to people who live in the home they own.",
    texts: {
      S3228: {
        sections: ["109:5Q"],
        says: "The city or town sets limits on income and what people own, and decides how much to spend. Everyone who qualifies gets the same amount, on top of other tax breaks, and must apply each year."
      }
    },
    subIssues: [5306],
    own: ["S2900"],
    before: ["S2915"],
    page: false
  },
  {
    key: "first-home-savings",
    carrier: "economic-development",
    name: "Saving for a first home",
    would:
      "It would let people save for a first home and pay less state income tax on what they save.",
    texts: {
      S3228: {
        sections: ["112:5F"],
        says: "A person could take up to $25,000 a year off their taxable income, or $50,000 for a couple, and up to $250,000 over 15 years. It would start January 1, 2028, for people who have never owned a home."
      }
    },
    subIssues: [1000002, 5479],
    own: ["H3041", "H3192", "S2002", "S2089"],
    before: [],
    page: false
  },
  {
    key: "renter-savings",
    carrier: "economic-development",
    name: "Saving for the first costs of renting",
    would:
      "It would let people save for the first costs of renting a home and pay less state income tax on what they save.",
    texts: {
      S3228: {
        sections: ["112:5E"],
        says: "It covers first and last month's rent, a security deposit and a new lock. A person could take up to $15,000 a year off their taxable income, or $30,000 for a couple, and up to $50,000 over 15 years. It would start January 1, 2027."
      }
    },
    subIssues: [5304, 5479],
    own: [],
    before: [],
    page: true
  },
  {
    key: "home-repair-financing",
    carrier: "economic-development",
    name: "Paying for major home repairs over time",
    would:
      "It would let homeowners pay for major repairs over time, through a charge on their property.",
    texts: {
      S3228: {
        sections: ["139"],
        says: "It covers buildings with up to 4 homes, for work such as roofs, flood protection, saving energy, water, sewer and foundations. The work must cost at least $5,000, and owners get up to 30 years to pay. The charge stays with the home if it is sold, and an owner who doesn't pay could lose the home."
      }
    },
    subIssues: [1000002, 5379],
    own: ["H3040", "S1969"],
    before: [],
    page: false
  },
  {
    key: "crumbling-foundations",
    carrier: "economic-development",
    name: "Crumbling foundations",
    would:
      "It would set up a state fund to help homeowners fix or replace crumbling foundations.",
    texts: {
      S3228: {
        sections: ["49"],
        says: "The fund could also pay back owners who have already paid for the work. The state would not tax the money."
      }
    },
    subIssues: [1000002],
    own: ["H890", "S580"],
    before: [],
    page: false
  },
  {
    key: "real-estate-licenses",
    carrier: "economic-development",
    name: "Real estate licenses and fair housing",
    would:
      "It would have real estate agents learn about fair housing, and suspend the license of those who discriminate.",
    texts: {
      H5576: {
        sections: ["6A", "120A", "120B", "120C", "120D", "120E", "120F"],
        says: "New agents take 4 hours of classes on fair housing or diversity, and 2 hours each time they renew. An agent who discriminates is suspended for 60 days, or 180 days for a second time within 2 years. The state board would publish complaints and what it did about them each year."
      }
    },
    subIssues: [5282, 5240],
    own: ["H343", "H431", "H4457", "S232", "S245", "S2671", "S2947", "S2959"],
    before: [],
    page: false
  },
  {
    key: "local-wetlands-rules",
    carrier: "economic-development",
    name: "A record of stricter local wetlands rules",
    would:
      "It would have local conservation commissions keep a record of which local wetlands rules are stricter than the state's.",
    texts: {
      S3228: {
        sections: ["58"],
        says: "The record would show where a local rule goes further than the state's. It doesn't change the rules themselves."
      }
    },
    subIssues: [1000031],
    own: [],
    before: ["S993", "S2835"],
    page: true
  },
  {
    key: "former-railroad-land",
    carrier: "economic-development",
    name: "Building on former railroad land",
    would:
      "It would make it quicker to get the state's consent to build on former railroad land.",
    texts: {
      S3228: {
        sections: ["61", "62"],
        says: "A builder could ask for consent up to 2 years before applying for a building permit. They would not need to ask again if consent was already given or was not needed."
      }
    },
    subIssues: [5291, 5367],
    own: [],
    before: [],
    page: true
  },
  {
    key: "neighborhood-poverty-grants",
    carrier: "economic-development",
    name: "Grants for neighborhoods with deep poverty",
    would:
      "It would set up a state fund for local groups that work together to reduce poverty in the poorest neighborhoods.",
    texts: {
      S3228: {
        sections: ["18"],
        says: "Nonprofits, schools and local governments would apply together. There are 1-year grants to form a partnership, 2-year grants to plan and 2- to 4-year grants to carry out the plan. The state would report on the fund each year."
      }
    },
    subIssues: [1000075, 1000029],
    own: ["H5187", "H5560", "S3022"],
    before: ["H5594"],
    page: false
  },
  {
    key: "commercial-buildings-into-homes",
    carrier: "economic-development",
    name: "Grants to turn commercial buildings into homes",
    would:
      "It would borrow money for cities and towns to help turn commercial buildings into homes.",
    texts: {
      H5576: {
        sections: ["2:7004-0092"],
        says: "It allows up to $50 million for grants to cities and towns."
      }
    },
    subIssues: [5367],
    own: [],
    before: [],
    page: true
  },
  {
    key: "veterans-supportive-housing",
    carrier: "economic-development",
    name: "Supportive housing for veterans",
    would:
      "It would borrow money for homes with support services for veterans.",
    texts: {
      H5576: {
        sections: ["2:7004-0094"],
        says: "It allows up to $20 million. A nonprofit would run it, with up to $20,000 a year for each veteran."
      }
    },
    subIssues: [5316, 5304],
    own: [],
    before: [],
    page: true
  },
  {
    key: "former-state-buildings",
    carrier: "economic-development",
    name: "Cleaning up former state buildings for homes",
    would:
      "It would borrow money to clean up former state buildings so that they can become homes.",
    texts: {
      H5576: {
        sections: ["2:7004-0095"],
        says: "It allows up to $50 million to remove asbestos, lead and other harmful materials."
      }
    },
    subIssues: [5367, 5128],
    own: [],
    before: [],
    page: true
  },
  {
    key: "seasonal-communities-homes",
    carrier: "economic-development",
    name: "Year-round homes in seasonal communities",
    would:
      "It would borrow money for year-round homes in places with many seasonal homes.",
    texts: {
      S3228: {
        sections: ["3A:7004-0096"],
        says: "It allows up to $10 million. The state would set income limits, and could say people must live there at least 10 months a year."
      }
    },
    subIssues: [5240],
    own: [],
    before: [],
    page: true
  },
  {
    key: "homes-kept-affordable",
    carrier: "economic-development",
    name: "Homes to buy that stay affordable for good",
    would:
      "It would try out a program that helps build homes to buy that stay affordable for good.",
    texts: {
      S3228: {
        sections: ["3A:7002-8087"],
        says: "It sets aside at least $2.5 million for projects of 1 to 25 homes. Buyers would earn from 60% to 120% of the area's median income."
      }
    },
    subIssues: [5240, 1000002],
    own: [],
    before: [],
    page: true
  },
  {
    key: "named-housing-projects",
    carrier: "economic-development",
    name: "Money for named housing projects",
    would:
      "It would borrow money for housing projects in named places. Each is a grant to one place, and MAPLE keeps them together here.",
    texts: {
      H5576: {
        sections: ["2:7002-8087"],
        says: "Much of it is repairs for named housing authorities, such as those in Lawrence, Methuen and Newton, mostly from $100,000 to $250,000 each. It also has $500,000 for shelters in Lowell and $1 million for first-time buyers in part of Berkshire County."
      },
      S3228: {
        sections: ["3A:7002-8087"],
        says: "It names different projects, such as $3 million for homes in Worcester for grandparents raising grandchildren and $2.5 million for Somerville to buy property. It also has $1.5 million to get empty public housing ready to rent."
      }
    },
    subIssues: [5240, 1000001],
    own: [],
    before: [],
    page: true
  }
]
