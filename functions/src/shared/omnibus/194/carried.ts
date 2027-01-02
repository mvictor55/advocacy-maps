import type { Carried, Check } from "../types"

/**
 * What the bills that carry others have of the session's proposals, by fixed
 * rule (../pieces.ts), without what AI or a person ruled out.
 *
 * Written by `yarn omnibus save 194`: don't change it by hand.
 */
export const carried: readonly Carried[] = [
  {
    bill: "H309",
    version: "S3228",
    sections: [["1", "84"]],
    of: 3,
    differs:
      "H.309 would return the payments to their old amounts within 10 years. Section 84 of S.3228 sets no end date.",
    values: []
  },
  {
    bill: "H313",
    version: "S3228",
    sections: [["", "84"]],
    of: 1,
    differs:
      "H.313 sets the zoning payment by the number of new homes expected. S.3228 sets it by a percentage.",
    values: []
  },
  {
    bill: "H341",
    version: "H4615",
    sections: [
      ["1", "36"],
      ["2", "37"],
      ["3", "38"],
      ["4", "39"],
      ["5", "40"],
      ["6", "41"],
      ["7", "42"],
      ["8", "43"],
      ["9", "44"],
      ["10", "45"],
      ["11", "47"],
      ["12", "48"],
      ["13", "49"],
      ["14", "50"],
      ["15", "51"],
      ["16", "54"],
      ["17", "74"]
    ],
    of: 17,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "H341",
    version: "H4761",
    sections: [
      ["1", "58"],
      ["2", "59"],
      ["3", "60"],
      ["4", "61"],
      ["5", "62"],
      ["6", "63"],
      ["7", "64"],
      ["8", "65"],
      ["9", "66"],
      ["10", "67"],
      ["11", "69"],
      ["12", "70"],
      ["13", "72"],
      ["14", "73"],
      ["15", "74"],
      ["16", "81"],
      ["17", "180"]
    ],
    of: 17,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "H343",
    version: "H5576",
    sections: [
      ["1", "120A"],
      ["2", "120B"]
    ],
    of: 2,
    differs:
      "H.5576 has the board certify the courses in advance. H.343 doesn't say so.",
    values: []
  },
  {
    bill: "H431",
    version: "H5576",
    sections: [
      ["2", "6A"],
      ["8", "120A"]
    ],
    of: 9,
    differs:
      "H.431 has the board publish this at least every three months. H.5576 says at least once a year.",
    values: []
  },
  {
    bill: "H432",
    version: "H4615",
    sections: [
      ["1", "36"],
      ["2", "37"],
      ["3", "38"],
      ["4", "39"],
      ["5", "40"],
      ["6", "41"],
      ["7", "42"],
      ["8", "43"],
      ["9", "44"],
      ["10", "45"],
      ["11", "47"],
      ["12", "48"],
      ["13", "49"],
      ["14", "50"],
      ["15", "51"],
      ["17", "74"]
    ],
    of: 18,
    differs:
      "H.4615 moves the racing dates to December 15, 2027. H.432 said December 15, 2030. H.4615 lets the licensee take these bets until December 15, 2027. H.432 said until December 15, 2030, or until its sports betting license ends, whichever is later.",
    values: [["December 31, 2027", "December 31, 2030"]],
    byAi: true
  },
  {
    bill: "H432",
    version: "H4761",
    sections: [
      ["1", "58"],
      ["2", "59"],
      ["3", "60"],
      ["4", "61"],
      ["5", "62"],
      ["6", "63"],
      ["7", "64"],
      ["8", "65"],
      ["9", "66"],
      ["10", "67"],
      ["11", "69"],
      ["12", "70"],
      ["13", "72"],
      ["14", "73"],
      ["15", "74"],
      ["17", "180"]
    ],
    of: 18,
    differs:
      "H.4761 moves the racing dates to December 15, 2027. H.432 said December 15, 2030. H.4761 lets the licensee take these bets until December 15, 2027. H.432 said until December 15, 2030, or until its sports betting license ends, whichever is later.",
    values: [["December 31, 2027", "December 31, 2030"]],
    byAi: true
  },
  {
    bill: "H890",
    version: "S3228",
    sections: [["1", "49"]],
    of: 2,
    differs:
      "S.3228 exempts the payments from state income tax for damage from either mineral. H.890 exempts them only for pyrrhotite.",
    values: []
  },
  {
    bill: "H2298",
    version: "H5576",
    sections: [
      ["2", "41"],
      ["3", "48"]
    ],
    of: 3,
    differs: "",
    values: []
  },
  {
    bill: "H2298",
    version: "S3228",
    sections: [
      ["1", "63"],
      ["2", "64"],
      ["3", "72"]
    ],
    of: 3,
    differs:
      "S.3228 lets cities and towns set uniform design guidelines. H.2298 doesn't.",
    values: []
  },
  {
    bill: "H2317",
    version: "S3228",
    sections: [["6", "76"]],
    of: 7,
    differs:
      "S.3228 also exempts permits for commercial conversions from the 100-day deadline to decide. H.2317 exempts only special permits.",
    values: []
  },
  {
    bill: "H2848",
    version: "H4615",
    sections: [
      ["1", "17"],
      ["2", "18"]
    ],
    of: 2,
    differs:
      "H.4615 covers officers who are physically unable to work. H.2848 didn't say that it has to be physical.",
    values: []
  },
  {
    bill: "H2848",
    version: "H4761",
    sections: [
      ["1", "22"],
      ["2", "23"]
    ],
    of: 2,
    differs:
      "H.4761 covers officers who are physically unable to work. H.2848 didn't say that it has to be physical.",
    values: []
  },
  {
    bill: "H2848",
    version: "S2670",
    sections: [
      ["1", "14"],
      ["2", "15"]
    ],
    of: 2,
    differs:
      "S.2670 covers officers who are physically unable to work. H.2848 didn't say that it has to be physical.",
    values: []
  },
  {
    bill: "H3040",
    version: "S3228",
    sections: [
      ["1:5", "139:4"],
      ["1:6", "139:5"],
      ["1:7", "139:6"],
      ["1:8", "139:7"],
      ["1:9", "139:8"],
      ["1:10", "139:9"],
      ["1:11", "139:10"],
      ["1:12", "139:11"],
      ["1:13", "139:12"],
      ["1:14", "139:13"]
    ],
    of: 14,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "H3041",
    version: "S3228",
    sections: [["2", "112:5F"]],
    of: 2,
    differs:
      "S.3228 allows a deduction of up to $25,000 a year, or $50,000 for a couple, and $250,000 in all, from 2028, for buyers who have never owned a home. H.3041 said $10,000, $20,000 and $100,000, from 2026, for buyers who haven't owned one in three years.",
    values: [["January 1, 2028", "January 1, 2026"]]
  },
  {
    bill: "H3192",
    version: "S3228",
    sections: [["2", "112:5F"]],
    of: 2,
    differs:
      "S.3228 allows a deduction of up to $25,000 a year, or $50,000 for a couple, and $250,000 in all, from 2028, for buyers who have never owned a home. H.3192 said $5,000, $10,000 and $50,000, from 2024, for buyers who haven't owned one in three years.",
    values: [["January 1, 2028", "January 1, 2024"]]
  },
  {
    bill: "H3418",
    version: "H4761",
    sections: [["1", "186"]],
    of: 2,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "H3418",
    version: "S2670",
    sections: [["1", "135"]],
    of: 2,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "H3957",
    version: "H4615",
    sections: [["", "15A"]],
    of: 1,
    differs:
      "H.4615 says that spending can't put the fund in deficit. H.3957 didn't say that.",
    values: []
  },
  {
    bill: "H3957",
    version: "H4761",
    sections: [["", "19:2MMMMMM"]],
    of: 1,
    differs:
      "H.4761 says that spending can't put the fund in deficit. H.3957 didn't say that.",
    values: []
  },
  {
    bill: "H4457",
    version: "H5576",
    sections: [
      ["2", "6A"],
      ["3", "120C"],
      ["4", "120A"],
      ["5", "120B"]
    ],
    of: 5,
    differs:
      "H.4457 has the board publish this at least every three months. H.5576 says at least once a year. H.5576 names the attorney general's office among those that must refer every such case to the board. H.4457 says only commissions and agencies.",
    values: []
  },
  {
    bill: "H4759",
    version: "S3228",
    sections: [["1", "84"]],
    of: 2,
    differs: "",
    values: []
  },
  {
    bill: "H4764",
    version: "H4615",
    sections: [["", "29"]],
    of: 1,
    differs: "",
    values: []
  },
  {
    bill: "H4764",
    version: "H5576",
    sections: [["", "129G"]],
    of: 1,
    differs: "",
    values: []
  },
  {
    bill: "H5187",
    version: "S3228",
    sections: [[":38", "18:38"]],
    of: 2,
    differs:
      "H.5187 has the committee approve the grants. S.3228 has it only consulted on them.",
    values: []
  },
  {
    bill: "H5560",
    version: "S3228",
    sections: [[":39", "18:38"]],
    of: 3,
    differs:
      "H.5560 has the committee approve the grants. S.3228 has it only consulted on them.",
    values: []
  },
  {
    bill: "H5594",
    version: "S3228",
    sections: [
      ["41", "311"],
      ["47:38", "18:38"]
    ],
    of: 62,
    differs:
      "H.5594 has the committee approve the grants. S.3228 has it only consulted on them.",
    values: []
  },
  {
    bill: "S176",
    version: "S3228",
    sections: [["", "84"]],
    of: 1,
    differs:
      "S.176 sets the zoning payment by the number of new homes expected. S.3228 sets it by a percentage.",
    values: []
  },
  {
    bill: "S232",
    version: "H5576",
    sections: [
      ["1", "120A"],
      ["2", "120B"]
    ],
    of: 2,
    differs:
      "H.5576 has the board certify the courses in advance. S.232 doesn't say so.",
    values: []
  },
  {
    bill: "S238",
    version: "H4615",
    sections: [
      ["1", "36"],
      ["2", "37"],
      ["3", "38"],
      ["4", "39"],
      ["5", "40"],
      ["6", "41"],
      ["7", "42"],
      ["8", "43"],
      ["9", "44"],
      ["10", "45"],
      ["11", "47"],
      ["12", "48"],
      ["13", "49"],
      ["14", "50"],
      ["15", "51"],
      ["16", "54"],
      ["17", "74"]
    ],
    of: 17,
    differs:
      "H.4615 moves the racing dates to December 15, 2027. S.238 said December 15, 2026.",
    values: [["December 31, 2027", "December 31, 2026"]],
    byAi: true
  },
  {
    bill: "S238",
    version: "H4761",
    sections: [
      ["1", "58"],
      ["2", "59"],
      ["3", "60"],
      ["4", "61"],
      ["5", "62"],
      ["6", "63"],
      ["7", "64"],
      ["8", "65"],
      ["9", "66"],
      ["10", "67"],
      ["11", "69"],
      ["12", "70"],
      ["13", "72"],
      ["14", "73"],
      ["15", "74"],
      ["16", "81"],
      ["17", "180"]
    ],
    of: 17,
    differs:
      "H.4761 moves the racing dates to December 15, 2027. S.238 said December 15, 2026.",
    values: [["December 31, 2027", "December 31, 2026"]],
    byAi: true
  },
  {
    bill: "S245",
    version: "H5576",
    sections: [
      ["2", "6A"],
      ["8", "120A"]
    ],
    of: 9,
    differs:
      "S.245 has the board publish this at least every three months. H.5576 says at least once a year.",
    values: []
  },
  {
    bill: "S580",
    version: "S3228",
    sections: [["1", "49"]],
    of: 2,
    differs:
      "S.3228 exempts the payments from state income tax for damage from either mineral. S.580 exempts them only for pyrrhotite.",
    values: []
  },
  {
    bill: "S993",
    version: "S3228",
    sections: [
      ["3", "17"],
      ["4", "58"]
    ],
    of: 15,
    differs:
      "S.993 lets the secretary have somebody else appoint members and name the chair. S.3228 leaves that to the secretary.",
    values: []
  },
  {
    bill: "S1021",
    version: "S3228",
    sections: [["1", "84"]],
    of: 3,
    differs:
      "S.1021 would return the payments to their old amounts within 10 years. Section 84 of S.3228 sets no end date.",
    values: []
  },
  {
    bill: "S1969",
    version: "S3228",
    sections: [
      ["1:5", "139:4"],
      ["1:6", "139:5"],
      ["1:7", "139:6"],
      ["1:8", "139:7"],
      ["1:9", "139:8"],
      ["1:10", "139:9"],
      ["1:11", "139:10"],
      ["1:12", "139:11"],
      ["1:13", "139:12"],
      ["1:14", "139:13"]
    ],
    of: 14,
    differs: "",
    values: [],
    byAi: true
  },
  {
    bill: "S2002",
    version: "S3228",
    sections: [["2", "112:5F"]],
    of: 2,
    differs:
      "S.3228 allows a deduction of up to $25,000 a year, or $50,000 for a couple, and $250,000 in all, from 2028, for buyers who have never owned a home. S.2002 said $5,000, $10,000 and $50,000, from 2026, for buyers who haven't owned one in three years.",
    values: [["January 1, 2028", "January 1, 2026"]]
  },
  {
    bill: "S2089",
    version: "S3228",
    sections: [["2", "112:5F"]],
    of: 2,
    differs:
      "S.3228 allows a deduction of up to $25,000 a year, or $50,000 for a couple, and $250,000 in all, from 2028, for buyers who have never owned a home. S.2089 said $5,000, $10,000 and $50,000, from 2024, for buyers who haven't owned one in three years.",
    values: [["January 1, 2028", "January 1, 2024"]]
  },
  {
    bill: "S2615",
    version: "H4761",
    sections: [["", "53"]],
    of: 1,
    differs: "",
    values: []
  },
  {
    bill: "S2615",
    version: "S2670",
    sections: [["", "44"]],
    of: 1,
    differs: "",
    values: []
  },
  {
    bill: "S2671",
    version: "H5576",
    sections: [
      ["2", "6A"],
      ["8", "120A"]
    ],
    of: 9,
    differs:
      "S.2671 has the board publish this at least every three months. H.5576 says at least once a year.",
    values: []
  },
  {
    bill: "S2827",
    version: "S3228",
    sections: [["1", "84"]],
    of: 3,
    differs:
      "S.2827 lets the state have for-profit developers pay up to half of the $6,000 for each new home. S.3228 doesn't.",
    values: []
  },
  {
    bill: "S2835",
    version: "H5576",
    sections: [
      ["9", "41"],
      ["14", "48"]
    ],
    of: 33,
    differs:
      "S.2835 lets cities and towns set uniform design guidelines. H.5576 doesn't.",
    values: []
  },
  {
    bill: "S2835",
    version: "S3228",
    sections: [
      ["3", "17"],
      ["5", "58"],
      ["8", "63"],
      ["9", "64"],
      ["14", "72"],
      ["21", "76"]
    ],
    of: 33,
    differs:
      "S.2835 lets the secretary have somebody else appoint members and name the chair. S.3228 leaves that to the secretary. S.3228 also exempts permits for commercial conversions from the 100-day deadline to decide. S.2835 exempts only special permits.",
    values: []
  },
  {
    bill: "S2900",
    version: "S3228",
    sections: [["", "109:5Q"]],
    of: 1,
    differs: "",
    values: []
  },
  {
    bill: "S2915",
    version: "S3228",
    sections: [
      ["1", "107"],
      ["2", "108"],
      ["3", "109:5Q"],
      ["4", "110"]
    ],
    of: 4,
    differs: "",
    values: []
  },
  {
    bill: "S2947",
    version: "H5576",
    sections: [["5", "120A"]],
    of: 8,
    differs:
      "S.2947 requires the 4 hours to be on fair housing law. H.5576 also counts classes on diversity and inclusion in real estate.",
    values: []
  },
  {
    bill: "S2959",
    version: "H5576",
    sections: [
      ["7", "120A"],
      ["26", "120D"],
      ["27", "120E"],
      ["28", "120F"],
      ["29", "120G"],
      ["30", "120H"]
    ],
    of: 30,
    differs:
      "S.2959 requires the 4 hours to be on fair housing law. H.5576 also counts classes on diversity and inclusion in real estate.",
    values: []
  },
  {
    bill: "S3022",
    version: "S3228",
    sections: [[":38", "18:38"]],
    of: 2,
    differs:
      "S.3022 has the committee approve the grants. S.3228 has it only consulted on them.",
    values: []
  }
]

/** What people said of them (scripts/omnibus/194/people.txt). */
export const checks: readonly Check[] = []
