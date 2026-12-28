import {
  ASKED_FRESH_MS,
  askingOf,
  askToSignIn,
  forgetAsked,
  readAsked,
  rememberAsked,
  redirectOnSite,
  signInHref,
  takeAsked
} from "./signInResume"

const hearing = {
  action: "follow" as const,
  target: "hearing-194-5474",
  name: "Landlord, Tenant & Home Rule Petitions",
  path: "/issues/194/housing/5474"
}

beforeEach(() => {
  forgetAsked()
  localStorage.clear()
})

describe("redirectOnSite", () => {
  it("keeps a page on this site, with its query and anchor", () => {
    expect(redirectOnSite("/issues/194/housing/5474")).toBe(
      "/issues/194/housing/5474"
    )
    expect(
      redirectOnSite("/bills/194/H1234?tab=testimony#section-hearing")
    ).toBe("/bills/194/H1234?tab=testimony#section-hearing")
    expect(
      redirectOnSite("/submit-testimony?billId=H1234&court=194&step=position")
    ).toBe("/submit-testimony?billId=H1234&court=194&step=position")
  })

  it.each([
    "https://example.com/login",
    "//example.com",
    "/\\example.com",
    "/\t/example.com",
    "\\\\example.com",
    "javascript:alert(1)",
    "issues/194",
    ""
  ])("sends %j to the home page instead", address => {
    expect(redirectOnSite(address)).toBe("/")
  })

  it("sends anything that is not one address to the home page", () => {
    expect(redirectOnSite(undefined)).toBe("/")
    expect(redirectOnSite(["/a", "/b"])).toBe("/")
  })
})

describe("what a signed-out reader pressed", () => {
  it("is remembered, and answered once", () => {
    rememberAsked(hearing)
    expect(readAsked()).toEqual(hearing)
    expect(takeAsked("follow", "hearing-194-5474")).toBe(true)
    expect(takeAsked("follow", "hearing-194-5474")).toBe(false)
    expect(readAsked()).toBeUndefined()
  })

  it("is not answered by a different button", () => {
    rememberAsked(hearing)
    expect(takeAsked("follow", "hearing-194-9999")).toBe(false)
    expect(takeAsked("cosign", "hearing-194-5474")).toBe(false)
    // Still there for the button it was pressed on.
    expect(takeAsked("follow", "hearing-194-5474")).toBe(true)
  })

  it("is dropped once it is too old to still be wanted", () => {
    rememberAsked(hearing, 1_000)
    expect(readAsked(1_000 + ASKED_FRESH_MS)).toEqual(hearing)
    expect(readAsked(1_001 + ASKED_FRESH_MS)).toBeUndefined()
    expect(
      takeAsked("follow", "hearing-194-5474", 1_001 + ASKED_FRESH_MS)
    ).toBe(false)
  })

  it("is read by another tab of the same browser, as the email's link opens", () => {
    rememberAsked(hearing)
    const stored = localStorage.getItem("askedBeforeSignIn")
    forgetAsked()
    localStorage.setItem("askedBeforeSignIn", stored!)
    expect(readAsked()).toEqual(hearing)
  })

  it("ignores a stored record that is not one of ours", () => {
    localStorage.setItem(
      "askedBeforeSignIn",
      JSON.stringify({
        action: "delete",
        target: "x",
        path: "/",
        at: Date.now()
      })
    )
    expect(readAsked()).toBeUndefined()
    localStorage.setItem("askedBeforeSignIn", "not json")
    expect(readAsked()).toBeUndefined()
  })

  it("is kept for as long as the page is open where storage is refused", () => {
    const setItem = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage is off")
      })
    rememberAsked(hearing)
    setItem.mockRestore()
    expect(localStorage.getItem("askedBeforeSignIn")).toBeNull()
    expect(takeAsked("follow", "hearing-194-5474")).toBe(true)
  })

  it("leads to the log-in page for it, which leads back", () => {
    expect(askToSignIn(hearing)).toBe(
      "/login?redirect=%2Fissues%2F194%2Fhousing%2F5474&action=follow"
    )
    expect(readAsked()).toEqual(hearing)
    expect(signInHref("/bills/194/H1234?tab=testimony")).toBe(
      "/login?redirect=%2Fbills%2F194%2FH1234%3Ftab%3Dtestimony"
    )
  })
})

describe("what the log-in page is for", () => {
  it("is a plain log-in when its address says nothing more", () => {
    expect(askingOf(undefined, undefined)).toEqual({ back: "/" })
    expect(askingOf("/edit-profile", undefined)).toEqual({
      back: "/edit-profile"
    })
  })

  it("names what the reader pressed Follow on in this browser", () => {
    rememberAsked(hearing)
    expect(askingOf("/issues/194/housing/5474", "follow")).toEqual({
      action: "follow",
      name: "Landlord, Tenant & Home Rule Petitions",
      back: "/issues/194/housing/5474"
    })
  })

  it("takes no name from a link: a follow nobody pressed here is unnamed", () => {
    expect(askingOf("/issues/194/housing/5474", "follow")).toEqual({
      action: "follow",
      name: undefined,
      back: "/issues/194/housing/5474"
    })
    // Nor the name of something pressed on another page.
    rememberAsked(hearing)
    expect(askingOf("/issues/194/housing/9999", "follow").name).toBeUndefined()
    expect(askingOf("/issues/194/housing/5474", "cosign").name).toBeUndefined()
  })

  it("names the author of the testimony the reader pressed Cosign on", () => {
    rememberAsked({
      action: "cosign",
      target: "t-rosa",
      name: "Rosa Quill",
      path: "/bills/194/H1234?tab=testimony"
    })
    expect(askingOf("/bills/194/H1234?tab=testimony", "cosign")).toEqual({
      action: "cosign",
      name: "Rosa Quill",
      back: "/bills/194/H1234?tab=testimony"
    })
  })

  it("knows the testimony form by its address, and names the bill", () => {
    expect(
      askingOf("/submit-testimony?billId=H1234&court=194", undefined)
    ).toEqual({ action: "testify", name: "H.1234", back: "/bills/194/H1234" })
    expect(
      askingOf(
        "/submit-testimony?billId=S968&court=194&step=position",
        "follow"
      )
    ).toEqual({ action: "testify", name: "S.968", back: "/bills/194/S968" })
  })

  it("names no bill it cannot read from the form's address", () => {
    expect(
      askingOf("/submit-testimony?billId=<b>&court=194", undefined)
    ).toEqual({ action: "testify", name: undefined, back: "/bills" })
    expect(askingOf("/submit-testimony", undefined)).toEqual({
      action: "testify",
      name: undefined,
      back: "/bills"
    })
  })

  it("goes back to the ballot question for testimony on one", () => {
    expect(
      askingOf(
        "/submit-testimony?billId=H5004&court=194&step=position&ballotQuestionId=25-14",
        undefined
      )
    ).toEqual({ action: "testify", back: "/ballotQuestions/25-14" })
  })

  it("is a plain log-in for an action it does not know, or another site", () => {
    expect(askingOf("/bills", "delete")).toEqual({ back: "/bills" })
    expect(askingOf("//example.com/submit-testimony", "follow")).toEqual({
      action: "follow",
      name: undefined,
      back: "/"
    })
  })
})
