import { buildDigestData, deliverNotifications } from "./deliverNotifications"
import { CONFERENCE_STANCES } from "../shared/conferences"
import { Timestamp } from "../firebase"

// Mock firebase module
jest.mock("../firebase", () => ({
  auth: { getUser: jest.fn() },
  db: {
    collection: jest.fn(),
    batch: jest.fn()
  },
  Timestamp: {
    fromDate: (d: Date) => ({ toDate: () => d, seconds: d.getTime() / 1000 }),
    now: () => ({ toDate: () => new Date() })
  }
}))

// Mock helpers
jest.mock("./helpers", () => ({
  convertHtmlToText: jest.fn(() => "digest"),
  getNotificationStartDate: jest.fn((_freq, now) => now),
  getNextDigestAt: jest.fn()
}))

jest.mock("handlebars", () => ({
  compile: jest.fn(() => () => "digest")
}))

// Mock handlebars helpers
jest.mock("../email/handlebarsHelpers", () => ({
  prepareHandlebars: jest.fn()
}))

const makeTimestamp = (d: Date) => ({
  toDate: () => d,
  seconds: d.getTime() / 1000
})

const makeNotificationDoc = (fields: object) => ({
  data: () => ({ notification: fields })
})

const mockDb = require("../firebase").db

const setupCollection = (docs: object[]) => {
  const get = jest
    .fn()
    .mockResolvedValue({ docs: docs.map(makeNotificationDoc) })
  const queryBuilder: { where: jest.Mock; get: jest.Mock } = {
    where: jest.fn(),
    get
  }
  queryBuilder.where.mockReturnValue(queryBuilder)
  mockDb.collection.mockReturnValue(queryBuilder)
}

const now = makeTimestamp(new Date("2025-03-01")) as unknown as typeof Timestamp

