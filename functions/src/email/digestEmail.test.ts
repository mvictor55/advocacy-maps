import { Timestamp } from "firebase-admin/firestore"
import { digestCarried } from "../notifications/moves"
import type { CarriedNotificationFields } from "../notifications/types"
import * as fs from "fs"
import * as handlebars from "handlebars"
import * as path from "path"
import {
  CosignedEditDigest,
  NotificationEmailDigest
} from "../notifications/emailTypes"
import { registerHelpers, registerPartials } from "./handlebarsHelpers"

const render = (digest: NotificationEmailDigest) => {
  registerHelpers()
  registerPartials(path.join(__dirname, "partials"))
  const source = fs.readFileSync(
    path.join(__dirname, "digestEmail.handlebars"),
    "utf8"
  )
  return handlebars.compile(source)(digest)
}

const empty: NotificationEmailDigest = {
  notificationFrequency: "Weekly",
  startDate: new Date("2025-02-22"),
  endDate: new Date("2025-03-01"),
  bills: [],
  numBillsWithNewTestimony: 0,
  users: [],
  numUsersWithNewTestimony: 0,
  ballotQuestions: [],
  numBallotQuestionsWithNewTestimony: 0,
  conferences: [],
  numConferencesWithNewTestimony: 0,
  moves: [],
  numBillsMoved: 0,
  numMoreMoves: 0,
  subIssues: [],
  movedOn: [],
  takenOut: [],
  carried: [],
  cosignedEdits: [],
  numMoreCosignedEdits: 0,
  cosignsOfYours: []
}

/** The email as it reads, its layout's spaces taken out. */
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1")

describe("digest email, bills that moved", () => {
  const moved: NotificationEmailDigest = {
    ...empty,
    numBillsMoved: 6,
    moves: [
      {
        name: "Home Insurance",
        url: "https://mapletestimony.org/issues/194/housing/5372",
        why: "Under a sub-issue you follow",
        billCount: 5,
        steps: [
          {
            branch: "House",
            action: "Accompanied a study order, see H9000",
            words: "Sent to study",
            newBill: null,
            bills: [
              { billId: "H1", billCourt: "194", billName: "An Act on roofs" }
            ],
            moreBills: 4
          }
        ],
        moreSteps: 1
      },
      {
        name: null,
        url: null,
        why: null,
        billCount: 1,
        steps: [
          {
            branch: "Senate",
            action: "Passed to be engrossed",
            words: "Passed the Senate",
            newBill: null,
            bills: [
              { billId: "S5", billCourt: "194", billName: "An Act on ponds" }
            ],
            moreBills: 0
          }
        ],
        moreSteps: 0
      }
    ]
  }

  it("says what moved, under what the reader follows", () => {
    const html = render(moved)
    expect(html).toContain(
      'href="https://mapletestimony.org/issues/194/housing/5372"'
    )
    expect(html).toContain('href="https://mapletestimony.org/bills/194/H1"')
    const words = text(html)
    expect(words).toContain(
      "Home Insurance Under a sub-issue you follow · 5 bills moved"
    )
    // The step in the site's words, then the Legislature's own.
    expect(words).toContain(
      "Sent to study House: Accompanied a study order, see H9000 H1 An Act on roofs and 4 more 1 more step in your newsfeed"
    )
    expect(words).toContain(
      "Bills you follow 1 bill moved Passed the Senate Senate: Passed to be engrossed"
    )
  })

  it("gives a line that is no step in the Legislature's words alone", () => {
    const [group] = moved.moves
    const words = text(
      render({
        ...moved,
        moves: [
          {
            ...group,
            steps: [{ ...group.steps[0], action: "Read second", words: null }]
          }
        ]
      })
    )
    expect(words).toContain("5 bills moved House: Read second H1")
  })

  it("links the number that carries a bill on, and names it", () => {
    const [group] = moved.moves
    const step = {
      ...group.steps[0],
      action: "Accompanied a new draft, see H40",
      words: "Continues as H.40",
      newBill: {
        billId: "H40",
        billCourt: "194",
        billName: "An Act to insure roofs of any age"
      },
      moreBills: 0
    }
    const told = (newBill: typeof step.newBill | { billName: null }) =>
      render({
        ...moved,
        moves: [
          {
            ...group,
            steps: [{ ...step, newBill: { ...step.newBill, ...newBill } }]
          }
        ]
      })
    const html = told(step.newBill)
    expect(html).toContain('href="https://mapletestimony.org/bills/194/H40"')
    expect(text(html)).toContain(
      "Continues as H.40 : An Act to insure roofs of any age House: Accompanied a new draft, see H40 H1 An Act on roofs"
    )
    // MAPLE may have no copy of it yet.
    expect(text(told({ billName: null }))).toContain(
      "Continues as H.40 House: Accompanied a new draft"
    )
  })

  it("does not say there is no news of bills when some moved", () => {
    const noNews = (html: string) => html.match(/No updates for/g)?.length ?? 0
    // Under users and ballot questions still, but not under bills.
    expect(noNews(render(moved))).toBe(noNews(render(empty)) - 1)
  })

  it("leaves the sections out where there is nothing for them", () => {
    const html = render(empty)
    expect(html).not.toContain("What Moved")
    expect(html).not.toContain("Sub-Issues You Follow")
    expect(html).not.toContain("New Bill Numbers")
    expect(html).not.toContain("Bills You Testified On")
  })
})

