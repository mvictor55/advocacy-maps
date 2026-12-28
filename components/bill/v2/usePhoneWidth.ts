import { useState } from "react"
import { useIsomorphicLayoutEffect } from "usehooks-ts"

/** The width under which the bill page puts its sidebar under its sections
 * (BillPageV2's Layout): a phone. */
export const PHONE_QUERY = "(max-width: 767.98px)"

/**
 * Whether the window is phone width. `undefined` until it has been measured,
 * which is on the server and for the first render in the browser, so the two
 * render the same page; the measurement lands before the browser paints.
 */
export function usePhoneWidth(): boolean | undefined {
  const [phone, setPhone] = useState<boolean>()
  useIsomorphicLayoutEffect(() => {
    const media = window.matchMedia(PHONE_QUERY)
    const update = () => setPhone(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return phone
}
