import type { Step } from "./GuidedSignUp"

/**
 * The pieces of the guided sign-up that are their own chunks, by the step
 * that shows them: the files GuidedSignUp loads on demand. Asked for here
 * they are the same request, so a piece fetched ahead is already there when
 * its step opens.
 */
export const CHUNKS: Partial<
  Record<Step, readonly (() => Promise<unknown>)[]>
> = {
  topic: [() => import("./IssuePicker")],
  home: [() => import("./HomeLookup")],
  bill: [
    () => import("./HearingBills"),
    () => import("./BillPicker"),
    () => import("./LocalBills"),
    () => import("./HearingVoices")
  ]
}

/** How long to leave the page alone first, in a browser that cannot say
 * when it is idle. */
const SOON = 300
/** The longest to wait for an idle moment, in one that can. */
const AT_MOST = 2000

/**
 * Fetches the code of the steps named while the person is still on an
 * earlier one, so a step does not open empty while its own code arrives. It
 * waits for the browser to be idle, then asks for a step's pieces together,
 * the nearest step's first. Returns what stops it.
 */
export function fetchAhead(steps: readonly Step[], chunks = CHUNKS) {
  let wanted = true
  const run = async () => {
    for (const step of steps) {
      if (!wanted) return
      // A piece that does not arrive now is asked for again when its step
      // opens, and the step says so if it fails then.
      await Promise.all(
        (chunks[step] ?? []).map(load => load().catch(() => undefined))
      )
    }
  }
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(() => void run(), {
      timeout: AT_MOST
    })
    return () => {
      wanted = false
      window.cancelIdleCallback(id)
    }
  }
  const id = window.setTimeout(() => void run(), SOON)
  return () => {
    wanted = false
    window.clearTimeout(id)
  }
}
