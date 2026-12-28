/** @jest-environment node */
const mockFlags = { legislators: true }
jest.mock("components/featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("components/LegislatorProfile", () => ({
  LegislatorDirectory: () => null
}))
jest.mock("components/page", () => ({ createPage: (page: unknown) => page }))
jest.mock("next-i18next/serverSideTranslations", () => ({
  serverSideTranslations: async (locale: string, namespaces: string[]) => ({
    locale,
    namespaces
  })
}))

import { getStaticProps } from "../../pages/legislators/index"

afterEach(() => {
  mockFlags.legislators = true
})

test("/legislators is not found with the flag off", async () => {
  mockFlags.legislators = false
  expect(await getStaticProps({ locale: "en" })).toEqual({ notFound: true })
})

test("/legislators loads the wording its parts need", async () => {
  const result = await getStaticProps({ locale: "en" })

  expect(result).toEqual({
    props: {
      locale: "en",
      namespaces: expect.arrayContaining([
        "common",
        "footer",
        "legislators",
        // The breadcrumb's.
        "learn",
        // The address lookup's.
        "getStarted",
        "editProfile"
      ])
    }
  })
})
