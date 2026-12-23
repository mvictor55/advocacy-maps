import type { DatedAction } from "./journey"

/**
 * The primary care thread from the Joint Committee on Health Care
 * Financing's hearing of May 12, 2025: the bill heard and the four numbers
 * it moved to, with their histories as the legislature recorded them (read
 * in December 2026). S3116's history also has 34 amendment lines without a
 * roll call, of which two are kept here. The legislators the lines name are
 * given invented names; the bill numbers, dates and wording are the record's.
 */
const line = (date: string, branch: string, action: string): DatedAction => ({
  date: `${date}T00:00:00`,
  branch,
  action
})

export const PRIMARY_CARE: {
  id: string
  heard: boolean
  history: DatedAction[]
}[] = [
  {
    id: "S867",
    heard: true,
    history: [
      line(
        "2025-02-27",
        "Senate",
        "Referred to the committee on Health Care Financing"
      ),
      line("2025-02-27", "House", "House concurred"),
      line(
        "2025-05-02",
        "Joint",
        "Hearing scheduled for 05/12/2025 from 01:00 PM-05:00 PM in Gardner Auditorium"
      ),
      line(
        "2025-06-16",
        "Senate",
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      ),
      line(
        "2026-06-11",
        "Senate",
        "Committee recommended ought to pass with an amendment, substituting a new draft, see S3116"
      ),
      line("2026-06-11", "Senate", "Order relative to subject matter adopted"),
      line(
        "2026-06-11",
        "Senate",
        "Placed in the Orders of the Day for Thursday, June 18, 2026"
      ),
      line("2026-06-18", "Senate", "Read second"),
      line("2026-06-18", "Senate", "New draft substituted, see S3116")
    ]
  },
  {
    id: "S3116",
    heard: false,
    history: [
      line(
        "2026-06-11",
        "Senate",
        "Reported from the committee on Senate Ways and Means"
      ),
      line("2026-06-11", "Senate", "Recommended new draft for S867"),
      line("2026-06-11", "Senate", "Order relative to subject matter adopted"),
      line(
        "2026-06-11",
        "Senate",
        "Placed in the Orders of the Day for Thursday, June 18, 2026"
      ),
      line("2026-06-18", "Senate", "Amendment #7 (Lind) rejected"),
      line("2026-06-18", "Senate", "Amendment #58 (Abbot) adopted"),
      line(
        "2026-06-18",
        "Senate",
        "Amendment #37 (Rowe) rejected -see Roll Call #193 (Yeas 5 to Nays 33)"
      ),
      line(
        "2026-06-18",
        "Senate",
        "Amendment #39 (Rowe) rejected -see Roll Call #194 (Yeas 5 to Nays 33)"
      ),
      line(
        "2026-06-18",
        "Senate",
        "Amendment #60 (Rowe) rejected -see Roll Call #196 (Yeas 5 to Nays 33)"
      ),
      line("2026-06-18", "Senate", "Substituted, as amended, for S867"),
      line("2026-06-18", "Senate", "Ordered to a third reading"),
      line("2026-06-18", "Senate", "Read third"),
      line("2026-06-18", "Senate", "Reprinted, as amended, see S3141")
    ]
  },
  {
    id: "S3141",
    heard: false,
    history: [
      line("2026-06-18", "Senate", "S3116, reprinted as amended"),
      line(
        "2026-06-18",
        "Senate",
        "Passed to be engrossed -see Roll Call #197 (Yeas 35 to Nays 4)"
      ),
      line(
        "2026-06-24",
        "House",
        "Read; and referred to the committee on House Ways and Means"
      ),
      line(
        "2026-07-30",
        "House",
        "Committee recommended ought to pass with an amendment, striking out all after the enacting clause and inserting the text of H5618, and referred to the committee on House Steering, Policy and Scheduling"
      ),
      line(
        "2026-07-30",
        "House",
        "Committee reported that the matter be placed in the Orders of the Day for the next sitting with the amendment pending"
      ),
      line("2026-07-30", "House", "Rules suspended"),
      line(
        "2026-07-30",
        "House",
        "Read second, amended (as recommended by the committee on House Ways and Means)"
      ),
      line("2026-07-30", "House", "Ordered to a third reading"),
      line("2026-07-30", "House", "Rules suspended"),
      line("2026-07-30", "House", "Read third"),
      line("2026-07-30", "House", "Amendment 110 adopted"),
      line("2026-07-30", "House", "Amendment 3 adopted, as changed"),
      line(
        "2026-07-30",
        "House",
        "Consolidated amendment A adopted - 158 YEAS to 0 NAYS (See YEA and NAY No. 252)"
      ),
      line("2026-07-30", "House", "Text of H5618, published as H5630"),
      line(
        "2026-07-30",
        "House",
        "Passed to be engrossed - 158 YEAS to 0 NAYS (See YEA and NAY No. 253)"
      ),
      line("2026-07-31", "Senate", "Rules suspended"),
      line(
        "2026-07-31",
        "Senate",
        "Senate NON-concurred in the House amendment"
      ),
      line(
        "2026-07-31",
        "Senate",
        "Committee of conference appointed (Alder-Birch-Rowe)"
      ),
      line("2026-07-31", "House", "House insisted on its amendment"),
      line(
        "2026-07-31",
        "House",
        "Committee of conference appointed - (Marsh-Kell-Vane), in concurrence"
      )
    ]
  },
  {
    id: "H5618",
    heard: false,
    history: [
      line("2026-07-30", "House", "Text of an amendment, see S3141"),
      line("2026-07-30", "House", "Published as amended, see H5630")
    ]
  },
  {
    id: "H5630",
    heard: false,
    history: [
      line("2026-07-30", "House", "H5618, published as amended"),
      line("2026-07-30", "House", "See S3141")
    ]
  }
]
