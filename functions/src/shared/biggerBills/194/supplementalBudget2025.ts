import type { BiggerBill } from "../types"

/**
 * The supplemental budget for fiscal year 2025, chapter 73 of the Acts of
 * 2025, for five proposals: the test that the steps work on a bill that ended.
 *
 * The places and passages are the comparison's (scripts/bigger-bills); the
 * summaries are AI's, from the texts. Nobody has checked a match yet: a
 * person's answer goes in its places' `checked`. docs/bigger-bills.md
 */
export const supplementalBudget2025: BiggerBill = {
  court: 194,
  key: "budget-2025-supplemental",
  name: "supplemental budget for fiscal year 2025",
  versions: [
    {
      branch: "House",
      bill: "H4615"
    },
    {
      branch: "Senate",
      bill: "S2670"
    }
  ],
  final: "H4761",
  compared: "2026-12-29",
  matches: [
    {
      number: 23,
      proposal: "H341",
      summarizes: "H341",
      asBill:
        "Would let horse racing tracks go on showing and taking bets on races run elsewhere until December 15, 2027. The law allowing it was to end in December 2025.",
      inBigger: {
        House: "The same, to the same date."
      },
      places: [
        {
          kind: "shares",
          bill: "H341",
          section: "17",
          version: "H4615",
          bigSection: "74",
          law: null,
          passage:
            "and simulcast wagering pursuant to said chapter 128C in calendar year 2025 shall remain licensed as a running horse racing meeting licensee and shall remain authorized to conduct simulcast wagering pursuant to said chapter 128C until December 15, 2027; provided, however, that the days between January 1, 2025 and December 31, 2027 shall be dark days pursuant to said chapter 128C and the licensee shall be precluded from conducting live racing during that period unless it applies for and is granted a supplemental live racing license pursuant to said chapter 128A; provided further, that the licensee shall not simulcast or accept a wager on greyhound dog racing on or after August 10, 2023 pursuant to section 9 of",
          final: {
            bill: "H4761",
            section: "180",
            result: "same"
          },
          checked: null
        }
      ]
    },
    {
      number: 24,
      proposal: "S238",
      summarizes: "S238",
      asBill:
        "Would let horse racing tracks go on showing and taking bets on races run elsewhere until December 15, 2026. The law allowing it was to end in December 2025.",
      inBigger: {
        House: "The same, for one more year: until December 15, 2027."
      },
      places: [
        {
          kind: "shares",
          bill: "S238",
          section: "17",
          version: "H4615",
          bigSection: "74",
          law: null,
          passage:
            "have racing associations that do not require approval in compliance with the Interstate Horse Racing Act of 1978, 15 U.S.C. 3004(a)(1)(A) shall require the approval of the New England Horsemen’s Benevolent & Protective Association prior to being simulcast to a racing meeting licensee within the commonwealth; and provided further, that if the association agrees to approve the simulcast for 1 racing meeting licensee, it shall approve the simulcast for all otherwise eligible racing meeting licensees",
          final: {
            bill: "H4761",
            section: "180",
            result: "same"
          },
          checked: null
        }
      ]
    },
    {
      number: 25,
      proposal: "H3418",
      summarizes: "H3418",
      asBill:
        "Would let the state give Framingham land on Concord Street that it bought for a courthouse, once a new justice center opens.",
      inBigger: {
        Senate: "The same, nearly word for word."
      },
      places: [
        {
          kind: "shares",
          bill: "H3418",
          section: "1",
          version: "S2670",
          bigSection: "135",
          law: null,
          passage:
            "district registry of deeds in book 7816, page 107 and book 9859, page 328. The parcels shall be conveyed by deed without warranties or representations by the commonwealth and without restrictions on use or future conveyance by the city. The conveyance shall be subject to such additional conditions and restrictions as the commissioner",
          final: {
            bill: "H4761",
            section: "186",
            result: "same"
          },
          checked: null
        }
      ]
    },
    {
      number: 26,
      proposal: "H3957",
      summarizes: "H3957",
      asBill:
        "Would create a state fund that can only be spent on running the Western Massachusetts Hospital.",
      inBigger: {
        House: "The same fund. It adds that the fund may not run a deficit."
      },
      places: [
        {
          kind: "shares",
          bill: "H3957",
          section: "",
          version: "H4615",
          bigSection: "15A",
          law: null,
          passage:
            "There shall be credited to the fund: (i) appropriations or other money authorized or transferred by the general court and specifically designated to be credited to the fund; (ii) funds from public and private sources, including, but not limited to, gifts, grants and donations; and (iii) any interest earned on",
          final: {
            bill: "H4761",
            section: "19",
            result: "same"
          },
          checked: null
        }
      ]
    },
    {
      number: 27,
      proposal: "H4764",
      summarizes: "H4764",
      asBill:
        "Would hold a company that takes over a brand of alcohol to the duties its earlier owner had toward the wholesalers who sold it.",
      inBigger: {
        House: "The same, nearly word for word."
      },
      places: [
        {
          kind: "shares",
          bill: "H4764",
          section: "",
          version: "H4615",
          bigSection: "29",
          law: null,
          passage:
            "successor supplier” shall mean any person or entity who directly or indirectly acquires the right or obligation to sell an item with a brand name to a wholesaler licensed in the commonwealth. A successor supplier shall acquire such rights or obligations subject to",
          final: {
            bill: "H4761",
            section: null,
            result: "leftOut"
          },
          checked: null
        }
      ]
    }
  ],
  lookedAt: [
    {
      number: 28,
      proposal: "H934",
      version: "S2670",
      bigSection: "50",
      why: "They share 106 words, all of them the usual way of setting up a state fund. The funds are for different things: fish and wildlife, and woodlands in northwest Massachusetts."
    }
  ],
  issues: {
    economy: {
      whole: false,
      changes: [
        {
          title: "Betting on horse races",
          House: {
            sections: ["74"],
            says: "Lets a horse racing track in Suffolk County go on taking bets on races run elsewhere until December 15, 2027."
          },
          final: {
            sections: ["180"],
            says: "The same."
          }
        }
      ]
    },
    "state-government": {
      whole: false,
      changes: [
        {
          title: "Land in Framingham",
          Senate: {
            sections: ["135"],
            says: "Lets the state give Framingham land on Concord Street, once a new justice center opens."
          },
          final: {
            sections: ["186"],
            says: "The same."
          }
        }
      ]
    },
    "public-health": {
      whole: false,
      changes: [
        {
          title: "The Western Massachusetts Hospital",
          House: {
            sections: ["15A"],
            says: "Creates a state fund that can only be spent on running the hospital."
          },
          final: {
            sections: ["19"],
            says: "The same. This section also creates a fund for college students' financial aid."
          }
        }
      ]
    },
    consumers: {
      whole: false,
      changes: [
        {
          title: "Companies that take over a brand of alcohol",
          House: {
            sections: ["29"],
            says: "Holds a company that takes over a brand of alcohol to the duties its earlier owner had toward the wholesalers who sold it."
          }
        }
      ]
    }
  }
}
