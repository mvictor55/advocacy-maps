import { createGlobalStyle } from "styled-components"
import { useFlags } from "../featureFlags"

/**
 * The BETA tag's words in MAPLE's blue-black in place of white, on the whole
 * page: the tag is in the navbar's menu, the footer and the beta notes, some
 * drawn outside the page's own box (CommonComponents' BetaTag).
 *
 * The site's muted text, a little darker. Its grey (styles/bootstrap.scss)
 * is 4.76 to 1 on white but 4.44 on the page's own grey and 4.13 on the pale
 * blue of a chosen row, under the 4.5 small text needs. This one is 5.43,
 * 5.06 and 4.71.
 */
const Polish = createGlobalStyle`
  :root {
    --maple-beta-tag-ink: var(--maple-brand-dark);
    --maple-text-muted: #5b6b82;
  }
`

/**
 * What the `livePagePolish` flag changes on every page at once, as styles:
 * the BETA tag's ink and the grey of muted text. Rendered once, beside the
 * layout; nothing where the flag is off, so the live site looks as it does
 * today.
 */
export function LivePagePolish() {
  const { livePagePolish } = useFlags()
  return livePagePolish ? <Polish /> : null
}
