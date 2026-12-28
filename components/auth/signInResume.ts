import { useRouter } from "next/compat/router"
import * as featureFlags from "components/featureFlags"
import { formatBillId } from "components/formatting"
import { maple } from "components/links"

/**
 * Picking up where a signed-out reader left off (the `signInResume` flag).
 *
 * A reader who presses Follow, Cosign or Write testimony without an account
 * is sent to the log-in page. With the flag on, that page says what they are
 * signing in to do and, once they are signed in, takes them back with it
 * done: the follow made, the cosign form open, or the testimony form.
 *
 * The log-in page's address carries only where to go back to and which of
 * these it is for. What was pressed, and its name, stay in this browser: a
 * link someone was sent can then neither follow something for them nor put
 * its own words on the log-in page.
 */

/** Whether the flag is on, or `?signInResume=enabled` is in the address as
 * `useFlags` reads it. Like `useBillCosignsFlag`, it works where there is no
 * router, as in a component test; and it is off where a test stands in for
 * the flags with `useFlags` alone, since the buttons that read it are
 * rendered by many tests that do. */
export function useSignInResumeFlag(): boolean {
  const override = useRouter()?.query?.signInResume
  if (override !== undefined) return override === "enabled"
  return featureFlags.flags?.()?.signInResume ?? false
}

/** What a signed-out reader pressed, kept until they have signed in. */
export type Asked = {
  action: "follow" | "cosign"
  /** What it was pressed on: a follow's topic name, or the id of the
   * testimony to cosign. */
  target: string
  /** Its name, for the log-in page to say. */
  name?: string
  /** The page it was pressed on, which signing in leads back to. */
  path: string
}

const STORAGE_KEY = "askedBeforeSignIn"
/** How long a press waits for its sign-in: long enough to make an account,
 * short enough that it doesn't happen on some later visit. */
export const ASKED_FRESH_MS = 30 * 60_000

type Stored = Asked & { at: number }

/** For when storage is unavailable (private browsing, blocked cookies): the
 * press is still remembered for as long as the page is open. */
let askedThisPage: Stored | undefined

const isStored = (value: unknown): value is Stored => {
  const v = value as Partial<Stored> | null
  return (
    !!v &&
    (v.action === "follow" || v.action === "cosign") &&
    typeof v.target === "string" &&
    typeof v.path === "string" &&
    typeof v.at === "number" &&
    (v.name === undefined || typeof v.name === "string")
  )
}

export function rememberAsked(asked: Asked, now = Date.now()) {
  askedThisPage = { ...asked, name: asked.name?.slice(0, 200), at: now }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(askedThisPage))
  } catch {
    // The in-page record above still applies.
  }
}

export function forgetAsked() {
  askedThisPage = undefined
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing more to clear.
  }
}

/** What was pressed, if it was recent enough to still be wanted. */
export function readAsked(now = Date.now()): Asked | undefined {
  let stored: unknown
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
  } catch {
    // Fall back to the in-page record.
  }
  const found = isStored(stored) ? stored : askedThisPage
  if (!found || now - found.at > ASKED_FRESH_MS || now < found.at) return
  const { at, ...asked } = found
  return asked
}

/**
 * Whether the reader pressed this before signing in. True once: the press is
 * forgotten as it is answered, so going back to the page later does not
 * repeat it.
 */
export function takeAsked(
  action: Asked["action"],
  target: string,
  now = Date.now()
): boolean {
  const asked = readAsked(now)
  if (asked?.action !== action || asked.target !== target) return false
  forgetAsked()
  return true
}

/** The log-in page's address, leading back to `path` afterwards. */
export const signInHref = (path: string, action?: Asked["action"]) =>
  `/login?redirect=${encodeURIComponent(path)}${
    action ? `&action=${action}` : ""
  }`

/** Remembers what a signed-out reader pressed, and returns the address of
 * the log-in page that names it. */
export function askToSignIn(asked: Asked) {
  rememberAsked(asked)
  return signInHref(asked.path, asked.action)
}

// Only its path is ever used; the host is there to resolve against.
const SITE = "https://maple.invalid"

/**
 * Where the log-in page may send someone: a page on this site, or the home
 * page. An address with a host of its own is refused, however it is written
 * ("//host", "/\host", a tab before the second slash), by resolving it the
 * way a browser would.
 */
export function redirectOnSite(redirect: unknown): string {
  if (typeof redirect !== "string" || !redirect.startsWith("/")) return "/"
  try {
    const url = new URL(redirect, SITE)
    return url.origin === SITE ? url.pathname + url.search + url.hash : "/"
  } catch {
    return "/"
  }
}

/** What the log-in page is being asked for. */
export type Asking = {
  action?: Asked["action"] | "testify"
  /** What it is on: a hearing's or a person's name, or a bill's number. */
  name?: string
  /** The page to go back to without doing it. */
  back: string
}

const BILL_ID = /^[A-Z]{1,3}\d{1,6}$/
const BALLOT_QUESTION_ID = /^[\w-]{1,40}$/

/**
 * Reads what the log-in page is for from its address: `redirect`, where to
 * go afterwards, and `action`. The testimony form is known by its own
 * address, so every link to it is covered. Anything unrecognized is a plain
 * log-in.
 */
export function askingOf(redirect: unknown, action: unknown): Asking {
  const path = redirectOnSite(redirect)
  const url = new URL(path, SITE)
  if (url.pathname === "/submit-testimony") {
    const billId = url.searchParams.get("billId") ?? ""
    const court = Number(url.searchParams.get("court"))
    const ballotQuestionId = url.searchParams.get("ballotQuestionId")
    const bill = BILL_ID.test(billId) && Number.isInteger(court) && court > 0
    if (ballotQuestionId !== null)
      return {
        action: "testify",
        back: BALLOT_QUESTION_ID.test(ballotQuestionId)
          ? maple.ballotQuestion({ id: ballotQuestionId })
          : maple.ballotQuestionSearch()
      }
    return {
      action: "testify",
      name: bill ? formatBillId(billId) : undefined,
      back: bill ? maple.bill({ court, id: billId }) : maple.billSearch()
    }
  }
  if (action === "follow" || action === "cosign") {
    const asked = readAsked()
    return {
      action,
      name:
        asked?.action === action && redirectOnSite(asked.path) === path
          ? asked.name
          : undefined,
      back: path
    }
  }
  return { back: path }
}
