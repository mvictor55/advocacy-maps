import type { ThreadBill } from "../lineage"

/**
 * Bills of the 2025-2026 session as the Legislature's record has them, with the
 * lines of their histories that say where each went: every case somebody
 * checked for the rules in this folder.
 */
type Line = [date: string, branch: string, action: string]
const RECORD: [id: string, title: string, proposal: string, lines: Line[]][] = [
  [
    "H666",
    "An Act promoting safe technology use and distraction-free education for youth",
    "H666 S335",
    [
      [
        "2025-06-06",
        "Joint",
        "Hearing scheduled for 06/17/2025 from 01:00 PM-05:00 PM in B-2"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4745"]
    ]
  ],
  [
    "S335",
    "An Act promoting safe technology use and distraction-free education for youth",
    "H666 S335",
    [
      [
        "2025-06-06",
        "Joint",
        "Hearing scheduled for 06/17/2025 from 01:00 PM-05:00 PM in B-2"
      ],
      ["2025-07-10", "Senate", "Accompanied a new draft, see S2549"]
    ]
  ],
  [
    "S2549",
    "An Act to promote student learning and mental health",
    "S2549",
    [
      ["2025-07-10", "Senate", "Reported from the committee on Education"],
      [
        "2025-07-10",
        "Senate",
        "New draft of S323, S333, S335, S381, S424, S461 and S463"
      ],
      [
        "2025-07-10",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ],
      [
        "2025-07-24",
        "Senate",
        "Committee recommended ought to pass with an amendment, substituting a new draft, see S2561"
      ],
      ["2025-07-31", "Senate", "New draft substituted, see S2561"]
    ]
  ],
  [
    "S2561",
    "An Act to promote student learning and mental health",
    "S2561",
    [
      [
        "2025-07-24",
        "Senate",
        "Reported from the committee on Senate Ways and Means"
      ],
      ["2025-07-24", "Senate", "Recommended new draft for S2549"],
      ["2025-07-31", "Senate", "Substituted, as amended, for S2549"],
      ["2025-07-31", "Senate", "Reprinted, as amended, see S2581"]
    ]
  ],
  [
    "S2581",
    "An Act to promote student learning and mental health",
    "S2581",
    [
      ["2025-07-31", "Senate", "S2561, reprinted as amended"],
      [
        "2025-07-31",
        "Senate",
        "Passed to be engrossed -see Roll Call #66 (Yeas 38 to Nays 2)"
      ],
      [
        "2026-04-08",
        "House",
        "Committee recommended ought to pass with an amendment, striking out all after the enacting clause and inserting the text of H5349, and referred to the committee on House Steering, Policy and Scheduling"
      ],
      [
        "2026-04-08",
        "House",
        "Committee reported that the matter be placed in the Orders of the Day for the next sitting with the amendment pending"
      ],
      [
        "2026-04-08",
        "House",
        "Read second, amended (as recommended by the committee on House Ways and Means)"
      ],
      ["2026-04-08", "House", "Consolidated amendment B pending"],
      ["2026-04-08", "House", "For the text of House amendments, see H5366"],
      [
        "2026-04-08",
        "House",
        "Passed to be engrossed - 129 YEAS to 25 NAYS (See YEA and NAY No. 156)"
      ],
      [
        "2026-05-07",
        "Senate",
        "Committee of conference appointed (Crighton-Rodrigues-Durant)"
      ],
      [
        "2026-05-20",
        "House",
        "Committee of conference appointed - (Peisch-F. Moran-Vieira), in concurrence"
      ]
    ]
  ],
  [
    "S3315",
    "An Act to promote student learning and mental health",
    "S3315",
    [
      ["2026-12-10", "Senate", "Reported from the committee of conference"],
      ["2026-12-10", "Senate", "Reported on S2581"],
      [
        "2026-12-10",
        "Senate",
        "Committee of conference report accepted -see Roll Call #242 (Yeas 40 to Nays 0)"
      ],
      [
        "2026-12-10",
        "House",
        "Committee reported that the matter be placed in the Orders of the Day for the next sitting, the question being on acceptance"
      ],
      [
        "2026-12-10",
        "House",
        "Committee of conference report accepted, in concurrence - 137 YEAS to 0 NAYS (See YEA and NAY No. 278)"
      ],
      [
        "2026-12-10",
        "House",
        "Enacted - 136 YEAS to 0 NAYS (See YEA and NAY No. 279)"
      ],
      ["2026-12-10", "Senate", "Enacted and laid before the Governor"]
    ]
  ],
  [
    "H4745",
    "An Act promoting safe technology use and distraction-free education for youth",
    "H4745",
    [
      ["2025-11-17", "House", "Reported from the committee on Education"],
      [
        "2025-11-17",
        "House",
        "New draft of H549, H574, H666, H696, H715 and H720"
      ],
      [
        "2025-11-17",
        "House",
        "Bill reported favorably by committee and referred to the committee on House Ways and Means"
      ]
    ]
  ],
  [
    "H78",
    "An Act establishing the Massachusetts consumer data privacy act",
    "H78",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "H80",
    "An Act establishing the Comprehensive Massachusetts Consumer Data Privacy Act",
    "H80 S33",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "S33",
    "An Act establishing the Comprehensive Massachusetts Consumer Data Privacy Act",
    "H80 S33",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied a new draft, see S2516"]
    ]
  ],
  [
    "H86",
    "An Act to protect location privacy",
    "H86 S197",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "S197",
    "An Act to protect safety and privacy by stopping the sale of location data",
    "H86 S197",
    [
      [
        "2025-03-31",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      [
        "2025-05-12",
        "Senate",
        "Bill reported favorably by committee as changed and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "H96",
    "An Act to provide accountability in the use of biometric recognition technology and comprehensive enforcement",
    "H96 S36",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "S36",
    "An Act to provide accountability in the use of biometric recognition technology and comprehensive enforcement",
    "H96 S36",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied S43"]
    ]
  ],
  [
    "S43",
    "An Act to protect personal biometric data",
    "S43",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied by S36"],
      [
        "2025-05-12",
        "Senate",
        "Bill reported favorably by committee as changed and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "H103",
    "An Act to establish the Massachusetts neural data privacy protection act",
    "H103",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "H104",
    "An Act establishing the Massachusetts Data Privacy Act",
    "H104 S29 S45",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-11-17", "House", "Accompanied a new draft, see H4746"]
    ]
  ],
  [
    "S29",
    "An Act to establish the Massachusetts Data Privacy Act",
    "H104 S29 S45",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied a new draft, see S2516"]
    ]
  ],
  [
    "S45",
    "An Act establishing the Massachusetts Data Privacy Act",
    "H104 S29 S45",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied a new draft, see S2516"]
    ]
  ],
  [
    "H4746",
    "An Act establishing the Massachusetts consumer data privacy act",
    "H4746",
    [
      [
        "2025-11-17",
        "House",
        "Reported from the committee on Advanced Information Technology, the Internet and Cybersecurity"
      ],
      ["2025-11-17", "House", "New draft of H78, H80, H86, H96, H103 and H104"],
      [
        "2025-11-17",
        "House",
        "Bill reported favorably by committee and referred to the committee on House Ways and Means"
      ]
    ]
  ],
  [
    "S2516",
    "An Act establishing the Massachusetts data privacy act",
    "S2516",
    [
      [
        "2025-05-12",
        "Senate",
        "Reported from the committee on Advanced Information Technology, the Internet and Cybersecurity"
      ],
      ["2025-05-12", "Senate", "New draft of S29, S33 and S45"],
      [
        "2025-05-12",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ],
      [
        "2025-09-18",
        "Senate",
        "Committee recommended ought to pass with an amendment, substituting a new draft, see S2608"
      ],
      ["2025-09-25", "Senate", "New draft substituted, see S2608"]
    ]
  ],
  [
    "S39",
    "An Act protecting sensitive personal information from breaches and other cybersecurity incidents",
    "S39",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied S49"]
    ]
  ],
  [
    "S49",
    "An Act relative to cybersecurity and artificial intelligence",
    "S49",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied by S39"],
      [
        "2025-05-12",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "H99",
    "An Act relative to surveillance pricing in grocery stores",
    "H99 S47",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      [
        "2025-07-21",
        "House",
        "Bill reported favorably by committee and referred to the committee on House Steering, Policy and Scheduling"
      ],
      [
        "2025-08-18",
        "House",
        "Committee reported that the matter be placed in the Orders of the Day for the next sitting"
      ]
    ]
  ],
  [
    "S47",
    "An Act relative to surveillance pricing in grocery stores",
    "H99 S47",
    [
      [
        "2025-03-24",
        "Joint",
        "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-1"
      ],
      ["2025-05-12", "Senate", "Accompanied a new draft, see S2515"]
    ]
  ],
  [
    "S2515",
    "An Act relative to surveillance pricing in grocery stores",
    "S2515",
    [
      [
        "2025-05-12",
        "Senate",
        "Reported from the committee on Advanced Information Technology, the Internet and Cybersecurity"
      ],
      ["2025-05-12", "Senate", "New draft of S47"],
      [
        "2025-05-12",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "S2347",
    "An Act relative to transportation safety",
    "S2347",
    [
      [
        "2025-06-27",
        "Joint",
        "Hearing scheduled for 07/08/2025 from 11:00 AM-01:00 PM in A-1"
      ],
      ["2026-07-06", "Senate", "Accompanied a new draft, see S3168"]
    ]
  ],
  [
    "S2373",
    "An Act relative to class 3 electric bicycles",
    "H3758 S2373",
    [
      [
        "2025-06-16",
        "Joint",
        "Hearing scheduled for 06/24/2025 from 01:00 PM-05:00 PM in B-2"
      ],
      ["2026-07-06", "Senate", "Accompanied a new draft, see S3168"]
    ]
  ],
  [
    "S2432",
    "Resolve establishing a special commission to protect pedestrians through moped law enforcement",
    "S2432",
    [
      [
        "2025-06-16",
        "Joint",
        "Hearing scheduled for 06/24/2025 from 01:00 PM-05:00 PM in B-2"
      ],
      ["2026-07-06", "Senate", "Accompanied a new draft, see S3168"]
    ]
  ],
  [
    "H3758",
    "An Act relative to class 3 electric bicycles",
    "H3758 S2373",
    [
      [
        "2025-06-16",
        "Joint",
        "Hearing scheduled for 06/24/2025 from 01:00 PM-05:00 PM in B-2"
      ]
    ]
  ],
  [
    "S3168",
    "An Act to enhance the safe use of micromobility devices",
    "S3168",
    [
      ["2026-07-06", "Senate", "Reported from the committee on Transportation"],
      ["2026-07-06", "Senate", "New draft of S2347, S2373 and S2432"],
      [
        "2026-07-06",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "H1744",
    "An Act to prevent child labor exploitation and trafficking",
    "H1744 S1196",
    [
      [
        "2025-06-05",
        "Joint",
        "Hearing scheduled for 06/10/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "",
        "House",
        "Reported by committee to Clerk’s Office for processing, will accompany a study order"
      ],
      [
        "2026-03-26",
        "House",
        "Accompanied a study order, see H5281 (under House Rule 27)"
      ]
    ]
  ],
  [
    "S1196",
    "An Act to prevent child labor exploitation and trafficking",
    "H1744 S1196",
    [
      [
        "2025-06-05",
        "Joint",
        "Hearing scheduled for 06/10/2025 from 01:00 PM-05:00 PM in A-2"
      ],
      [
        "2026-03-09",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ]
    ]
  ],
  [
    "S3092",
    "An Act authorizing the city of Newton to issue pension obligation bonds or notes",
    "S3092",
    [
      [
        "2026-06-11",
        "Joint",
        "Hearing scheduled for 06/23/2026 from 01:00 PM-03:00 PM in A-1"
      ],
      [
        "2026-07-13",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Rules"
      ],
      [
        "2026-07-31",
        "Senate",
        "Committee reported that the matter be placed in the Orders of the Day for the next session"
      ],
      ["2026-08-06", "Senate", "New draft substituted (Creem), see S3249"]
    ]
  ],
  [
    "S3094",
    "An Act authorizing the town of Foxborough to grant three additional licenses for the sale of all alcoholic beverages to be drunk on the premises",
    "S3094",
    [
      [
        "2026-06-11",
        "Joint",
        "Hearing scheduled for 06/23/2026 from 10:00 AM-01:00 PM in B-1"
      ],
      [
        "2026-07-22",
        "Senate",
        "Bill reported favorably by committee and placed in the Orders of the Day for the next session"
      ],
      ["2026-08-27", "Senate", "New draft substituted (Feeney), see S3266"]
    ]
  ],
  [
    "S3249",
    "An Act authorizing the city of Newton to issue pension obligation bonds or notes",
    "S3249",
    [
      ["2026-08-06", "Senate", "New draft (Creem) of S3094"],
      ["2026-08-06", "Senate", "Passed to be engrossed"]
    ]
  ],
  [
    "S3266",
    "An Act authorizing the town of Foxborough to grant three additional licenses for the sale of all alcoholic beverages to be drunk on the premises",
    "S3266",
    [
      ["2026-08-27", "Senate", "New draft (Feeney) of S3094"],
      ["2026-08-27", "Senate", "Passed to be engrossed"],
      [
        "2026-09-08",
        "House",
        "Committee reported that the matter be placed in the Orders of the Day for the next sitting"
      ]
    ]
  ]
]

export const recorded = (): Map<string, ThreadBill> =>
  new Map(
    RECORD.map(([id, title, proposal, lines]) => [
      id,
      {
        id,
        title,
        proposal: proposal.split(" "),
        actions: lines.map(([, , action]) => action),
        branches: lines.map(([, branch]) => branch),
        dates: lines.map(([date]) => date || null),
        lastDate: lines[lines.length - 1]?.[0] ?? null
      }
    ])
  )
