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

jest.mock("./loadCosignParent", () => ({ loadCosignParent: jest.fn() }))
const load = loadCosignParent as jest.Mock

const cosign = { cosignOfId: "t-rosa", cosignOfAuthorUid: "rosa" }

describe("CosignLabel", () => {
  beforeEach(() => load.mockReset())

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
})
