import { useEffect } from "react"

/** The address the site was opened at, and whether its page is the reader's to
 * move by now. */
let opened: string | null = null
let settled = false

/** How long a page can go on loading before it is left where it is. */
const STILL_LOADING = 15_000

/** What a reader does to move the page for themselves. */
const READER_MOVES = ["wheel", "touchstart", "pointerdown", "keydown"] as const

/** Opens a page at the part its address names ("#proposals"). The site draws
 * its pages in the browser, after the browser has looked for that part and not
 * found it. Only the first page opened needs this: a click inside the site
 * finds its own way, and Back returns to where the reader was.
 *
 * What is above the part goes on changing height as the page loads. The fonts
 * alone, when they come, wrap the text on a phone into other lines, and the
 * part moves by hundreds of pixels. So the page is brought back to the part at
 * each change, until the reader moves it. */
export function useLanding() {
  useEffect(() => {
    opened ??= window.location.href
    if (settled || window.location.href !== opened) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const land = () =>
      document.getElementById(id)?.scrollIntoView?.({ behavior: "instant" })
    land()

    if (typeof ResizeObserver === "undefined") return
    const changes = new ResizeObserver(land)
    // The page's outer boxes keep the window's height whatever is in them, so
    // each box around the part is watched, with what is beside it.
    for (
      let box = document.getElementById(id)?.parentElement;
      box;
      box = box.parentElement
    )
      for (const beside of Array.from(box.children)) changes.observe(beside)
    const leave = () => {
      changes.disconnect()
      clearTimeout(timer)
      READER_MOVES.forEach(move =>
        window.removeEventListener(move, settle, true)
      )
    }
    const settle = () => {
      settled = true
      leave()
    }
    const timer = setTimeout(settle, STILL_LOADING)
    READER_MOVES.forEach(move => window.addEventListener(move, settle, true))
    // The site can draw a page twice as it opens; the second lands as well.
    return leave
  }, [])
}
