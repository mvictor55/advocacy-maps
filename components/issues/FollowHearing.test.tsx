import { render } from "@testing-library/react"
import { FollowHearing } from "./FollowHearing"

const mockGroup = jest.fn((_: { name: string }) => null)
jest.mock("./FollowGroup", () => ({
  FollowGroup: (props: { name: string }) => mockGroup(props)
}))
jest.mock("../shared/FollowingQueries", () => ({ hearingTopicName: () => "" }))

/** What the log-in page is told a signed-out reader asked to follow. */
const nameGiven = (hearingId: number, name: string) => {
  mockGroup.mockClear()
  render(
    <FollowHearing
      hearing={{
        court: 194,
        issueId: "housing",
        hearingId,
        name,
        startsAt: 1760544000000,
        billIds: ["S966"]
      }}
      heardCount={1}
    />
  )
  return mockGroup.mock.calls[0][0].name
}

describe("FollowHearing", () => {
  it("goes by the plain name its page is headed with", () => {
    expect(nameGiven(5419, "Seasonal Communities, EOHLC, Misc")).toBe(
      "Emergency shelter and seasonal communities"
    )
  })

  it("goes by the committee's title where it has no plain name", () => {
    expect(nameGiven(1, "Public construction")).toBe("Public construction")
  })
})
