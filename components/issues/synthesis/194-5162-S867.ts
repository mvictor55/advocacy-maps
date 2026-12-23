import type { SynthesisRecord } from "./types"

/**
 * The primary care thread (S.867, heard May 12, 2025 by the Joint Committee
 * on Health Care Financing with its House companion H.1370).
 *
 * A first record, made by hand to try the method on a thread. It is partial
 * and unchecked: see `coverage`. Speakers are described by the role they
 * gave, not by name; the transcript is machine-made and spells names
 * unreliably.
 */
export const record: SynthesisRecord = {
  version: 2,
  model: "Claude (Fable 5.2), reading by hand",
  generatedAt: "2026-12-23",
  signedOff: null,
  coverage: {
    read: 'The passages of the hearing\'s machine transcript in which a speaker named S.867, H.1370 or "primary care for you", with the paragraphs around each: 176 of the 331 paragraphs between 1:03:35 and 3:34:29.',
    notRead:
      "The other 155 paragraphs of that stretch were not read. A speaker who never named the bills is not counted, so the counts here are of the speakers read, not of all the testimony, and the written testimony the committee received is not on MAPLE.",
    speakers: 25,
    support: 25,
    oppose: 0,
    neutral: 0,
    unclear: 0,
    stated: 21,
    inferred: 4
  },
  overview: [
    "25 speakers read, all in support of S.867, its House companion H.1370, or both. None spoke against.",
    "The divide was over how, not whether: the health plans' association backed S.867's spending targets and called H.1370's fund unworkable, while several physicians and researchers called that fund the key piece.",
    "Still open: how soon more primary care spending would show up as savings elsewhere, which the chair asked a witness directly."
  ],
  speakers: [
    { kind: "Clinicians and clinician leaders", count: 14 },
    { kind: "Researchers and policy experts", count: 3 },
    { kind: "Advocates", count: 3 },
    { kind: "Legislators", count: 2 },
    { kind: "Patient", count: 1 },
    { kind: "Medical student", count: 1 },
    { kind: "Health plans' association", count: 1 }
  ],
  places: {
    text: "Four of the 25 spoke from outside Massachusetts: a family physician practicing in New York, a physician and professor in California, a professor in Virginia, and a former Rhode Island insurance commissioner. In-state speakers named Northampton and Amherst, Roxbury, Codman Square and Arlington.",
    at: [4118, 8046, 9963, 8701, 4320, 9535, 6059, 12048]
  },
  organized: {
    text: "The testimony was an organized effort, and said so: one of the last speakers thanked about 20 clinicians, two patients and four national leaders for coming, and walked through which speaker had covered which part of the proposal.",
    at: [12048, 12171]
  },
  arguments: [
    {
      text: "People cannot get primary care: waits run for months and practices are closed to new patients.",
      speakers: 6,
      at: [3851, 4530, 4772, 7216, 8395, 8585]
    },
    {
      text: "Spending more on primary care lowers what is spent overall, by keeping people out of emergency rooms and hospitals.",
      speakers: 6,
      at: [3930, 5345, 5933, 7117, 9615, 10533]
    },
    {
      text: "Paying for each visit cannot sustain primary care; practices should be paid a set amount per patient.",
      speakers: 5,
      at: [4139, 6154, 7021, 9994, 12171]
    },
    {
      text: "The pay does not match the work, so clinicians leave and students choose other fields.",
      speakers: 5,
      at: [4193, 4482, 4728, 9451, 12010]
    },
    {
      text: "Where there is more primary care, people live longer and the gaps in health between groups are smaller.",
      speakers: 4,
      at: [4234, 5345, 7162, 8754]
    },
    {
      text: "Primary care gets about 5 to 7 percent of health spending.",
      speakers: 4,
      at: [4698, 6077, 8395, 10036]
    },
    {
      text: "The new money has to reach the practices that give the care, not stop at the health systems that own them.",
      speakers: 3,
      at: [4829, 7117, 11297]
    },
    {
      text: "S.867's provisions for community health centers matter; one speaker said commercial plans pay the centers too little.",
      speakers: 3,
      at: [9504, 6196, 11256]
    }
  ],
  alsoRaised: [
    {
      text: "Behavioral health care belongs inside primary care.",
      at: [12521, 10762]
    },
    {
      text: "Pediatricians are paid less than doctors who care for adults.",
      at: [9451]
    },
    {
      text: "Seven in ten calls to one helpline are in a language other than English, and finding a provider is harder for those callers.",
      at: [8667]
    },
    {
      text: "A simulation with Massachusetts data projects that the added spending pays for itself within 49 months.",
      at: [10533]
    },
    {
      text: "Act this session rather than study it again.",
      at: [4547, 12193]
    }
  ],
  commonGround: [
    {
      text: "Primary care should get a larger share of what is spent on health care. The health plans' association said so, as did the clinicians.",
      at: [5812, 6095]
    },
    {
      text: "Payment should support care by a team, and move away from paying for each visit.",
      at: [5850, 6154]
    }
  ],
  cruxes: [
    {
      question:
        "Should the new money go through a state fund, as in H.1370, or through spending targets that insurers and providers must meet, as in S.867?",
      views: [
        {
          text: "The health plans' association: the fund is unworkable, because three quarters or more of practices belong to systems that contract with plans as a whole.",
          at: [5970]
        },
        {
          text: "A physician and researcher from California: a fund is what lets a state reach enough payers, hold them to the goal and give practices one set of payment rules.",
          at: [8168, 8227]
        }
      ],
      wouldSettle:
        "How primary care spending and total spending moved in the states that set targets (Rhode Island and Oregon were named), and the legal opinions on assessing self-insured plans that one witness cited."
    },
    {
      question: "Does it add to what the state spends on health care in total?",
      views: [
        {
          text: "The health plans' association: the increase has to stay within the cost growth benchmark, by moving existing dollars.",
          at: [5850, 5933]
        },
        {
          text: "A family physician: a simulation projects the savings cover the doubling of primary care spending within 49 months.",
          at: [10533]
        },
        {
          text: "The chair asked when the reductions elsewhere would be seen in the data.",
          at: [7256]
        }
      ],
      wouldSettle:
        "The simulation's figures, which the chair asked the witness to send, set against the Health Policy Commission's own cost reports."
    },
    {
      question:
        "How does the money get to front-line practices inside large health systems?",
      views: [
        {
          text: "Several speakers: it must go directly to practices and be visible on the way; one said H.1370 makes systems pass through 95 percent.",
          at: [4829, 7117, 11297]
        },
        {
          text: "The health plans' association: plans contract at the level of the system, and the bill should keep to that.",
          at: [5970]
        }
      ],
      wouldSettle:
        "The pass-through and reporting language of the bill that comes out of conference."
    }
  ],
  claims: [
    {
      text: "S.867 sets primary care spending targets and gives the Health Policy Commission the power to enforce them.",
      at: [5850],
      status: "accurate",
      note: "S.867 as filed defines an aggregate primary care expenditure target set by the commission, and requires an entity that misses it to file a performance improvement plan."
    },
    {
      text: "S.867 keeps the increase within the cost growth benchmark.",
      at: [5850],
      status: "partly",
      note: "The text says the target does not limit the benchmark, which stays in force. Whether spending stays within it is an outcome the text cannot show."
    },
    {
      text: "The primary care fund is in H.1370, not in S.867.",
      at: [5933, 8076],
      status: "partly",
      note: "S.867 as filed has no trust fund or stabilization fund. H.1370's text was not checked."
    },
    {
      text: "S.867 sets a floor for what commercial plans pay community health centers.",
      at: [9504],
      status: "not checked",
      note: "Not found in a search of S.867's text for the terms the witness used; the section was not read."
    },
    {
      text: "Primary care is 6.7 percent of commercial health spending.",
      at: [8395],
      status: "not checked",
      note: "Attributed by the witness to a Health Policy Commission report, which was not read."
    }
  ]
}
