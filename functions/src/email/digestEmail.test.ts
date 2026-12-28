import * as fs from "fs"
import * as handlebars from "handlebars"
import * as path from "path"
import { NotificationEmailDigest } from "../notifications/emailTypes"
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
  newNumbers: []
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
        billCount: 5,
        steps: [
          {
            branch: "House",
            action: "Accompanied a study order, see H9000",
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
        billCount: 1,
        steps: [
          {
            branch: "Senate",
            action: "Passed to be engrossed",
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
    expect(words).toContain("Home Insurance 5 bills moved")
    expect(words).toContain(
      "House: Accompanied a study order, see H9000 H1 An Act on roofs and 4 more 1 more step in your newsfeed"
    )
    expect(words).toContain("Bills you follow 1 bill moved")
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

describe("digest email, new bill numbers", () => {
  const news = {
    name: "An Act to insure old roofs",
    url: "https://mapletestimony.org/issues/194/insurance/5372/H1",
    hearing: false,
    bills: [{ billId: "H40", billCourt: "194" }],
    moreBills: 0,
    billCount: 1
  }
  const read = (change: Partial<typeof news>) =>
    text(render({ ...empty, newNumbers: [{ ...news, ...change }] }))

  it("tells of a proposal's new number, and links both", () => {
    const html = render({ ...empty, newNumbers: [news] })
    expect(html).toContain(
      'href="https://mapletestimony.org/issues/194/insurance/5372/H1"'
    )
    expect(html).toContain('href="https://mapletestimony.org/bills/194/H40"')
    expect(text(html)).toContain(
      "An Act to insure old roofs, a proposal you follow, has moved to H40. You now follow that number too."
    )
  })

  it("tells of a hearing's, one or many", () => {
    const hearing = { name: "Home Insurance", hearing: true }
    expect(read(hearing)).toContain(
      "A proposal heard at Home Insurance, a hearing you follow, has moved to H40. You now follow that number too."
    )
    expect(
      read({
        ...hearing,
        bills: ["H40", "S50", "S51"].map(billId => ({
          billId,
          billCourt: "194"
        })),
        moreBills: 2,
        billCount: 5
      })
    ).toContain(
      "Proposals heard at Home Insurance, a hearing you follow, have moved to H40, S50, S51 and 2 more. You now follow those numbers too."
    )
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
