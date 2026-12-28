import { render } from "@testing-library/react"
import type { ReactNode } from "react"
import { PageHead } from "./PageHead"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("next/router", () => ({
  useRouter: () => ({ asPath: "/ponds/7?tab=keepers", isFallback: false })
}))
// The tags as a page's own markup, where they can be read.
jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <>{children}</>
}))

const content = (selector: string) =>
  document.querySelector(selector)?.getAttribute("content") ?? null

const SITE = "https://www.mapletestimony.org"

describe("the picture a shared link shows", () => {
  it("is none for a page that names none, as before", () => {
    render(<PageHead titleI18nKey="titles.bill" pageProps={{}} />)
    expect(content('meta[property="og:image"]')).toBeNull()
    expect(content('meta[name="twitter:card"]')).toBe("summary")
  })

  it("is a file of the site's, by its whole address", () => {
    render(
      <PageHead
        head={() => ({ title: "Ponds", image: "/maple-logo.png" })}
        pageProps={{}}
      />
    )
    expect(content('meta[property="og:image"]')).toBe(`${SITE}/maple-logo.png`)
    // Shown small beside the title, so no size is claimed for it.
    expect(content('meta[property="og:image:width"]')).toBeNull()
    expect(content('meta[name="twitter:card"]')).toBe("summary")
    expect(content('meta[property="og:url"]')).toBe(`${SITE}/ponds/7`)
  })

  it("is a picture kept elsewhere, by the address given", () => {
    const portrait = "https://example.org/portraits/RQA1.jpg"
    render(<PageHead head={() => ({ image: portrait })} pageProps={{}} />)
    expect(content('meta[property="og:image"]')).toBe(portrait)
  })

  it("is the share picture, full width, on a page made to be shared", () => {
    render(
      <PageHead
        share={{
          titleI18nKey: "titles.newsletter",
          descriptionI18nKey: "newsletter:share_description",
          path: "/newsletter",
          image: "/newsletter-share.png"
        }}
        pageProps={{}}
      />
    )
    expect(content('meta[property="og:image"]')).toBe(
      `${SITE}/newsletter-share.png`
    )
    expect(content('meta[property="og:image:width"]')).toBe("1200")
    expect(content('meta[name="twitter:card"]')).toBe("summary_large_image")
  })
})