describe("digest email, sub-issues", () => {
  const news = {
    name: "Home insurance",
    url: "https://mapletestimony.org/issues/195/insurance/5372",
    carried: false,
    closed: false,
    billCount: 0
  }
  const read = (change: Partial<typeof news>) =>
    text(render({ ...empty, subIssues: [{ ...news, ...change }] }))

  it("tells of new bills, a new session and a closed sub-issue", () => {
    expect(read({ billCount: 3 })).toContain(
      "3 bills were added to Home insurance."
    )
    expect(read({ billCount: 1 })).toContain(
      "1 bill was added to Home insurance."
    )
    expect(read({ carried: true })).toContain(
      "A new session has begun, and you still follow Home insurance. It has no bills yet."
    )
    expect(read({ carried: true, billCount: 2 })).toContain(
      "It has 2 bills so far."
    )
    expect(read({ closed: true })).toContain(
      "MAPLE has closed Home insurance, because it had no bills this session. You no longer follow it."
    )
    // No reason is given that isn't so.
    expect(read({ closed: true, billCount: 4 })).toContain(
      "MAPLE has closed Home insurance. You no longer follow it."
    )
  })
})

describe("digest email, bills replaced or attached", () => {
  const move = {
    says: "H.1 and S.1 were replaced by a new draft,",
    billId: "H40",
    billNumber: "H.40",
    billCourt: "194",
    billName: "An Act to insure roofs of any age",
    action: "Accompanied a new draft, see H40"
  }
  const news = {
    name: "An Act to insure old roofs",
    url: "https://mapletestimony.org/issues/194/proposals/H1#follow",
    why: "You follow this proposal",
    moves: [move],
    moreMoves: 0,
    several: false
  }

  it("names the bills, says what happened, and has a link to unfollow", () => {
    const html = render({ ...empty, movedOn: [news] })
    expect(html).toContain('href="https://mapletestimony.org/bills/194/H40"')
    expect(html).toMatch(
      /href="https:\/\/mapletestimony.org\/issues\/194\/proposals\/H1#follow"[^>]*>Unfollow</
    )
    expect(text(html)).toContain(
      "An Act to insure old roofs H.1 and S.1 were replaced by a new draft, H.40, An Act to insure roofs of any age. The Legislature's record: “Accompanied a new draft, see H40” You follow this proposal, so you now follow that bill too. Unfollow"
    )
  })

  it("tells of several in one notice", () => {
    const html = render({
      ...empty,
      movedOn: [
        {
          ...news,
          moves: [
            move,
            { ...move, says: "S.1 was attached to", billNumber: "S.43" }
          ],
          moreMoves: 2,
          several: true
        }
      ]
    })
    expect(text(html)).toContain("S.1 was attached to S.43,")
    expect(text(html)).toContain(
      "and 2 more You follow this proposal, so you now follow those bills too."
    )
  })
})

describe("digest email, bills taken out of a proposal", () => {
  const separate = {
    says: "H.4097 was taken out of this proposal. It is now in a separate one,",
    name: "An Act on voting by noncitizens",
    url: "https://mapletestimony.org/issues/194/proposals/H4097#follow",
    who: "AI decided this, and no person has checked it.",
    why: "H.4096 is about age, and H.4097 about citizenship."
  }
  const news = {
    name: "An Act on voting at 16",
    url: "https://mapletestimony.org/issues/194/proposals/H4096",
    takenOut: [separate],
    several: false
  }

  it("says who decided it and why, and has a link to unfollow", () => {
    const html = render({ ...empty, takenOut: [news] })
    expect(html).toMatch(
      /proposals\/H4097#follow"[^>]*>Unfollow the separate one</
    )
    expect(text(html)).toContain(
      "An Act on voting at 16 H.4097 was taken out of this proposal. It is now in a separate one, An Act on voting by noncitizens. AI decided this, and no person has checked it. The reason: “H.4096 is about age, and H.4097 about citizenship.” You still follow both proposals. Unfollow the separate one"
    )
  })

  it("has a link for each where there are more", () => {
    const words = text(
      render({
        ...empty,
        takenOut: [
          {
            ...news,
            takenOut: [
              separate,
              { ...separate, name: "An Act on voting by mail" }
            ],
            several: true
          }
        ]
      })
    )
    expect(words).toContain(
      "You still follow all of these proposals. Unfollow “An Act on voting by noncitizens” Unfollow “An Act on voting by mail”"
    )
  })
})

