import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { CosignLabel } from "./CosignLabel"
import { loadCosignParent } from "./loadCosignParent"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

let mockUid: string | undefined
jest.mock("components/auth", () => ({
  useAuth: () => ({ user: mockUid ? { uid: mockUid } : null })
}))

jest.mock("./loadCosignParent", () => ({ loadCosignParent: jest.fn() }))
const load = loadCosignParent as jest.Mock

const cosign = {
  authorUid: "ben",
  cosignOfId: "t-rosa",
  cosignOfAuthorUid: "rosa",
  cosignOfVersion: 2
}
const edited = () => screen.queryByTestId("cosign-edited")

describe("CosignLabel", () => {
  beforeEach(() => {
    load.mockReset()
    mockUid = undefined
  })

  it("shows nothing, and reads nothing, on testimony that is not a cosign", () => {
    const { container } = render(<CosignLabel testimony={{}} />)
    expect(container).toBeEmptyDOMElement()
    expect(load).not.toHaveBeenCalled()
  })

  it("names whose testimony was cosigned and links to it", async () => {
    load.mockResolvedValue({ fullName: "Rosa Quill" })
    render(<CosignLabel testimony={cosign} />)
    const link = await screen.findByRole("link", {
      name: 'cosign.label {"name":"Rosa Quill"}'
    })
    expect(link).toHaveAttribute("href", "/testimony/t-rosa")
    expect(load).toHaveBeenCalledWith("rosa", "t-rosa")
  })

  it("says so when the cosigned testimony has been removed", async () => {
    load.mockResolvedValue(undefined)
    render(<CosignLabel testimony={cosign} />)
    expect(await screen.findByText("cosign.labelGone")).toBeInTheDocument()
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("says nothing of an edit where they signed the version there is", async () => {
    load.mockResolvedValue({ fullName: "Rosa Quill", version: 2 })
    render(<CosignLabel testimony={cosign} />)
    await screen.findByRole("link")
    expect(edited()).toBeNull()
  })

  it("says it was edited since they signed, linked to the version they signed", async () => {
    load.mockResolvedValue({ fullName: "Rosa Quill", version: 4 })
    render(<CosignLabel testimony={cosign} />)
    expect(
      await screen.findByRole("link", { name: "cosign.edited.they" })
    ).toHaveAttribute("href", "/testimony/t-rosa/2")
    expect(edited()).not.toHaveTextContent("changedSides")
  })

  it("says so where its author has changed sides, and speaks to the cosigner", async () => {
    mockUid = "ben"
    load.mockResolvedValue({
      fullName: "Rosa Quill",
      version: 4,
      cosignsFromVersion: 3
    })
    render(<CosignLabel testimony={cosign} />)
    expect(
      await screen.findByRole("link", { name: "cosign.edited.you" })
    ).toBeInTheDocument()
    expect(edited()).toHaveTextContent(
      "cosign.edited.you. cosign.changedSides.you"
    )
  })
})
