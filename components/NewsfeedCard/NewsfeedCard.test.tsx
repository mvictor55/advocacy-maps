import "@testing-library/jest-dom"
import { Timestamp } from "firebase/firestore"
import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { NewsfeedCard } from "./NewsfeedCard"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

jest.mock("../featureFlags", () => ({
  flags: () => ({ ballotQuestions: true })
}))

jest.mock("components/links", () => ({
  maple: jest.requireActual("components/links").maple,
  External: jest.requireActual("components/links").External,
  Internal: ({
    href,
    children,
    className
  }: {
    href: string
    children: ReactNode
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  )
}))

// The profiles the reader can see, as the profile rules decide.
const mockVisible = new Set<string>()
jest.mock("components/db", () => ({
  ...jest.requireActual("components/db"),
  usePublicProfile: (uid?: string) => ({
    result: uid && mockVisible.has(uid) ? { uid } : undefined
  })
}))

// jsdom has no matchMedia; the testimony bodies ask it for the phone layout
beforeAll(() => {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
  })
})

describe("NewsfeedCard", () => {
  it("tells of a followed sub-issue's new bills, and links it and them", () => {
    render(
      <NewsfeedCard
        bodyText=""
        court="195"
        header="Home insurance"
        subIssue={{
          change: "added",
          issueId: "insurance",
          subIssueId: 5372,
          bills: [{ id: "H1234", title: "An Act relative to old roofs" }],
          billCount: 3
        }}
        timestamp={Timestamp.fromDate(new Date("2027-03-01"))}
        type="subIssue"
      />
    )
    expect(
      screen.getByRole("link", { name: "Home insurance" })
    ).toHaveAttribute("href", "/issues/195/insurance/5372")
    expect(screen.getByRole("link", { name: "H.1234" })).toHaveAttribute(
      "href",
      "/bills/195/H1234"
    )
    expect(screen.getByText("Old roofs")).toBeInTheDocument()
    expect(screen.getByText("newsfeed.sub_issue.added")).toBeInTheDocument()
    expect(screen.getByText("newsfeed.sub_issue.more")).toBeInTheDocument()
  })

  it("tells of a closed sub-issue without a link to its page", () => {
    render(
      <NewsfeedCard
        bodyText=""
        court="195"
        header="Lighthouses"
        subIssue={{
          change: "closed",
          issueId: "housing",
          subIssueId: 1,
          bills: [],
          billCount: 0
        }}
        timestamp={Timestamp.fromDate(new Date("2027-03-01"))}
        type="subIssue"
      />
    )
    expect(
      screen.queryByRole("link", { name: "Lighthouses" })
    ).not.toBeInTheDocument()
    expect(
      screen.getByText("newsfeed.sub_issue.closed_empty")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "newsfeed.sub_issue.issue" })
    ).toHaveAttribute("href", "/issues/195/housing")
  })

  const draft = {
    from: ["H1", "S1"],
    to: "H40",
    title: "An Act to insure roofs of any age",
    how: "replaced" as const,
    drafted: true,
    action: "Accompanied a new draft, see H40"
  }

  it("tells of a followed proposal's bills that went into another, with a link to unfollow", () => {
    render(
      <NewsfeedCard
        bodyText=""
        court="194"
        header="An Act to insure old roofs"
        movedOn={{
          group: "thread",
          path: "/issues/194/proposals/H1#follow",
          moves: [draft],
          moveCount: 2
        }}
        timestamp={Timestamp.fromDate(new Date("2026-03-01"))}
        type="movedOn"
      />
    )
    expect(screen.getByText("Insure old roofs")).toBeInTheDocument()
    expect(screen.getByText(/newsfeed\.moved_on\.draft/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "H.40" })).toHaveAttribute(
      "href",
      "/bills/194/H40"
    )
    expect(screen.getByText(/Insure roofs of any age/)).toBeInTheDocument()
    expect(screen.getByText("newsfeed.moved_on.more")).toBeInTheDocument()
    expect(
      screen.getByText(/newsfeed\.moved_on\.now\.thread/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "newsfeed.moved_on.unfollow" })
    ).toHaveAttribute("href", "/issues/194/proposals/H1#follow")
  })

  it("tells of one attached, under a followed sub-issue's own name", () => {
    render(
      <NewsfeedCard
        bodyText=""
        court="194"
        header="Home, property and flood insurance"
        movedOn={{
          group: "subIssue",
          path: "/issues/194/insurance/5372#follow",
          moves: [{ ...draft, how: "attached", drafted: false }],
          moveCount: 1
        }}
        timestamp={Timestamp.fromDate(new Date("2026-03-01"))}
        type="movedOn"
      />
    )
    expect(
      screen.getByText("Home, property and flood insurance")
    ).toBeInTheDocument()
    expect(screen.getByText(/newsfeed\.moved_on\.attached/)).toBeInTheDocument()
    expect(
      screen.getByText(/newsfeed\.moved_on\.now\.subIssue/)
    ).toBeInTheDocument()
    expect(screen.queryByText("newsfeed.moved_on.more")).not.toBeInTheDocument()
  })

  it("tells of bills taken out of a followed proposal, who decided and why", () => {
    const taken = {
      bills: ["H4097"],
      title: "An Act on voting by noncitizens",
      path: "/issues/194/proposals/H4097#follow",
      by: "ai" as const,
      checked: false,
      why: "H.4096 is about age, and H.4097 about citizenship."
    }
    const card = (takenOut: (typeof taken)[]) => (
      <NewsfeedCard
        bodyText=""
        court="194"
        header="An Act on voting at 16"
        takenOut={{ path: "/issues/194/proposals/H4096", takenOut }}
        timestamp={Timestamp.fromDate(new Date("2027-01-08"))}
        type="takenOut"
      />
    )
    const { rerender } = render(card([taken]))
    expect(
      screen.getByRole("link", { name: "On voting at 16" })
    ).toHaveAttribute("href", "/issues/194/proposals/H4096")
    expect(screen.getByText(/taken_out\.by_ai/)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "newsfeed.taken_out.unfollow" })
    ).toHaveAttribute("href", "/issues/194/proposals/H4097#follow")
    expect(screen.queryByText(/newsfeed\.follow$/)).toBeNull()

    rerender(
      card([taken, { ...taken, path: "/other#follow", title: "An Act on X" }])
    )
    expect(
      screen.getAllByRole("link", { name: /taken_out\.unfollow_one_of/ })
    ).toHaveLength(2)
  })

  describe("a bill that carries a proposal the reader follows", () => {
    const item = (more = {}) => ({
      name: "An Act to build homes",
      path: "/issues/194/proposals/H1",
      through: null,
      says: "Part of this is in the supplemental budget: 10 of 16 sections.",
      differs: "",
      about: "",
      isOut: false,
      found: "compared" as const,
      checked: false,
      ...more
    })
    const show = (items: ReturnType<typeof item>[], more = {}) =>
      render(
        <NewsfeedCard
          bodyText=""
          court="194"
          header="An Act to build homes"
          carried={{
            change: "law",
            path: "/issues/194/proposals/H1",
            bodyText: "The supplemental budget, H.300, became law.",
            billId: "H300",
            items,
            itemCount: items.length,
            morePath: "/issues/194/omnibus/budget",
            who: "Not checked by a person yet.",
            ...more
          }}
          timestamp={Timestamp.fromDate(new Date("2027-01-08"))}
          type="carried"
        />
      )

    it("says how much is there and where that comes from, and links both", () => {
      show([item({ differs: "It ends in 2030." })])
      expect(screen.getByRole("link", { name: "Build homes" })).toHaveAttribute(
        "href",
        "/issues/194/proposals/H1"
      )
      expect(screen.getByText(/became law\./)).toBeInTheDocument()
      expect(screen.getByText(/10 of 16 sections/)).toHaveTextContent(
        /carried\.differs/
      )
      expect(
        screen.getByRole("link", { name: "newsfeed.carried.read" })
      ).toHaveAttribute("href", "/bills/194/H300")
      expect(
        screen.getByText(/Not checked by a person yet/)
      ).toBeInTheDocument()
      expect(
        screen.getByRole("link", { name: "newsfeed.carried.report" })
      ).toBeInTheDocument()
    })

    it("names each of several, its sub-issue, and where the rest are", () => {
      show(
        [
          item(),
          item({
            name: "An Act relative to rent",
            path: "/issues/194/proposals/H2",
            through: "Rent and eviction"
          })
        ],
        { itemCount: 7 }
      )
      expect(screen.getByRole("link", { name: "Rent" })).toHaveAttribute(
        "href",
        "/issues/194/proposals/H2"
      )
      expect(screen.getByText(/carried\.through/)).toBeInTheDocument()
      expect(
        screen.getByRole("link", { name: "newsfeed.carried.all" })
      ).toHaveAttribute("href", "/issues/194/omnibus/budget")
    })

    it("says once which sub-issue brought all of them", () => {
      const through = "Rent and eviction"
      show([
        item({ through }),
        item({ through, path: "/issues/194/proposals/H2" })
      ])
      expect(screen.getByText(/carried\.through_all/)).toBeInTheDocument()
      expect(screen.queryByText(/carried\.through /)).toBeNull()
    })

    it("is a sentence for a correction", () => {
      show([], {
        change: "wrong",
        bodyText: "A correction: that was a mistake.",
        who: ""
      })
      expect(screen.getByText(/A correction/)).toBeInTheDocument()
      expect(
        screen.queryByRole("link", { name: "newsfeed.carried.read" })
      ).toBeNull()
    })
  })

  describe("a bill the reader follows that a committee changed", () => {
    const told = (billChange: object, court = "194") =>
      render(
        <NewsfeedCard
          billChange={{
            kind: "newNumber",
            newBillId: null,
            newBillTitle: null,
            ...billChange
          }}
          billId="H1"
          bodyText="Accompanied a new draft, see H40"
          court={court}
          header="An Act to insure old roofs"
          isBillMatch
          subheader="House"
          timestamp={Timestamp.fromDate(new Date("2026-03-01"))}
          type="bill"
          isNewsfeed="true"
        />
      )

    it("names the bill and its new number, and links both", () => {
      told({
        newBillId: "H40",
        newBillTitle: "An Act to insure roofs of any age"
      })
      expect(screen.getByRole("link", { name: "H.1" })).toHaveAttribute(
        "href",
        "/bills/194/H1"
      )
      expect(screen.getByText("An Act to insure old roofs")).toBeInTheDocument()
      expect(screen.getByRole("link", { name: "H.40" })).toHaveAttribute(
        "href",
        "/bills/194/H40"
      )
      expect(screen.getByText(/Insure roofs of any age/)).toBeInTheDocument()
      expect(
        screen.getByText("newsfeed.bill_change.new_number")
      ).toBeInTheDocument()
      expect(
        screen.getByText("newsfeed.bill_change.record")
      ).toBeInTheDocument()
      expect(
        screen.getByText("newsfeed.bill_change.next_open")
      ).toBeInTheDocument()
      expect(screen.getByText(/newsfeed.follow/)).toBeInTheDocument()
    })

    it("does not offer testimony on a session that has ended", () => {
      told({ newBillId: "H40" }, "193")
      expect(screen.getByText("newsfeed.bill_change.next")).toBeInTheDocument()
      expect(
        screen.queryByText("newsfeed.bill_change.next_open")
      ).not.toBeInTheDocument()
    })

    it.each(["favorable", "adverse", "study"])(
      "says what a %s report is",
      kind => {
        told({ kind })
        expect(
          screen.getByText(`newsfeed.bill_change.${kind}`)
        ).toBeInTheDocument()
        expect(
          screen.queryByText(/newsfeed.bill_change.next/)
        ).not.toBeInTheDocument()
      }
    )
  })

  describe("testimony the reader cosigned that its author edited", () => {
    const told = (cosignedEdit: object) =>
      render(
        <NewsfeedCard
          authorUid="ana"
          billId="H1"
          bodyText=""
          cosignedEdit={{
            position: "endorse",
            signedPosition: "endorse",
            signedVersion: 2,
            carriesOver: true,
            ...cosignedEdit
          }}
          court="194"
          header="An Act to insure old roofs"
          subheader="Ana Lee"
          testimonyId="t1"
          timestamp={Timestamp.fromDate(new Date("2026-03-01"))}
          type="cosignedEdit"
          isNewsfeed="true"
        />
      )
    const link = (name: string) => screen.getByRole("link", { name })

    it("says the cosign still counts, and links both versions", () => {
      told({})
      expect(screen.getByText("Ana Lee")).toBeInTheDocument()
      expect(screen.getByText(/cosigned_edit.title$/)).toBeInTheDocument()
      expect(link("H.1")).toHaveAttribute("href", "/bills/194/H1")
      expect(
        screen.getByText("newsfeed.cosigned_edit.kept.endorse")
      ).toBeInTheDocument()
      expect(link("newsfeed.cosigned_edit.read_now")).toHaveAttribute(
        "href",
        "/testimony/t1"
      )
      expect(link("newsfeed.cosigned_edit.read_signed")).toHaveAttribute(
        "href",
        "/testimony/t1/2"
      )
      // It is not news of something they follow.
      expect(screen.queryByText(/newsfeed.follow/)).not.toBeInTheDocument()
      expect(screen.queryByText(/newsfeed.notFollow/)).not.toBeInTheDocument()
    })

    it("says what a change of sides does to the cosign", () => {
      told({ position: "oppose", carriesOver: false })
      expect(screen.getByText(/cosigned_edit.title_sides/)).toBeInTheDocument()
      expect(
        screen.getByText(/cosigned_edit.was.endorse.*cosigned_edit.now.oppose/)
      ).toBeInTheDocument()
      expect(
        screen.getByText("newsfeed.cosigned_edit.not_carried")
      ).toBeInTheDocument()
    })

    it("says so where the author changed sides and back", () => {
      told({ carriesOver: false })
      expect(
        screen.getByText("newsfeed.cosigned_edit.returned")
      ).toBeInTheDocument()
      expect(
        screen.getByText("newsfeed.cosigned_edit.not_carried")
      ).toBeInTheDocument()
    })
  })

  it("renders ballot-question updates with the follow reason and destination link", () => {
    render(
      <NewsfeedCard
        ballotQuestionId="25-14"
        ballotStatus="expectedOnBallot"
        bodyText=""
        header="Question 1: Should we do the thing?"
        isBallotQuestionMatch={true}
        timestamp={Timestamp.fromDate(new Date("2025-03-01"))}
        type="ballotQuestion"
      />
    )

    expect(screen.getByText("newsfeed.follow")).toBeInTheDocument()
    expect(
      screen.getAllByText("Question 1: Should we do the thing?")
    ).toHaveLength(2)
    expect(screen.getByText(/Status updated to:/)).toBeInTheDocument()
    expect(screen.getByText("expectedOnBallot")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "View ballot question" })
    ).toHaveAttribute("href", "/ballotQuestions/25-14")
  })

  const testimony = {
    authorUid: "author1",
    billId: "S2581",
    bodyText: "Keep the Senate's phone rules.",
    court: "194",
    header: "An Act relative to student learning",
    isBillMatch: false,
    isUserMatch: true,
    subheader: "Alice",
    testimonyId: "t1",
    timestamp: Timestamp.fromDate(new Date("2025-03-01")),
    type: "testimony",
    userRole: "user"
  }

  it("says what a bill is followed through, where it was not followed itself", () => {
    const bill = {
      ...testimony,
      type: "bill",
      isBillMatch: true,
      isUserMatch: false
    }
    const { rerender } = render(<NewsfeedCard {...bill} />)
    const reason = () =>
      screen
        .getByText("newsfeed.follow", { exact: false })
        .closest(".card-title")!
    expect(reason()).not.toHaveTextContent("newsfeed.through")
    rerender(
      <NewsfeedCard
        {...bill}
        followedThrough={{ type: "subIssue", name: "Zoning & Chapter 40B" }}
      />
    )
    expect(reason()).toHaveTextContent("S.2581newsfeed.through")

    // A proposal is what the bill is part of.
    rerender(
      <NewsfeedCard
        {...bill}
        followedThrough={{ type: "thread", name: "Insure old roofs" }}
      />
    )
    expect(reason()).toHaveTextContent("S.2581newsfeed.through_proposal")
  })

  it("tells an author of a co-sign as theirs, and not of what they follow", () => {
    render(
      <NewsfeedCard
        {...testimony}
        cosignOf={{ authorName: "Bea", content: "Please pass it." }}
        isAuthorMatch
        isBillMatch
        position="endorse"
      />
    )
    expect(screen.getByText(/newsfeed.your_cosign/)).toBeInTheDocument()
    expect(screen.queryByText(/newsfeed.billCosign /)).not.toBeInTheDocument()
    expect(screen.queryByText(/newsfeed.follow/)).not.toBeInTheDocument()
    expect(screen.queryByText(/newsfeed.notFollow/)).not.toBeInTheDocument()
  })

  it("leads conference testimony to its conference with the stance in words", () => {
    render(
      <NewsfeedCard
        {...testimony}
        conferenceId="student-learning-and-mental-health"
        position="passSenateVersion"
      />
    )

    expect(screen.getByText("newsfeed.conferenceInput")).toBeInTheDocument()
    expect(
      screen.getByText("input.position.passSenateVersion.long")
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "S.2581" })).toHaveAttribute(
      "href",
      "/conferences/194/student-learning-and-mental-health"
    )
    expect(
      screen.getByRole("link", { name: "newsfeed.viewConferenceInput" })
    ).toHaveAttribute(
      "href",
      "/conferences/194/student-learning-and-mental-health#input"
    )
    expect(document.querySelector("img[src^='/thumbs-']")).toBeNull()
    expect(document.querySelector("a[href^='/bills/']")).toBeNull()
    expect(document.querySelector("a[href^='/testimony/']")).toBeNull()
  })

  it("says a reader follows the conference, by name, when that is the match", () => {
    render(
      <NewsfeedCard
        {...testimony}
        isUserMatch={false}
        isConferenceMatch={true}
        conferenceId="phones"
        conferenceName="Phone-Free Schools"
        position="passSomething"
      />
    )

    const reason = screen.getByText("newsfeed.follow").closest(".card-title")!
    expect(reason).toHaveTextContent("newsfeed.followPhone-Free Schools")
    expect(reason).not.toHaveTextContent("Alice")
  })

  it("names the conference and the author when the reader follows both", () => {
    render(
      <NewsfeedCard
        {...testimony}
        isConferenceMatch={true}
        conferenceId="phones"
        conferenceName={null}
        position="passSomething"
      />
    )

    // With no name stored, the conference goes by its bill's title.
    const titles = Array.from(document.querySelectorAll(".card-title"))
    expect(titles.map(t => t.textContent)).toContain(
      "newsfeed.followAn Act relative to student learningnewsfeed.andAlice"
    )
  })

  describe("a cosign", () => {
    const cosignOf = {
      authorName: "Grace",
      content: "Pass a strong final bill this session."
    }
    const quoted = () => document.querySelector("blockquote")

    it("is tagged, with its own line first and the cosigned input under it", () => {
      render(
        <NewsfeedCard
          {...testimony}
          bodyText="As a parent, this matters to me."
          conferenceId="phones"
          cosignOf={cosignOf}
          position="passSomething"
        />
      )

      expect(screen.getByText("newsfeed.cosigned")).toBeInTheDocument()
      expect(screen.getByText("newsfeed.conferenceCosign")).toBeInTheDocument()
      expect(screen.queryByText("newsfeed.conferenceInput")).toBeNull()
      const line = screen.getByText('"As a parent, this matters to me."')
      const credit = screen.getByText("newsfeed.cosignedInput")
      expect(
        line.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(quoted()).toHaveTextContent(cosignOf.content)
    })

    it("shows the cosigned input without an empty quote when it has no line", () => {
      render(
        <NewsfeedCard
          {...testimony}
          bodyText=""
          conferenceId="phones"
          cosignOf={cosignOf}
          position="passSomething"
        />
      )

      expect(screen.getByText("newsfeed.cosigned")).toBeInTheDocument()
      expect(screen.queryByText('""')).toBeNull()
      expect(screen.getByText("newsfeed.cosignedInput")).toBeInTheDocument()
      expect(quoted()).toHaveTextContent(cosignOf.content)
    })

    it("isn't tagged on input that cosigns nothing", () => {
      render(
        <NewsfeedCard
          {...testimony}
          conferenceId="phones"
          position="passSomething"
        />
      )

      expect(screen.queryByText("newsfeed.cosigned")).toBeNull()
      expect(screen.getByText("newsfeed.conferenceInput")).toBeInTheDocument()
      expect(quoted()).toBeNull()
    })
  })

  it("keeps bill testimony on its bill, testimony page and thumbs", () => {
    render(<NewsfeedCard {...testimony} position="endorse" />)

    expect(screen.getByText("newsfeed.endorsed")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "S.2581" })).toHaveAttribute(
      "href",
      "/bills/194/S2581"
    )
    expect(
      screen.getByRole("link", { name: "newsfeed.viewFullTestimony" })
    ).toHaveAttribute("href", "/testimony/t1")
    expect(
      document.querySelector("img[src='/thumbs-endorse.svg']")
    ).not.toBeNull()
  })

  // Every card once read "endorsed", so testimony against a bill was reported
  // as support for it.
  it.each([
    ["endorse", "newsfeed.endorsed"],
    ["oppose", "newsfeed.opposed"],
    ["neutral", "newsfeed.testified"],
    [undefined, "newsfeed.testified"]
  ])("words the headline by the stance: %s", (position, headline) => {
    render(<NewsfeedCard {...testimony} position={position} />)

    for (const words of [
      "newsfeed.endorsed",
      "newsfeed.opposed",
      "newsfeed.testified"
    ])
      expect(screen.queryAllByText(words)).toHaveLength(
        words === headline ? 1 : 0
      )
    expect(screen.getByText(/newsfeed\.testimonyPost/)).toBeInTheDocument()
  })

  describe("a cosign of bill testimony", () => {
    const cosignOf = {
      authorName: "Grace",
      content: "This bill would help families like mine."
    }

    it("says it is a cosign, with the note first and the testimony under it", () => {
      render(
        <NewsfeedCard
          {...testimony}
          bodyText="I agree with every word."
          cosignOf={cosignOf}
          position="endorse"
        />
      )

      expect(screen.getByText("newsfeed.billCosign")).toBeInTheDocument()
      expect(screen.queryByText("newsfeed.endorsed")).toBeNull()
      expect(screen.getByText("newsfeed.billCosigned")).toBeInTheDocument()
      const note = screen.getByText('"I agree with every word."')
      const credit = screen.getByText("newsfeed.cosignedTestimony")
      expect(
        note.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(document.querySelector("blockquote")).toHaveTextContent(
        cosignOf.content
      )
      expect(screen.getByRole("link", { name: "S.2581" })).toHaveAttribute(
        "href",
        "/bills/194/S2581"
      )
    })

    it("shows no empty quote when the cosign has no note", () => {
      render(
        <NewsfeedCard
          {...testimony}
          bodyText=""
          cosignOf={cosignOf}
          position="endorse"
        />
      )

      expect(screen.getByText("newsfeed.billCosigned")).toBeInTheDocument()
      expect(screen.queryByText('""')).toBeNull()
      expect(document.querySelector("blockquote")).toHaveTextContent(
        cosignOf.content
      )
    })
  })

  describe("the author's name", () => {
    afterEach(() => mockVisible.clear())

    it("links to the profile where the reader can see it", () => {
      mockVisible.add("author1")
      render(<NewsfeedCard {...testimony} />)
      expect(screen.getByRole("link", { name: "Alice" })).toHaveAttribute(
        "href",
        "/profile?id=author1"
      )
    })

    it("is plain for a private author", () => {
      render(<NewsfeedCard {...testimony} />)
      expect(screen.getByText("Alice")).toBeInTheDocument()
      expect(
        screen.queryByRole("link", { name: "Alice" })
      ).not.toBeInTheDocument()
    })
  })
})
