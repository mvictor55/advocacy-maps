import type { TFunction } from "next-i18next"
import common from "../../public/locales/en/common.json"
import { hearingHead } from "./hearingHead"

// The real wording, as the page's head reads it from common.json.
const t = ((key: string, vars: Record<string, unknown> = {}) => {
  const found = key.split(".").reduce((o: any, part) => o?.[part], common)
  return typeof found === "string"
    ? found.replace(/{{(\w+)}}/g, (_, v) => String(vars[v]))
    : key
}) as unknown as TFunction

describe("the hearing page's title", () => {
  it("names the committee and the day", () => {
    expect(
      hearingHead(
        {
          committeeName: "Joint Committee on Ponds",
          hearingDate: "2025-06-04T13:00:00.000-04:00"
        },
        t
      )
    ).toEqual({ title: "Joint Committee on Ponds hearing, June 4, 2025" })
  })

  it("gives the day at the State House, whatever the reader's clock", () => {
    // Late evening in Boston is already the next day in UTC.
    expect(
      hearingHead(
        {
          committeeName: "Joint Committee on Ponds",
          hearingDate: "2025-06-04T22:30:00.000-04:00"
        },
        t
      ).title
    ).toBe("Joint Committee on Ponds hearing, June 4, 2025")
    expect(
      hearingHead(
        {
          committeeName: "Joint Committee on Ponds",
          hearingDate: "2025-06-05T02:30:00.000Z"
        },
        t
      ).title
    ).toBe("Joint Committee on Ponds hearing, June 4, 2025")
  })

  it("names the committee alone where the record has no day", () => {
    expect(
      hearingHead(
        { committeeName: " Joint Committee on Ponds ", hearingDate: null },
        t
      )
    ).toEqual({ title: "Joint Committee on Ponds hearing" })
    expect(
      hearingHead(
        { committeeName: "Joint Committee on Ponds", hearingDate: "soon" },
        t
      )
    ).toEqual({ title: "Joint Committee on Ponds hearing" })
  })

  it("names the day alone where the record has no committee", () => {
    expect(
      hearingHead(
        { committeeName: "  ", hearingDate: "2025-06-04T13:00:00.000-04:00" },
        t
      )
    ).toEqual({ title: "Hearing on June 4, 2025" })
  })

  it("leaves the page's general title where the record has neither", () => {
    expect(hearingHead({ committeeName: null, hearingDate: null }, t)).toEqual(
      {}
    )
  })
})