it("says that a bill with new testimony is part of a followed proposal", () => {
  const bill = {
    billId: "S5",
    billName: "An Act on ponds",
    billCourt: "194",
    endorseCount: 1,
    neutralCount: 0,
    opposeCount: 0
  }
  const words = (proposal?: string) =>
    text(
      render({
        ...empty,
        bills: [{ ...bill, proposal }],
        numBillsWithNewTestimony: 1
      })
    )
  expect(words("An Act on water")).toContain(
    "An Act on ponds Part of a proposal you follow: An Act on water"
  )
  expect(words()).not.toContain("Part of a proposal")
})

describe("digest email, cosigns of the reader's own testimony", () => {
  const signed = {
    billId: "H1",
    billCourt: "194",
    billName: "An Act to insure old roofs",
    count: 5,
    names: "Ana Lee, Ben Ito, Cy Roe",
    more: 2
  }

  it("says who signed and on what, and not that no bill has news", () => {
    const html = render({ ...empty, cosignsOfYours: [signed] })
    expect(text(html)).toContain(
      "Ana Lee, Ben Ito, Cy Roe and 2 more co-signed your testimony on H1: An Act to insure old roofs."
    )
    expect(html).toContain("https://mapletestimony.org/bills/194/H1")
    expect(text(html)).not.toContain("Bills No updates")
  })

  it("names one person plainly, and is left out where nobody signed", () => {
    const one = { ...signed, count: 1, names: "Ana Lee", more: 0 }
    expect(text(render({ ...empty, cosignsOfYours: [one] }))).toContain(
      "Ana Lee co-signed your testimony on H1"
    )
    expect(text(render(empty))).not.toContain("co-signed your")
  })
})

describe("digest email, testimony the reader cosigned", () => {
  const edit: CosignedEditDigest = {
    testimonyId: "t1",
    authorName: "Ana Lee",
    billId: "H1",
    billCourt: "194",
    billName: "An Act to insure old roofs",
    signedVersion: 2,
    kept: true,
    changed: false,
    returned: false,
    was: "supported the bill",
    now: "supports the bill"
  }
  const read = (...cosignedEdits: CosignedEditDigest[]) =>
    text(render({ ...empty, cosignedEdits }))

  it("says an edit that keeps its position keeps the cosign", () => {
    const html = render({ ...empty, cosignedEdits: [edit] })
    expect(text(html)).toContain(
      "Ana Lee edited the testimony you co-signed on H1: An Act to insure old roofs. It still supports the bill, so your co-sign still counts."
    )
    expect(text(html)).not.toContain("stays with the version you signed")
    expect(html).toContain('href="https://mapletestimony.org/bills/194/H1"')
    expect(html).toContain('href="https://mapletestimony.org/testimony/t1"')
    expect(html).toContain('href="https://mapletestimony.org/testimony/t1/2"')
    // It is news, so the email does not say there is none about bills.
    expect(html).not.toContain('id="sectionBills"')
  })

  it("says what a change of sides does to the cosign", () => {
    const told = read({
      ...edit,
      kept: false,
      changed: true,
      now: "opposes the bill"
    })
    expect(told).toContain(
      "Ana Lee changed sides in the testimony you co-signed on H1: An Act to insure old roofs. It supported the bill when you co-signed it, and now it opposes the bill. Your co-sign stays with the version you signed and does not count toward the new one. If you agree with the new version, you can co-sign it."
    )
    expect(told).not.toContain("still counts")
  })

  it("says so when the author changed sides and back", () => {
    expect(read({ ...edit, kept: false, returned: true })).toContain(
      "They have since changed back, and it supports the bill again. Your co-sign stays with the version you signed"
    )
  })

  it("leaves out the version signed where it is not known", () => {
    expect(read({ ...edit, signedVersion: null })).not.toContain(
      "the version you co-signed"
    )
  })

  it("counts the testimony it does not show", () => {
    const more = (numMoreCosignedEdits: number) =>
      text(render({ ...empty, cosignedEdits: [edit], numMoreCosignedEdits }))
    expect(more(1)).toContain("1 more piece of testimony you co-signed")
    expect(more(3)).toContain("3 more pieces of testimony you co-signed")
  })
})

