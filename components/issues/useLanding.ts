import { useEffect } from "react"

let landed = false

/** Opens a page at the part its address names ("#proposals"). The site draws
 * its pages in the browser, after the browser has looked for that part and not
 * found it. Only the first page opened needs this: a click inside the site
 * finds its own way, and Back returns to where the reader was. */
export function useLanding() {
  useEffect(() => {
    if (landed) return
    landed = true
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id)
      document.getElementById(id)?.scrollIntoView?.({ behavior: "instant" })
  }, [])
}
