import type { ThreadBill } from "../../functions/src/shared"

/**
 * The five laws of the 194th session that came out of a conference committee
 * by September 2026, as the Legislature's record has them: for each, the
 * hearings that heard its bills, and those bills with the ones they led to.
 * Of each history, the lines that name another bill or move the bill on.
 * `id` is the conference in conferences/194.
 */
const bill = (
  id: string,
  title: string,
  lastDate: string,
  lines: [string, string][]
): ThreadBill => ({
  id,
  title,
  lastDate,
  branches: lines.map(([branch]) => branch),
  actions: lines.map(([, action]) => action)
})

export const LAWS_FROM_CONFERENCE: {
  id: string
  hearings: string[][]
  bills: ThreadBill[]
}[] = [
  {
    id: "cannabis-laws",
    hearings: [["H170"], ["H158", "S99", "H171", "S75"]],
    bills: [
      bill(
        "H170",
        "An Act addressing public health risks related to cannabis products",
        "2025-05-29",
        [["House", "Accompanied a new draft, see H4160"]]
      ),
      bill("H158", "An Act for cannabis market modernization", "2025-05-29", [
        ["House", "Accompanied a new draft, see H4160"]
      ]),
      bill("S99", "An Act for cannabis market modernization", "2025-12-29", [
        [
          "Senate",
          "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
        ]
      ]),
      bill(
        "H171",
        "An Act to modernize the cannabis regulatory environment",
        "2025-05-29",
        [["House", "Accompanied a new draft, see H4160"]]
      ),
      bill(
        "S75",
        "An Act to modernize the cannabis regulatory environment",
        "2025-12-29",
        [
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
          ]
        ]
      ),
      bill(
        "H4160",
        "An Act modernizing the commonwealth's cannabis laws",
        "2025-06-04",
        [
          [
            "House",
            "New draft of H143, H146, H148, H149, H155, H156, H158, H160, H162, H163, H168, H169, H170, H171, H173, H174, H179, H182, H183, H192 and H194"
          ],
          [
            "House",
            "Bill reported favorably by committee and referred to the committee on House Ways and Means"
          ],
          [
            "House",
            "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H4187"
          ],
          ["House", "New draft substituted, see H4187"]
        ]
      ),
      bill(
        "H4187",
        "An Act modernizing the commonwealth’s cannabis laws",
        "2025-06-04",
        [
          ["House", "Pending new draft of H4160"],
          ["House", "New draft of H4160"],
          ["House", "Published as amended, see H4206"]
        ]
      ),
      bill(
        "H4206",
        "An Act modernizing the commonwealth’s cannabis laws",
        "2026-04-06",
        [
          [
            "House",
            "Passed to be engrossed - 153 YEAS to 0 NAYS (See YEA and NAY No. 55)"
          ],
          ["House", "H4187, published as amended"],
          [
            "Senate",
            "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S2722"
          ],
          [
            "Senate",
            "Amended by striking out all after the enacting clause and inserting in place thereof the text of S2722"
          ],
          ["Senate", "Reprinted, as amended, see S2749"],
          [
            "Senate",
            "Passed to be engrossed -- see Roll Call #116 (Yeas 30 to Nays 7)"
          ],
          [
            "House",
            "Committee of conference appointed - (Donahue-Gonzalez-Soter)"
          ],
          [
            "Senate",
            "Committee of conference appointed (Gomez-Comerford-Durant), in concurrence"
          ],
          ["House", "Reported by H5350"]
        ]
      ),
      bill(
        "S2722",
        "An Act modernizing the commonwealth’s cannabis laws",
        "2025-11-19",
        [
          ["Senate", "Recommended new text for H4206"],
          ["Senate", "Reprinted, as amended, see S2749"],
          ["Senate", "Substituted, as amended for H4206"],
          ["Senate", "See H4206"]
        ]
      ),
      bill(
        "S2749",
        "An Act modernizing the commonwealth’s cannabis laws",
        "2025-11-19",
        [
          ["Senate", "Text of S2722, reprinted as amended"],
          ["Senate", "See H4206"]
        ]
      ),
      bill(
        "H5350",
        "An Act modernizing the commonwealth’s cannabis laws",
        "2026-04-19",
        [
          ["House", "Reported on H4206"],
          ["Senate", "Laid before the Governor"],
          [
            "Executive",
            "Signed by the Governor, Chapter 65 of the Acts of 2026"
          ]
        ]
      )
    ]
  },
  {
    id: "early-literacy",
    hearings: [["H698"]],
    bills: [
      bill(
        "H698",
        "An Act to promote high-quality early literacy instruction and improve student outcomes",
        "2025-10-20",
        [["House", "Accompanied a new draft, see H4642"]]
      ),
      bill(
        "H4642",
        "An Act relative to teacher preparation and student literacy",
        "2025-10-29",
        [
          ["House", "New draft of H669 and H698"],
          [
            "House",
            "Bill reported favorably by committee and referred to the committee on House Ways and Means"
          ],
          [
            "House",
            "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H4672"
          ],
          ["House", "New draft substituted, see H4672"]
        ]
      ),
      bill(
        "H4672",
        "An Act relative to teacher preparation and student literacy.",
        "2025-10-29",
        [
          ["House", "Pending new draft of H4642"],
          ["House", "New draft of H4642"],
          ["House", "Published as amended, see H4683"]
        ]
      ),
      bill(
        "H4683",
        "An Act relative to teacher preparation and student literacy",
        "2026-06-17",
        [
          ["House", "H4672, published as amended"],
          [
            "House",
            "Passed to be engrossed - 155 YEAS to 0 NAYS (See YEA and NAY No. 104)"
          ],
          ["Senate", "Also based on S2855"],
          [
            "Senate",
            "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S2924"
          ],
          [
            "Senate",
            "Amended by striking out all after the enacting clause and inserting in place thereof the text of S2924"
          ],
          ["Senate", "Reprinted, as amended, see S2940"],
          [
            "Senate",
            "Passed to be engrossed -see Roll Call #131 (Yeas 38 to Nays 0)"
          ],
          [
            "House",
            "Committee of conference appointed - (Gordon-Cataldo-Marsi)"
          ],
          [
            "Senate",
            "Committee of conference appointed (DiDomenico-Lewis-O'Connor), in concurrence"
          ],
          ["House", "Reported by H5511"]
        ]
      ),
      bill(
        "S2924",
        "An Act relative to teacher preparation and student literacy",
        "2026-01-29",
        [
          ["Senate", "Recommended new text for H4683"],
          ["Senate", "Reprinted, as amended, see S2940"],
          ["Senate", "Substituted, as amended, for H4683"],
          ["Senate", "See H4683"]
        ]
      ),
      bill(
        "S2940",
        "An Act relative to teacher preparation and student literacy",
        "2026-01-29",
        [
          ["Senate", "Text of S2924, reprinted as amended"],
          ["Senate", "See H4683"]
        ]
      ),
      bill(
        "H5511",
        "An Act relative to teacher preparation and student literacy",
        "2026-06-26",
        [
          ["House", "Reported on H4683"],
          ["Senate", "Laid before the Governor"],
          [
            "Executive",
            "Signed by the Governor, Chapter 113 of the Acts of 2026"
          ]
        ]
      )
    ]
  },
  {
    id: "protect-act",
    hearings: [["S2665"], ["H1954", "H1588", "S1122", "S1127"]],
    bills: [
      bill(
        "S2665",
        "An Act to notify employees of an I-9 audit",
        "2026-04-30",
        [
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
          ],
          ["Senate", "Accompanied H5316"]
        ]
      ),
      bill(
        "H1954",
        "An Act ensuring access to equitable representation in immigration proceedings",
        "2026-02-25",
        []
      ),
      bill(
        "H1588",
        "An Act relative to immigration detention and collaboration agreements",
        "2026-02-25",
        []
      ),
      bill(
        "S1122",
        "An Act relative to immigration detention and collaboration agreements",
        "2026-04-30",
        [
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
          ],
          ["Senate", "Accompanied H5316"]
        ]
      ),
      bill(
        "S1127",
        "An Act ensuring access to equitable representation in immigration proceedings",
        "2026-04-30",
        [
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
          ],
          ["Senate", "Accompanied H5316"]
        ]
      ),
      bill(
        "H5158",
        'An Act promoting rule of law, oversight, trust, and equal constitutional treatment ("The PROTECT Act")',
        "2026-03-23",
        [["House", "Accompanied a new draft, see H5293"]]
      ),
      bill(
        "H5293",
        'An Act promoting rule of law, oversight, trust, and equal constitutional treatment ("The PROTECT Act")',
        "2026-03-25",
        [
          ["House", "New draft of H5158"],
          [
            "House",
            "Bill reported favorably by committee and referred to the committee on House Ways and Means"
          ],
          [
            "House",
            "Committee recommended ought to pass with an amendment, substituting therefor a bill, see H5305"
          ],
          ["House", "New draft substituted, see H5305"]
        ]
      ),
      bill(
        "H5305",
        "An Act promoting rule of law, oversight, trust and equal constitutional treatment",
        "2026-03-25",
        [
          ["House", "Pending new draft of H5293"],
          ["House", "New draft of H5293"],
          ["House", "Published as amended, see H5316"]
        ]
      ),
      bill(
        "H5316",
        "An Act promoting rule of law, oversight, trust and equal constitutional treatment",
        "2026-07-29",
        [
          ["House", "H5305, published as amended"],
          [
            "House",
            "Passed to be engrossed - 134 YEAS to 21 NAYS (See YEA and NAY No. 150)"
          ],
          ["Senate", "Also based on S1059, S1122, S1127 and S2665"],
          [
            "Senate",
            "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S3072"
          ],
          [
            "Senate",
            "Amended by striking out all after the enacting clause and inserting in place thereof the text of S3072"
          ],
          ["Senate", "Reprinted, as amended, see S3086"],
          [
            "Senate",
            "Passed to be engrossed -see Roll Call #158 (Yeas 37 to Nays 3)"
          ],
          [
            "House",
            "Committee of conference appointed - (Cahill-Vargas-Vaughn)"
          ],
          [
            "Senate",
            "Committee of conference appointed (Friedman-Payano-Fattman), in concurrence"
          ],
          ["House", "Reported by H5620"]
        ]
      ),
      bill(
        "S3072",
        "An Act promoting rule of law, oversight, trust and equal constitutional treatment",
        "2026-05-07",
        [
          ["Senate", "Recommended new text for H5316"],
          ["Senate", "Reprinted, as amended, see S3086"],
          ["Senate", "Substituted, as amended, for H5316"],
          ["Senate", "See H5316"]
        ]
      ),
      bill(
        "S3086",
        "An Act promoting rule of law, oversight, trust and equal constitutional treatment",
        "2026-05-07",
        [
          ["Senate", "Text of S3072, reprinted as amended"],
          ["Senate", "See H5316"]
        ]
      ),
      bill(
        "H5620",
        "An Act promoting rule of law, oversight, trust and equal constitutional treatment",
        "2026-08-05",
        [
          ["House", "Reported on H5316"],
          ["Senate", "Enacted and laid before the Governor"],
          [
            "Executive",
            "Signed by the Governor, Chapter 163 of the Acts of 2026"
          ]
        ]
      )
    ]
  },
  {
    id: "child-welfare",
    hearings: [["S2585"], ["H8", "S125"]],
    bills: [
      bill(
        "S2585",
        "An Act establishing compliance with federal education reporting requirements for out of home placement students",
        "2025-11-03",
        [["Senate", "Accompanied a new draft, see S2659"]]
      ),
      bill(
        "H8",
        "An Act creating an electronic backpack for foster children’s educational records",
        "2026-03-09",
        [["House", "Accompanied a study order, see H4918"]]
      ),
      bill(
        "S125",
        "An Act creating an electronic backpack for foster children’s educational records",
        "2025-11-03",
        [["Senate", "Accompanied a new draft, see S2659"]]
      ),
      bill(
        "H4416",
        "An Act enhancing child welfare protections",
        "2025-10-22",
        [
          ["House", "New draft of H227 and H262"],
          [
            "House",
            "Bill reported favorably by committee and referred to the committee on House Ways and Means"
          ],
          [
            "House",
            "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H4644"
          ],
          ["House", "New draft substituted, see H4644"]
        ]
      ),
      bill(
        "H4644",
        "An Act enhancing child welfare protections",
        "2025-10-22",
        [
          ["House", "Pending new draft of H4416"],
          ["House", "New draft of H4416"],
          ["House", "Published as amended, see H4646"]
        ]
      ),
      bill(
        "H4646",
        "An Act enhancing child welfare protections",
        "2026-07-30",
        [
          ["House", "H4644, published as amended"],
          [
            "House",
            "Passed to be engrossed - 159 YEAS to 1 NAYS (See YEA and NAY No. 96)"
          ],
          ["Senate", "Also based on S2659"],
          [
            "Senate",
            "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S3111"
          ],
          [
            "Senate",
            "Amended by striking out all after the enacting clause and inserting in place thereof the text of S3111"
          ],
          ["Senate", "Reprinted, as amended, see S3121"],
          [
            "Senate",
            "Passed to be engrossed -- see Roll Call #192 (Yeas 39 to Nays 0)"
          ],
          [
            "House",
            "Committee of conference appointed - (Livingstone-Garcia-Sullivan-Almeida)"
          ],
          [
            "Senate",
            "Committee of conference appointed (Comerford-Kennedy-O'Connor), in concurrence"
          ],
          ["House", "Reported by H5629"]
        ]
      ),
      bill(
        "S2659",
        "An Act enhancing child welfare protections",
        "2026-06-04",
        [
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Rules of the two branches, acting concurrently"
          ],
          ["Senate", "Accompanied H4646"]
        ]
      ),
      bill(
        "S3111",
        "An Act enhancing child welfare protections",
        "2026-06-11",
        [
          ["Senate", "Recommended new text for H4646"],
          ["Senate", "Reprinted, as amended, see S3121"],
          ["Senate", "Substituted, as amended, for H4646"],
          ["Senate", "See H4646"]
        ]
      ),
      bill(
        "S3121",
        "An Act enhancing child welfare protections",
        "2026-06-11",
        [
          ["Senate", "Text of S3111, reprinted as amended"],
          ["Senate", "See H4646"]
        ]
      ),
      bill(
        "H5629",
        "An Act enhancing child welfare protections",
        "2026-08-06",
        [
          ["House", "Reported on H4646"],
          ["Senate", "Enacted and laid before the Governor"],
          [
            "Executive",
            "Signed by the Governor, Chapter 179 of the Acts of 2026"
          ]
        ]
      )
    ]
  },
  {
    id: "home-care",
    hearings: [
      ["H789", "S470"],
      ["H792", "S476"]
    ],
    bills: [
      bill("H789", "An Act to improve Massachusetts home care", "2025-07-28", [
        ["House", "Accompanied a new draft, see H4306"]
      ]),
      bill("S470", "An Act to improve Massachusetts home care", "2025-07-21", [
        ["Senate", "Accompanied a new draft, see S2555"]
      ]),
      bill(
        "H792",
        "An Act establishing a special commission on a statewide long-term services and supports benefit program",
        "2025-10-02",
        [["House", "Accompanied a new draft, see H4559"]]
      ),
      bill(
        "S476",
        "An Act establishing a special commission on a statewide long-term services and supports benefit program",
        "2025-10-16",
        [["Senate", "Accompanied a new draft, see S2645"]]
      ),
      bill("H4306", "An Act to improve Massachusetts home care", "2025-11-05", [
        ["House", "New draft of H789"],
        [
          "House",
          "Bill reported favorably by committee and referred to the committee on House Ways and Means"
        ],
        [
          "House",
          "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H4706"
        ],
        ["House", "New draft substituted, see H4706"]
      ]),
      bill(
        "H4559",
        "An Act establishing a special commission on a statewide long-term services and supports benefit program",
        "2025-10-30",
        [
          ["House", "New draft of H792"],
          [
            "House",
            "Bill reported favorably by committee and referred to the committee on Rules of the two branches, acting concurrently"
          ]
        ]
      ),
      bill("H4706", "An Act to improve Massachusetts home care", "2026-07-30", [
        ["House", "Pending new draft of H4306"],
        ["House", "New draft of H4306"],
        [
          "House",
          "Passed to be engrossed - 153 YEAS to 1 NAYS (See YEA and NAY No. 107)"
        ],
        ["Senate", "Also based on S2645"],
        [
          "Senate",
          "Committee recommended ought to pass with an amendment striking out all after the enacting clause and inserting in place thereof the text of S3170"
        ],
        [
          "Senate",
          "Amended by striking out all after the enacting clause and inserting in place thereof the text of S3170"
        ],
        ["Senate", "Reprinted, as amended, see S3183"],
        ["Senate", "Passed to be engrossed"],
        [
          "House",
          "Committee of conference appointed - (Stanley-F. Moran-DeCoste)"
        ],
        [
          "Senate",
          "Committee of conference appointed (Brownsberger-Jehlen-Fattman), in concurrence"
        ],
        ["House", "Reported by H5627"]
      ]),
      bill(
        "S2555",
        "An Act to improve Massachusetts home care.",
        "2025-12-18",
        [
          ["Senate", "New draft of S470"],
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Health Care Financing"
          ]
        ]
      ),
      bill(
        "S2645",
        "An Act establishing a special commission on a statewide long-term services and supports benefit program",
        "2026-07-09",
        [
          ["Senate", "New draft of S476"],
          [
            "Senate",
            "Bill reported favorably by committee and referred to the committee on Rules of the two branches, acting concurrently"
          ],
          ["Senate", "Accompanied H4706"]
        ]
      ),
      bill("S3170", "An Act to improve Massachusetts home care", "2026-07-16", [
        ["Senate", "Recommended new text for H4706"],
        ["Senate", "Reprinted, as amended, see S3183"],
        ["Senate", "Substituted, as amended, for H4706"],
        ["Senate", "See H4706"]
      ]),
      bill("S3183", "An Act to improve Massachusetts home care", "2026-07-16", [
        ["Senate", "See H4706"],
        ["Senate", "Text of S3170, reprinted as amended"]
      ]),
      bill("H5627", "An Act to improve Massachusetts home care", "2026-08-06", [
        ["House", "Reported on H4706"],
        ["Senate", "Enacted and laid before the Governor"],
        ["Executive", "Signed by the Governor, Chapter 180 of the Acts of 2026"]
      ])
    ]
  }
]
