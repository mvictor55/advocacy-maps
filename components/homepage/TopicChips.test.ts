import { topicHref } from "./TopicChips"

describe("topicHref", () => {
  it("opens the topic's issues where the issues stand in for topic tags", () => {
    expect(
      topicHref("housing", { issuePages: true, issuesEverywhere: true })
    ).toBe("/issues#topic-housing")
  })

  it("opens the bills page with the topic's tags otherwise", () => {
    for (const on of [
      { issuePages: true, issuesEverywhere: false },
      { issuePages: false, issuesEverywhere: true },
      { issuePages: false, issuesEverywhere: false }
    ])
      expect(topicHref("housing", on)).toMatch(/^\/bills\?/)
  })
})
