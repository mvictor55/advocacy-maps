/** @jest-environment node */
import { readdirSync, readFileSync, statSync } from "fs"
import { join } from "path"
import { getServerSideProps } from "../../pages/committees/[court]/[code]"

jest.mock("components/featureFlags", () => ({
  flags: () => ({ committeePages: true })
}))
jest.mock("components/committees/load", () => ({
  loadCommittee: async (court: number, code: string) => ({ court, code })
}))
jest.mock("components/committees/CommitteePage", () => ({}))
jest.mock("components/page", () => ({ createPage: () => null }))

/** The words files a page sends, by name. */
const wordsOf = async (code: string): Promise<Record<string, unknown>> => {
  const result: any = await getServerSideProps({
    params: { court: "194", code },
    query: {},
    locale: "en",
    res: { setHeader: () => {} }
  } as any)
  return result.props._nextI18Next.initialI18nStore.en
}

const onDisk = (file: string) =>
  JSON.parse(readFileSync(join("public/locales/en", `${file}.json`), "utf8"))

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })

/**
 * When someone moves between pages, next-i18next adds only the words files the
 * browser does not have by name. So a page that sends part of a file leaves
 * every later page with that part, and raw labels in place of the rest.
 */
describe("the words a page sends", () => {
  it.each(["H34", "J28"])("are whole files, on committee %s", async code => {
    const files = await wordsOf(code)
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining(["billPage", "committeeWork", "issues"])
    )
    for (const [file, words] of Object.entries(files))
      expect({ file, words }).toEqual({ file, words: onDisk(file) })
  })

  it("are never changed by a page before it sends them", () => {
    // Reading a word from the store is fine; building another store is not.
    const rewrites = ["components", "pages"]
      .flatMap(sources)
      .filter(path => /initialI18nStore\s*:/.test(readFileSync(path, "utf8")))
    expect(rewrites).toEqual([])
  })
})
