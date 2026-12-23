import "@testing-library/jest-dom"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { fetchTranscriptionData } from "../hearing/hearing"
import { HearingSearch } from "./HearingSearch"
import type { IssueHearing } from "./types"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))
jest.mock("../hearing/hearing", () => ({
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: (ms: number) => `at-${ms}`,
  formatTotalSeconds: (ms: number) => String(Math.floor(ms / 1000))
}))

const hearing = (transcripts: IssueHearing["transcripts"]): IssueHearing => ({
  id: "hearing-7",
  eventId: 7,
  startsAt: 0,
  committeeName: null,
  transcripts
})

const paragraph = (start: number, text: string) => ({
  start,
  end: start + 1000,
  confidence: 1,
  text
})

const search = (query: string) => {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: query } })
  fireEvent.submit(screen.getByRole("search"))
}

beforeEach(() => {
  jest.resetAllMocks()
  ;(fetchTranscriptionData as jest.Mock).mockImplementation(async id =>
    id === "tr-1"
      ? [
          paragraph(5000, "Thank you, Chair. We run a health center."),
          paragraph(65000, "Nothing about that here.")
        ]
      : [paragraph(9000, "Our Health Center trains nurse practitioners.")]
  )
})

describe("HearingSearch", () => {
  it("renders nothing for a hearing with no transcript", () => {
    const { container } = render(
      <HearingSearch hearing={hearing([])} inputId="x" />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("reads no transcript until someone searches", () => {
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    expect(fetchTranscriptionData).not.toHaveBeenCalled()
  })

  it("finds passages across the hearing's videos and opens each at its moment", async () => {
    render(
      <HearingSearch
        hearing={hearing([
          { video: 1, transcriptionId: "tr-1" },
          { video: 3, transcriptionId: "tr-3" }
        ])}
        inputId="x"
      />
    )
    search("health center")

    expect(
      await screen.findByText('said.count {"count":2}')
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "at-5000" })).toHaveAttribute(
      "href",
      "/hearing/7?v=1&t=5"
    )
    expect(screen.getByRole("link", { name: "at-9000" })).toHaveAttribute(
      "href",
      "/hearing/7?v=3&t=9"
    )
    // The words found are marked as the speaker said them.
    expect(screen.getByText("Health").tagName).toBe("MARK")
  })

  it("reads the transcripts once, however many searches", async () => {
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    search("chair")
    await screen.findByText('said.count {"count":1}')
    search("nothing")
    await screen.findByText("Nothing", { selector: "mark" })
    expect(fetchTranscriptionData).toHaveBeenCalledTimes(1)
  })

  it("says when nothing matches", async () => {
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    search("zoning")
    expect(await screen.findByText("said.none")).toBeInTheDocument()
  })

  it("shows the first few passages and sends the rest to the hearing's page", async () => {
    ;(fetchTranscriptionData as jest.Mock).mockResolvedValue(
      Array.from({ length: 9 }, (_, i) => paragraph(i * 1000, `dental ${i}`))
    )
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    search("dental")
    expect(await screen.findByText('said.more {"count":3}')).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(6)
    expect(
      screen.getByRole("link", { name: "said.more_link" })
    ).toHaveAttribute("href", "/hearing/7")
  })

  it("says when the transcript can't be read, and tries again on the next search", async () => {
    ;(fetchTranscriptionData as jest.Mock).mockRejectedValueOnce(new Error("x"))
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    search("chair")
    expect(await screen.findByText("said.failed")).toBeInTheDocument()
    search("chair")
    await waitFor(() =>
      expect(screen.getByText('said.count {"count":1}')).toBeInTheDocument()
    )
  })

  it("runs a search it offers by name, and shows what was asked", async () => {
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
        suggestions={["health", "867"]}
      />
    )
    expect(fetchTranscriptionData).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "health" }))
    await waitFor(() =>
      expect(screen.getByText('said.count {"count":1}')).toBeInTheDocument()
    )
    expect(screen.getByRole("searchbox")).toHaveValue("health")
  })

  it("offers nothing where no searches are given", () => {
    render(
      <HearingSearch
        hearing={hearing([{ video: 1, transcriptionId: "tr-1" }])}
        inputId="x"
      />
    )
    expect(screen.queryByText("said.try")).not.toBeInTheDocument()
  })
})