describe("buildDigestData — bills", () => {
  it("aggregates bill testimony by position", async () => {
    setupCollection([
      {
        type: "testimony",
        isBillMatch: true,
        isUserMatch: false,
        isBallotQuestionMatch: false,
        billId: "H1234",
        header: "A Bill",
        court: "193",
        position: "endorse",
        timestamp: now,
        authorUid: "user1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t1",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      },
      {
        type: "testimony",
        isBillMatch: true,
        isUserMatch: false,
        isBallotQuestionMatch: false,
        billId: "H1234",
        header: "A Bill",
        court: "193",
        position: "oppose",
        timestamp: now,
        authorUid: "user2",
        subheader: "Bob",
        bodyText: "",
        testimonyId: "t2",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.bills).toHaveLength(1)
    expect(result.bills[0]).toMatchObject({
      billId: "H1234",
      endorseCount: 1,
      opposeCount: 1,
      neutralCount: 0
    })
    expect(result.numBillsWithNewTestimony).toBe(1)
  })
})

describe("buildDigestData — cosigns on a bill", () => {
  const input = (over: object) => ({
    type: "testimony",
    isBillMatch: true,
    isUserMatch: false,
    billId: "H1234",
    header: "A Bill",
    court: "194",
    position: "endorse",
    timestamp: now,
    authorUid: "alice",
    subheader: "Alice",
    ...over
  })
  const cosignOf = { authorName: "Alice", content: "Please pass it." }

  it("counts them apart from the testimony", async () => {
    setupCollection([
      input({}),
      input({ authorUid: "bob", subheader: "Bob", cosignOf }),
      input({
        authorUid: "cy",
        subheader: "Cy",
        cosignOf,
        position: "oppose"
      })
    ])
    const { bills } = await buildDigestData("uid1", now as any, "Weekly")
    expect(bills).toEqual([
      expect.objectContaining({
        endorseCount: 1,
        opposeCount: 0,
        cosigns: { total: 2, endorse: 1, neutral: 0, oppose: 1 }
      })
    ])
  })

  it("says nothing of cosigns where there were none", async () => {
    setupCollection([input({})])
    const { bills } = await buildDigestData("uid1", now as any, "Weekly")
    expect(bills[0]).not.toHaveProperty("cosigns")
  })

  it("tells a followed person's cosigns from their testimony", async () => {
    setupCollection([
      input({ isUserMatch: true }),
      input({ isUserMatch: true, billId: "H2", cosignOf })
    ])
    const { users } = await buildDigestData("uid1", now as any, "Weekly")
    expect(users[0]).toMatchObject({ newTestimonyCount: 1, newCosignCount: 1 })
    expect(users[0].bills).toHaveLength(2)
  })
})

describe("buildDigestData — ballot questions", () => {
  it("aggregates ballot question testimony by position", async () => {
    setupCollection([
      {
        type: "testimony",
        isBillMatch: false,
        isUserMatch: false,
        isBallotQuestionMatch: true,
        billId: "H0001",
        header: "Question 1: Should we do the thing?",
        court: "193",
        position: "endorse",
        timestamp: now,
        authorUid: "user1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t1",
        userRole: "user",
        delivered: false,
        ballotQuestionId: "bq-1",
        ballotQuestionCourt: 193
      },
      {
        type: "testimony",
        isBillMatch: false,
        isUserMatch: false,
        isBallotQuestionMatch: true,
        billId: "H0001",
        header: "Question 1: Should we do the thing?",
        court: "193",
        position: "neutral",
        timestamp: now,
        authorUid: "user2",
        subheader: "Bob",
        bodyText: "",
        testimonyId: "t2",
        userRole: "user",
        delivered: false,
        ballotQuestionId: "bq-1",
        ballotQuestionCourt: 193
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.ballotQuestions).toHaveLength(1)
    expect(result.ballotQuestions[0]).toMatchObject({
      ballotQuestionId: "bq-1",
      description: "Question 1: Should we do the thing?",
      endorseCount: 1,
      neutralCount: 1,
      opposeCount: 0
    })
    expect(result.numBallotQuestionsWithNewTestimony).toBe(1)
  })

  it("caps ballot questions at 4 and reports full count", async () => {
    const bqDocs = Array.from({ length: 6 }, (_, i) => ({
      type: "testimony",
      isBillMatch: false,
      isUserMatch: false,
      isBallotQuestionMatch: true,
      billId: "H0001",
      header: `Question ${i + 1}`,
      court: "193",
      position: "endorse",
      timestamp: now,
      authorUid: `user${i}`,
      subheader: `User ${i}`,
      bodyText: "",
      testimonyId: `t${i}`,
      userRole: "user",
      delivered: false,
      ballotQuestionId: `bq-${i}`,
      ballotQuestionCourt: 193
    }))
    setupCollection(bqDocs)

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.ballotQuestions).toHaveLength(4)
    expect(result.numBallotQuestionsWithNewTestimony).toBe(6)
  })

  it("returns empty ballot questions when there are no isBallotQuestionMatch notifications", async () => {
    setupCollection([
      {
        type: "testimony",
        isBillMatch: true,
        isUserMatch: false,
        isBallotQuestionMatch: false,
        billId: "H1234",
        header: "A Bill",
        court: "193",
        position: "endorse",
        timestamp: now,
        authorUid: "user1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t1",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.ballotQuestions).toHaveLength(0)
    expect(result.numBallotQuestionsWithNewTestimony).toBe(0)
  })

  it("skips ballot question notification if ballotQuestionId is null", async () => {
    setupCollection([
      {
        type: "testimony",
        isBillMatch: false,
        isUserMatch: false,
        isBallotQuestionMatch: true,
        billId: "H0001",
        header: "Question",
        court: "193",
        position: "endorse",
        timestamp: now,
        authorUid: "user1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t1",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.ballotQuestions).toHaveLength(0)
  })
})

describe("buildDigestData — users", () => {
  it("aggregates user testimony across bills", async () => {
    setupCollection([
      {
        type: "testimony",
        isBillMatch: false,
        isUserMatch: true,
        isBallotQuestionMatch: false,
        billId: "H1234",
        header: "A Bill",
        court: "193",
        position: "endorse",
        timestamp: now,
        authorUid: "author1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t1",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      },
      {
        type: "testimony",
        isBillMatch: false,
        isUserMatch: true,
        isBallotQuestionMatch: false,
        billId: "H5678",
        header: "Another Bill",
        court: "193",
        position: "oppose",
        timestamp: now,
        authorUid: "author1",
        subheader: "Alice",
        bodyText: "",
        testimonyId: "t2",
        userRole: "user",
        delivered: false,
        ballotQuestionId: null,
        ballotQuestionCourt: null
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.users).toHaveLength(1)
    expect(result.users[0]).toMatchObject({
      userId: "author1",
      userName: "Alice",
      newTestimonyCount: 2
    })
    expect(result.users[0].bills).toHaveLength(2)
    expect(result.numUsersWithNewTestimony).toBe(1)
  })
})

describe("buildDigestData — conference testimony", () => {
  it("links the conference and words the stance for a followed author", async () => {
    const base = {
      type: "testimony",
      isBillMatch: false,
      isUserMatch: true,
      isBallotQuestionMatch: false,
      header: "A Bill",
      court: "194",
      timestamp: now,
      authorUid: "author1",
      subheader: "Alice",
      bodyText: "",
      userRole: "user",
      delivered: false,
      ballotQuestionId: null,
      ballotQuestionCourt: null
    }
    setupCollection([
      {
        ...base,
        billId: "S2581",
        position: "passSenateVersion",
        testimonyId: "t1",
        conferenceId: "student-learning-and-mental-health"
      },
      {
        ...base,
        billId: "H1234",
        position: "endorse",
        testimonyId: "t2",
        conferenceId: null
      }
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.users[0].bills).toEqual([
      {
        billId: "S2581",
        court: "194",
        conferenceId: "student-learning-and-mental-health",
        stance: "Pass the Senate version"
      },
      { billId: "H1234", court: "194", position: "endorse" }
    ])
  })
})

describe("buildDigestData — conferences", () => {
  const conferenceDoc = (overrides: object) => ({
    type: "testimony",
    isBillMatch: false,
    isUserMatch: false,
    isBallotQuestionMatch: false,
    isConferenceMatch: true,
    billId: "S2581",
    header: "An Act relative to phones",
    court: "194",
    position: "passSomething",
    timestamp: now,
    authorUid: "author1",
    subheader: "Alice",
    bodyText: "",
    testimonyId: "t1",
    userRole: "user",
    delivered: false,
    ballotQuestionId: null,
    ballotQuestionCourt: null,
    conferenceId: "phones",
    conferenceName: "Phone-Free Schools",
    ...overrides
  })

  it("counts a followed conference's testimony by stance, every stance listed", async () => {
    setupCollection([
      conferenceDoc({ testimonyId: "t1", position: "passSomething" }),
      conferenceDoc({ testimonyId: "t2", position: "passSomething" }),
      conferenceDoc({ testimonyId: "t3", position: "passNothing" })
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.conferences).toEqual([
      {
        conferenceId: "phones",
        conferenceName: "Phone-Free Schools",
        court: "194",
        newTestimonyCount: 3,
        stances: [
          { stance: "Pass a final bill", count: 2 },
          { stance: "Pass the Senate version", count: 0 },
          { stance: "Pass the House version", count: 0 },
          { stance: "Don’t pass a final bill", count: 1 }
        ]
      }
    ])
    expect(result.numConferencesWithNewTestimony).toBe(1)
    // A conference-only reader has something to send, and nothing else.
    expect(result.numBillsWithNewTestimony).toBe(0)
    expect(result.numUsersWithNewTestimony).toBe(0)
  })

  it("names the conference from the bill's title when it has no name", async () => {
    setupCollection([conferenceDoc({ conferenceName: null })])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.conferences[0].conferenceName).toBe(
      "An Act relative to phones"
    )
  })

  it("caps conferences at 4, most testimony first, and reports the full count", async () => {
    setupCollection([
      ...Array.from({ length: 6 }, (_, i) =>
        conferenceDoc({ testimonyId: `t${i}`, conferenceId: `c${i}` })
      ),
      conferenceDoc({ testimonyId: "extra", conferenceId: "c5" })
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.conferences).toHaveLength(4)
    expect(result.conferences[0].conferenceId).toBe("c5")
    expect(result.numConferencesWithNewTestimony).toBe(6)
  })

  it("shows testimony matching both the conference and its author in each section", async () => {
    setupCollection([conferenceDoc({ isUserMatch: true })])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.numConferencesWithNewTestimony).toBe(1)
    expect(result.users[0].bills).toEqual([
      {
        billId: "S2581",
        court: "194",
        conferenceId: "phones",
        stance: "Pass a final bill"
      }
    ])
  })
})

describe("buildDigestData — bills that moved", () => {
  // These are behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  const originalAlerts = process.env.BILL_CHANGE_ALERTS
  beforeAll(() => {
    process.env.ISSUE_UPDATES = "on"
    // The other switch has its own tests, below.
    delete process.env.BILL_CHANGE_ALERTS
  })
  afterAll(() => {
    if (original === undefined) delete process.env.ISSUE_UPDATES
    else process.env.ISSUE_UPDATES = original
    if (originalAlerts !== undefined)
      process.env.BILL_CHANGE_ALERTS = originalAlerts
  })

  const at = (iso: string) => {
    const date = new Date(iso)
    return { toDate: () => date, toMillis: () => date.getTime() }
  }
  const move = (billId: string, action: string, when: string) => ({
    type: "bill",
    isBillMatch: true,
    isUserMatch: false,
    billId,
    header: `An Act about ${billId}`,
    court: "194",
    subheader: "House",
    bodyText: action,
    timestamp: at(when),
    delivered: false
  })

  /** The feed and what the reader follows, each from its own collection.
   * Returns the feed's, to see what was asked of it. */
  const setup = (feed: object[], follows: object[]) => {
    const collectionOf = (docs: object[]) => {
      const collection = {
        where: jest.fn(),
        get: jest.fn().mockResolvedValue({ docs })
      }
      collection.where.mockReturnValue(collection)
      return collection
    }
    const feedCollection = collectionOf(feed.map(makeNotificationDoc))
    mockDb.collection.mockImplementation((name: string) =>
      name.endsWith("userNotificationFeed")
        ? feedCollection
        : collectionOf(follows.map(record => ({ data: () => record })))
    )
    return feedCollection
  }

  const homeInsurance = {
    type: "hearing",
    topicName: "hearing-194-5372",
    uid: "uid1",
    billIds: ["H1", "H2", "H10", "H11"],
    added: ["H1", "H2", "H10", "H11"],
    hearingLookup: {
      court: 194,
      issueId: "housing",
      hearingId: 5372,
      name: "Home Insurance",
      startsAt: 0
    }
  }

  it("puts bills under what they are followed through, a shared step once", async () => {
    const study = "Accompanied a study order, see H9000"
    setup(
      [
        move("H10", study, "2025-02-26"),
        move("H2", study, "2025-02-26"),
        move("H11", study, "2025-02-26"),
        move("H1", study, "2025-02-26"),
        move("S5", "Signed by the Governor", "2025-02-27")
      ],
      [homeInsurance]
    )

    const result = await buildDigestData("uid1", now as any, "Weekly")

    expect(result.numBillsMoved).toBe(5)
    expect(result.moves).toEqual([
      {
        name: "Home insurance",
        url: "https://mapletestimony.org/issues/194/housing/5372",
        billCount: 4,
        steps: [
          {
            branch: "House",
            action: study,
            words: "Sent to study",
            bills: ["H1", "H2", "H10"].map(billId => ({
              billId,
              billCourt: "194",
              billName: `An Act about ${billId}`
            })),
            moreBills: 1
          }
        ],
        moreSteps: 0
      },
      expect.objectContaining({ name: null, url: null, billCount: 1 })
    ])
    // Movement is not testimony.
    expect(result.numBillsWithNewTestimony).toBe(0)
  })

  it("says what a vote made of an initiative petition, and not that filing it away ended it", async () => {
    const onFile = "Placed on file"
    setup(
      [
        { ...move("H1", onFile, "2025-02-25"), isPetition: true },
        move("H2", onFile, "2025-02-26"),
        {
          ...move(
            "H10",
            "Approved by people at state election, Chapter 282 of the Acts of 2026",
            "2025-02-27"
          ),
          subheader: "Joint",
          isPetition: true
        }
      ],
      [homeInsurance]
    )

    const result = await buildDigestData("uid1", now as any, "Weekly")

    // The two placed on file are two steps: they do not mean the same.
    expect(
      result.moves[0].steps.map(({ words, bills }) => [
        bills.map(b => b.billId),
        words
      ])
    ).toEqual([
      [["H10"], "Became law"],
      [["H2"], "Placed on file"],
      [["H1"], "Not enacted by the Legislature; can still go to the voters"]
    ])
  })

  it("gives a bill that moved twice its latest step", async () => {
    setup(
      [
        move("H1", "Passed to be engrossed", "2025-02-27"),
        move("H1", "Read a second time", "2025-02-26")
      ],
      []
    )

    const { moves, numBillsMoved } = await buildDigestData(
      "uid1",
      now as any,
      "Weekly"
    )

    expect(numBillsMoved).toBe(1)
    expect(moves[0].steps.map(step => step.action)).toEqual([
      "Passed to be engrossed"
    ])
  })

  it("does not read what is followed where nothing moved", async () => {
    setup([], [])
    await buildDigestData("uid1", now as any, "Weekly")
    expect(mockDb.collection).not.toHaveBeenCalledWith(
      "users/uid1/activeTopicSubscriptions"
    )
  })

  it("asks the feed for movement, sub-issue news and new numbers too", async () => {
    const feed = setup([], [])
    await buildDigestData("uid1", now as any, "Weekly")
    expect(feed.where).toHaveBeenCalledWith("notification.type", "in", [
      "testimony",
      "bill",
      "subIssue",
      "newNumbers"
    ])
  })

  const newNumbers = {
    type: "newNumbers",
    group: "thread",
    header: "An Act to insure old roofs",
    bodyText: "",
    court: "194",
    path: "/issues/194/insurance/5372/H1",
    bills: ["H40", "S50", "S51", "S52"].map(id => ({ id, title: "" })),
    billCount: 4,
    timestamp: at("2025-02-27"),
    delivered: false
  }

  it("tells of the numbers a followed proposal or hearing moved to", async () => {
    setup(
      [
        {
          ...newNumbers,
          group: "hearing",
          header: "Home Insurance",
          path: "/issues/194/insurance/5372",
          bills: [{ id: "S60", title: "" }],
          billCount: 1,
          timestamp: at("2025-02-26")
        },
        newNumbers
      ],
      []
    )

    const result = await buildDigestData("uid1", now as any, "Weekly")

    // The latest first, a few numbers named and the rest counted.
    expect(result.newNumbers).toEqual([
      {
        name: "An Act to insure old roofs",
        url: "https://mapletestimony.org/issues/194/insurance/5372/H1",
        hearing: false,
        bills: ["H40", "S50", "S51"].map(billId => ({
          billId,
          billCourt: "194"
        })),
        moreBills: 1,
        billCount: 4
      },
      {
        name: "Home Insurance",
        url: "https://mapletestimony.org/issues/194/insurance/5372",
        hearing: true,
        bills: [{ billId: "S60", billCourt: "194" }],
        moreBills: 0,
        billCount: 1
      }
    ])
    expect(result.numBillsMoved).toBe(0)
  })

  describe("with the switch off", () => {
    const testimony = {
      type: "testimony",
      isBillMatch: true,
      isUserMatch: false,
      isBallotQuestionMatch: false,
      billId: "H7",
      header: "An Act about H7",
      court: "194",
      position: "endorse",
      timestamp: at("2025-02-27"),
      authorUid: "user1",
      subheader: "Ada",
      bodyText: "",
      delivered: false
    }
    const subIssueNews = {
      type: "subIssue",
      change: "added",
      header: "Home insurance",
      bodyText: "",
      court: "195",
      issueId: "insurance",
      subIssueId: 5372,
      bills: [],
      billCount: 2,
      timestamp: at("2025-02-27"),
      delivered: false
    }

    it.each([[undefined], ["off"], ["true"]])(
      "reports new testimony alone when ISSUE_UPDATES is %s",
      async value => {
        if (value === undefined) delete process.env.ISSUE_UPDATES
        else process.env.ISSUE_UPDATES = value
        try {
          // Even if the feed handed back movement, none of it is reported.
          const feed = setup(
            [
              testimony,
              move("H1", "Passed to be engrossed", "2025-02-27"),
              subIssueNews,
              newNumbers
            ],
            [homeInsurance]
          )

          const result = await buildDigestData("uid1", now as any, "Weekly")

          // The query the digest made before movement was added.
          expect(feed.where).toHaveBeenCalledWith(
            "notification.type",
            "==",
            "testimony"
          )
          expect(feed.where).not.toHaveBeenCalledWith(
            "notification.type",
            "in",
            expect.anything()
          )
          expect(result.moves).toEqual([])
          expect(result.numBillsMoved).toBe(0)
          expect(result.numMoreMoves).toBe(0)
          expect(result.subIssues).toEqual([])
          expect(result.newNumbers).toEqual([])
          expect(mockDb.collection).not.toHaveBeenCalledWith(
            "users/uid1/activeTopicSubscriptions"
          )
          // Testimony is reported as before.
          expect(result.numBillsWithNewTestimony).toBe(1)
          expect(result.bills[0]).toMatchObject({
            billId: "H7",
            endorseCount: 1
          })
        } finally {
          process.env.ISSUE_UPDATES = "on"
        }
      }
    )
  })

  beforeEach(() => mockDb.collection.mockReset())
})

describe("buildDigestData — bills the reader testified on", () => {
  // These are behind their own server-side switch (environment.ts).
  const switches = ["BILL_CHANGE_ALERTS", "ISSUE_UPDATES"] as const
  const original = switches.map(name => process.env[name])
  beforeEach(() => {
    process.env.BILL_CHANGE_ALERTS = "on"
    delete process.env.ISSUE_UPDATES
  })
  afterEach(() => {
    switches.forEach((name, i) => {
      if (original[i] === undefined) delete process.env[name]
      else process.env[name] = original[i]
    })
    mockDb.collection.mockReset()
  })

  const at = (iso: string) => {
    const date = new Date(iso)
    return { toDate: () => date, toMillis: () => date.getTime() }
  }
  const change = (billId: string, billChange: string, more: object = {}) => ({
    type: "billChange",
    billChange,
    header: `An Act about ${billId}`,
    billId,
    court: "194",
    subheader: "House",
    bodyText: "Bill reported favorably by committee",
    newBillId: null,
    newBillTitle: null,
    timestamp: at("2025-02-27"),
    delivered: false,
    ...more
  })
  const testimony = {
    type: "testimony",
    isBillMatch: true,
    isUserMatch: false,
    isBallotQuestionMatch: false,
    billId: "H7",
    header: "An Act about H7",
    court: "194",
    position: "endorse",
    subheader: "Ana",
    authorUid: "author1",
    ballotQuestionId: null,
    timestamp: at("2025-02-26"),
    delivered: false
  }
  /** The feed, and what was asked of it. */
  const setup = (feed: object[]) => {
    const collection = {
      where: jest.fn(),
      get: jest.fn().mockResolvedValue({ docs: feed.map(makeNotificationDoc) })
    }
    collection.where.mockReturnValue(collection)
    mockDb.collection.mockReturnValue(collection)
    return collection
  }

  it("says what a committee did with each, the latest first", async () => {
    setup([
      change("H2", "favorable", { timestamp: at("2025-02-25") }),
      change("H1", "newNumber", {
        bodyText: "Accompanied a new draft, see H40",
        newBillId: "H40",
        newBillTitle: "An Act about roofs of any age"
      }),
      change("S3", "study", { court: "193", timestamp: at("2025-02-24") }),
      change("S4", "adverse", { timestamp: at("2025-02-23") })
    ])

    const result = await buildDigestData("uid1", now as any, "Weekly")

    const none = {
      newNumber: null,
      favorable: false,
      adverse: false,
      study: false
    }
    expect(result.billChanges).toEqual([
      {
        billId: "H1",
        billCourt: "194",
        billName: "An Act about H1",
        action: "Accompanied a new draft, see H40",
        ...none,
        newNumber: { billId: "H40", billName: "An Act about roofs of any age" },
        open: true
      },
      expect.objectContaining({ billId: "H2", ...none, favorable: true }),
      // Testimony is closed on a bill of a session that has ended.
      expect.objectContaining({
        billId: "S3",
        billCourt: "193",
        ...none,
        study: true,
        open: false
      }),
      expect.objectContaining({ billId: "S4", ...none, adverse: true })
    ])
    expect(result.numMoreBillChanges).toBe(0)
  })

  it("shows six and counts the rest", async () => {
    setup(Array.from({ length: 8 }, (_, i) => change(`H${i}`, "favorable")))
    const result = await buildDigestData("uid1", now as any, "Weekly")
    expect(result.billChanges).toHaveLength(6)
    expect(result.numMoreBillChanges).toBe(2)
  })

  it("asks the feed for them, and for nothing that is switched off", async () => {
    const feed = setup([])
    await buildDigestData("uid1", now as any, "Weekly")
    expect(feed.where).toHaveBeenCalledWith("notification.type", "in", [
      "testimony",
      "billChange"
    ])
  })

  it("asks for them beside the rest where both switches are on", async () => {
    process.env.ISSUE_UPDATES = "on"
    const feed = setup([])
    await buildDigestData("uid1", now as any, "Weekly")
    expect(feed.where).toHaveBeenCalledWith("notification.type", "in", [
      "testimony",
      "bill",
      "subIssue",
      "newNumbers",
      "billChange"
    ])
  })

  it.each([[undefined], ["off"], ["true"]])(
    "reports none of them when BILL_CHANGE_ALERTS is %s",
    async value => {
      if (value === undefined) delete process.env.BILL_CHANGE_ALERTS
      else process.env.BILL_CHANGE_ALERTS = value
      // Even if the feed handed them back.
      const feed = setup([testimony, change("H1", "favorable")])

      const result = await buildDigestData("uid1", now as any, "Weekly")

      // The query the digest always made.
      expect(feed.where).toHaveBeenCalledWith(
        "notification.type",
        "==",
        "testimony"
      )
      expect(feed.where).not.toHaveBeenCalledWith(
        "notification.type",
        "in",
        expect.anything()
      )
      expect(result.billChanges).toEqual([])
      expect(result.numMoreBillChanges).toBe(0)
      expect(result.numBillsWithNewTestimony).toBe(1)
    }
  )
})

describe("CONFERENCE_STANCES", () => {
  it("says what the site says", () => {
    const { input } = require("../../../public/locales/en/conferences.json")
    for (const [position, stance] of Object.entries(CONFERENCE_STANCES))
      expect(stance).toBe(input.position[position].long)
  })

  describe("deliverNotifications", () => {
    const originalProject = process.env.GCLOUD_PROJECT

    afterEach(() => {
      if (originalProject === undefined) delete process.env.GCLOUD_PROJECT
      else process.env.GCLOUD_PROJECT = originalProject
      jest.clearAllMocks()
    })

    it.each([
      ["digital-testimony-prod", "Your Notifications Digest"],
      ["digital-testimony-dev", "DEV: Your Notifications Digest"],
      [undefined, "DEV: Your Notifications Digest"]
    ])(
      "queues the correct subject for project %s",
      async (project, subject) => {
        if (project === undefined) delete process.env.GCLOUD_PROJECT
        else process.env.GCLOUD_PROJECT = project

        const profile = {
          id: "user1",
          ref: {},
          data: () => ({ notificationFrequency: "Daily" })
        }
        const profiles = {
          where: jest.fn(),
          limit: jest.fn(),
          startAfter: jest.fn(),
          get: jest
            .fn()
            .mockResolvedValueOnce({ empty: false, size: 1, docs: [profile] })
            .mockResolvedValueOnce({ empty: true, size: 0, docs: [] })
        }
        profiles.where.mockReturnValue(profiles)
        profiles.limit.mockReturnValue(profiles)
        profiles.startAfter.mockReturnValue(profiles)

        const notifications = {
          where: jest.fn(),
          get: jest.fn().mockResolvedValue({
            docs: [
              makeNotificationDoc({
                type: "testimony",
                isBillMatch: true,
                billId: "H1234",
                header: "A Bill",
                court: "193",
                position: "endorse"
              })
            ]
          })
        }
        notifications.where.mockReturnValue(notifications)
        const emailRef = {}
        const batch = {
          create: jest.fn(),
          update: jest.fn(),
          commit: jest.fn().mockResolvedValue(undefined)
        }
        const mockAuth = require("../firebase").auth
        mockAuth.getUser.mockResolvedValue({
          email: "reader@example.org",
          emailVerified: true
        })
        mockDb.batch.mockReturnValue(batch)
        mockDb.collection.mockImplementation((name: string) => {
          if (name === "profiles") return profiles
          if (name === "users/user1/userNotificationFeed") return notifications
          if (name === "emails") return { doc: () => emailRef }
          throw new Error(`Unexpected collection: ${name}`)
        })

        await deliverNotifications.run({
          scheduleTime: new Date().toISOString()
        })

        expect(batch.create).toHaveBeenCalledWith(
          emailRef,
          expect.objectContaining({
            to: ["reader@example.org"],
            message: expect.objectContaining({ subject })
          })
        )
        expect(batch.commit).toHaveBeenCalledTimes(1)
      }
    )

    // The server-side switch (environment.ts): a reader whose only news is a
    // bill that moved gets an email only where it is on.
    describe("a reader whose followed bill moved, and nothing else", () => {
      const originalSwitch = process.env.ISSUE_UPDATES
      const originalAlerts = process.env.BILL_CHANGE_ALERTS
      beforeEach(() => {
        delete process.env.BILL_CHANGE_ALERTS
      })
      afterEach(() => {
        if (originalSwitch === undefined) delete process.env.ISSUE_UPDATES
        else process.env.ISSUE_UPDATES = originalSwitch
        if (originalAlerts === undefined) delete process.env.BILL_CHANGE_ALERTS
        else process.env.BILL_CHANGE_ALERTS = originalAlerts
      })

      const deliver = async (news: object = {}) => {
        const profile = {
          id: "user1",
          ref: {},
          data: () => ({ notificationFrequency: "Daily" })
        }
        const profiles = {
          where: jest.fn(),
          limit: jest.fn(),
          startAfter: jest.fn(),
          get: jest
            .fn()
            .mockResolvedValueOnce({ empty: false, size: 1, docs: [profile] })
            .mockResolvedValueOnce({ empty: true, size: 0, docs: [] })
        }
        profiles.where.mockReturnValue(profiles)
        profiles.limit.mockReturnValue(profiles)
        profiles.startAfter.mockReturnValue(profiles)

        const when = new Date("2025-02-27")
        const moved = makeNotificationDoc({
          type: "bill",
          isBillMatch: true,
          isUserMatch: false,
          billId: "H1",
          header: "An Act about H1",
          court: "194",
          subheader: "House",
          bodyText: "Passed to be engrossed",
          timestamp: { toDate: () => when, toMillis: () => when.getTime() },
          delivered: false,
          ...news
        })
        // Like Firestore, the feed hands back only the kinds asked for.
        type Feed = {
          where: (field: string, op: string, value: unknown) => Feed
          get: () => Promise<{ docs: (typeof moved)[] }>
        }
        const feedOf = (docs: (typeof moved)[]): Feed => ({
          where: (field, op, value) =>
            field !== "notification.type"
              ? feedOf(docs)
              : feedOf(
                  docs.filter(doc => {
                    const { type } = doc.data().notification as {
                      type: string
                    }
                    return op === "in"
                      ? (value as string[]).includes(type)
                      : type === value
                  })
                ),
          get: async () => ({ docs })
        })
        const follows = {
          where: jest.fn(),
          get: jest.fn().mockResolvedValue({ docs: [] })
        }
        follows.where.mockReturnValue(follows)
        const batch = {
          create: jest.fn(),
          update: jest.fn(),
          commit: jest.fn().mockResolvedValue(undefined)
        }
        require("../firebase").auth.getUser.mockResolvedValue({
          email: "reader@example.org",
          emailVerified: true
        })
        mockDb.batch.mockReturnValue(batch)
        mockDb.collection.mockImplementation((name: string) => {
          if (name === "profiles") return profiles
          if (name === "users/user1/userNotificationFeed")
            return feedOf([moved])
          if (name === "users/user1/activeTopicSubscriptions") return follows
          if (name === "emails") return { doc: () => ({}) }
          throw new Error(`Unexpected collection: ${name}`)
        })

        await deliverNotifications.run({
          scheduleTime: new Date().toISOString()
        })
        return batch
      }

      it("gets no email while the switch is off, as before", async () => {
        delete process.env.ISSUE_UPDATES
        const batch = await deliver()
        expect(batch.create).not.toHaveBeenCalled()
        // Their next digest is still scheduled.
        expect(batch.update).toHaveBeenCalledTimes(1)
        expect(batch.commit).toHaveBeenCalledTimes(1)
      })

      it("gets an email once the switch is on", async () => {
        process.env.ISSUE_UPDATES = "on"
        const batch = await deliver()
        expect(batch.create).toHaveBeenCalledTimes(1)
        expect(batch.commit).toHaveBeenCalledTimes(1)
      })

      // The same of a reader whose only news is of a bill they testified
      // on, under that news's own switch.
      const reported = {
        type: "billChange",
        billChange: "favorable",
        newBillId: null,
        newBillTitle: null
      }

      it.each([[undefined], ["off"]])(
        "gets no email about a bill they testified on while BILL_CHANGE_ALERTS is %s",
        async value => {
          process.env.ISSUE_UPDATES = "on"
          if (value) process.env.BILL_CHANGE_ALERTS = value
          const batch = await deliver(reported)
          expect(batch.create).not.toHaveBeenCalled()
          expect(batch.update).toHaveBeenCalledTimes(1)
        }
      )

      // And of one whose only news is of testimony they cosigned, under the
      // switch for cosigns on bills.
      it.each([
        [undefined, 0],
        ["off", 0],
        ["on", 1]
      ])(
        "is told of an edit of testimony they cosigned while BILL_COSIGNS is %s: %d email",
        async (value, emails) => {
          const original = process.env.BILL_COSIGNS
          delete process.env.ISSUE_UPDATES
          if (value) process.env.BILL_COSIGNS = value
          else delete process.env.BILL_COSIGNS
          try {
            const batch = await deliver({
              type: "cosignedEdit",
              testimonyId: "t1",
              version: 3,
              position: "oppose",
              signedVersion: 2,
              signedPosition: "endorse",
              carriesOver: false
            })
            expect(batch.create).toHaveBeenCalledTimes(emails)
          } finally {
            if (original === undefined) delete process.env.BILL_COSIGNS
            else process.env.BILL_COSIGNS = original
          }
        }
      )

      it("gets an email about a bill they testified on once that switch is on", async () => {
        delete process.env.ISSUE_UPDATES
        process.env.BILL_CHANGE_ALERTS = "on"
        const batch = await deliver(reported)
        expect(batch.create).toHaveBeenCalledTimes(1)
        expect(batch.commit).toHaveBeenCalledTimes(1)
      })
    })
  })
})