describe("digest email, conferences", () => {
  it("links a followed conference and words its stances", () => {
    const html = render({
      ...empty,
      conferences: [
        {
          conferenceId: "phones",
          conferenceName: "Phone-Free Schools",
          court: "194",
          newTestimonyCount: 3,
          stances: [
            { stance: "Pass a final bill", count: 2 },
            { stance: "Don’t pass a final bill", count: 1 }
          ]
        }
      ],
      numConferencesWithNewTestimony: 1
    })

    expect(html).toContain("Conference Committees")
    expect(html).toContain(
      "https://mapletestimony.org/conferences/194/phones#input"
    )
    expect(html).toContain("Phone-Free Schools")
    expect(html).toContain("New Inputs")
    expect(html).toMatch(/2<\/td>\s*<td[^>]*>Pass a final bill/)
    expect(html).toContain("Don’t pass a final bill")
  })

  it("leaves the section out for a reader following no conference", () => {
    expect(render(empty)).not.toContain("Conference Committees")
  })

  it("points to the rest past four conferences", () => {
    const conference = {
      conferenceId: "c",
      conferenceName: "C",
      court: "194",
      newTestimonyCount: 1,
      stances: []
    }
    const html = render({
      ...empty,
      conferences: [conference, conference, conference, conference],
      numConferencesWithNewTestimony: 6
    })
    expect(html).toContain(
      "2 other conference committees you follow received input"
    )
    expect(html).toContain("New Input")
    expect(html).not.toContain("New Inputs")
  })
})

describe("digest email, a bill that carries proposals", () => {
  type Notice = CarriedNotificationFields["notification"]
  const notice = (more: Partial<Notice> = {}): Notice => ({
    type: "carried",
    change: "law",
    header: "An Act to build homes",
    path: "/issues/194/proposals/H1",
    bodyText: "The budget, H.300, became law on Dec 27, 2026.",
    court: "194",
    billId: "H300",
    items: [
      {
        name: "An Act to build homes",
        path: "/issues/194/proposals/H1",
        through: null,
        says: "Part of this is in the budget: 10 of 16 sections.",
        differs: "It ends in 2030.",
        about: "",
        isOut: false,
        found: "compared",
        checked: false
      }
    ],
    itemCount: 1,
    morePath: "/issues/194/omnibus/budget",
    who: "Found by comparing the bills' texts. Not checked by a person yet.",
    refs: ["194/H1/H300"],
    timestamp: Timestamp.fromMillis(2),
    delivered: false,
    ...more
  })
  const wrong = notice({
    change: "wrong",
    bodyText: "A correction: that was a mistake.",
    items: [],
    itemCount: 0,
    who: "",
    refs: ["corrects 194/H1/H300"]
  })
  const read = (...notices: Notice[]) =>
    text(render({ ...empty, carried: digestCarried(notices) }))

  it("says what happened, how much is there, and that nobody checked it", () => {
    expect(read(notice())).toContain(
      "The budget, H.300, became law on Dec 27, 2026. Read H.300 An Act to build homes, a proposal you follow Part of this is in the budget: 10 of 16 sections. How it differs: It ends in 2030. Found by comparing the bills&#x27; texts. Not checked by a person yet. Report a mistake"
    )
    // The one thing in it, so it doesn't say there is no news of bills.
    expect(read(notice())).not.toContain("Bills No updates")
    expect(text(render(empty))).not.toContain("In Another Bill")
  })

  it("says which sub-issue brought it, and counts the rest", () => {
    const [item] = notice().items
    const said = read(
      notice({ items: [{ ...item, through: "Zoning" }], itemCount: 4 })
    )
    expect(said).toContain(
      "a proposal associated with Zoning, which you follow"
    )
    expect(said).toContain("And 3 more. See every proposal in the bill")
  })

  it("says once which sub-issue brought all of them", () => {
    const item = { ...notice().items[0], through: "Zoning" }
    const said = read(notice({ items: [item, item], itemCount: 2 }))
    expect(said).toContain(
      "These are associated with Zoning, which you follow: An Act to build homes Part of this"
    )
    expect(said.match(/associated with/g)).toHaveLength(1)
  })

  it("has a correction, and not together with what it corrects", () => {
    expect(read(wrong)).toContain(
      "An Act to build homes A correction: that was a mistake."
    )
    expect(read(wrong)).not.toContain("Report a mistake")
    expect(digestCarried([notice(), wrong])).toEqual([])
  })
})
