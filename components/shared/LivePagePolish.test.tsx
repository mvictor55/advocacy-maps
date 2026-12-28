import "@testing-library/jest-dom"
import { render } from "@testing-library/react"
import { readFileSync } from "fs"
import { join } from "path"
import { BetaTag } from "./CommonComponents"
import { LivePagePolish } from "./LivePagePolish"

const mockFlags = { livePagePolish: true }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

// Under jest styled-components writes no page-wide styles, so a page-wide
// style is drawn here as a plain style element holding its rules.
jest.mock("styled-components", () => {
  const actual = jest.requireActual("styled-components")
  return {
    __esModule: true,
    ...actual,
    createGlobalStyle: (rules: TemplateStringsArray) =>
      function GlobalStyle() {
        return <style>{rules.join("").replace(/\s+/g, "")}</style>
      }
  }
})

/** Every style rule on the page, as styled-components wrote them. */
const styles = () =>
  Array.from(document.querySelectorAll("style"))
    .map(style => style.textContent)
    .join("\n")

/** A colour of the theme, as styles/bootstrap.scss sets it. */
const themeColour = (name: string) => {
  const scss = readFileSync(
    join(__dirname, "../../styles/bootstrap.scss"),
    "utf8"
  )
  const line = scss
    .split("\n")
    .find(written => written.startsWith(`$${name}: #`))
  if (!line) throw new Error(`no colour ${name}`)
  return line.slice(line.indexOf("#"), line.indexOf("#") + 7)
}

/** WCAG's contrast ratio of two colours written as "#rrggbb". */
const contrast = (a: string, b: string) => {
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5].map(i => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe("the BETA tag's colours", () => {
  it("are the page's ink on orange, and white where the page sets none", () => {
    render(<BetaTag>BETA</BetaTag>)
    expect(styles()).toContain("background:var(--bs-orange)")
    expect(styles()).toContain("color:var(--maple-beta-tag-ink,#fff)")
  })

  it("get MAPLE's blue-black ink where livePagePolish is on", () => {
    mockFlags.livePagePolish = true
    render(<LivePagePolish />)
    expect(styles()).toContain("--maple-beta-tag-ink:var(--maple-brand-dark);")
  })

  it("keep their white where it is off", () => {
    mockFlags.livePagePolish = false
    const { container } = render(<LivePagePolish />)
    expect(container).toBeEmptyDOMElement()
    expect(styles()).not.toContain("--maple-beta-tag-ink:var")
  })

  it("can be read in that ink, as they cannot in white", () => {
    const orange = themeColour("orange")
    expect(contrast("#ffffff", orange)).toBeLessThan(4.5)
    expect(
      contrast(themeColour("maple-brand-dark"), orange)
    ).toBeGreaterThanOrEqual(4.5)
  })
})

describe("muted text", () => {
  /** The page's own grey and the pale blue of a chosen row. */
  const grounds = ["#f7f7f7", "#e8efff"]

  it("is darker where livePagePolish is on, enough to be read", () => {
    mockFlags.livePagePolish = true
    render(<LivePagePolish />)
    const ink = /--maple-text-muted:(#[0-9a-f]{6});/.exec(styles())?.[1]
    expect(ink).toBeDefined()
    for (const ground of grounds)
      expect(contrast(ink as string, ground)).toBeGreaterThanOrEqual(4.5)
  })

  it("is the theme's grey, too pale on those grounds, where it is off", () => {
    mockFlags.livePagePolish = false
    render(<LivePagePolish />)
    expect(styles()).not.toContain("--maple-text-muted")
    for (const ground of grounds)
      expect(contrast(themeColour("maple-text-muted"), ground)).toBeLessThan(
        4.5
      )
  })
})

describe("white words on green tags", () => {
  it("can be read where livePagePolish is on, as they cannot on the site's green", () => {
    mockFlags.livePagePolish = true
    render(<LivePagePolish />)
    expect(contrast("#ffffff", themeColour("green"))).toBeLessThan(4.5)
    const green = /--maple-tag-green:(#[0-9a-f]{6});/.exec(styles())?.[1]
    expect(contrast("#ffffff", green as string)).toBeGreaterThanOrEqual(4.5)
    // "Video available" is Bootstrap's badge, which takes its green as numbers.
    const [r, g, b] = [1, 3, 5].map(i =>
      parseInt((green as string).slice(i, i + 2), 16)
    )
    expect(styles()).toContain(`--bs-success-rgb:${r},${g},${b};`)
  })
})
