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
 *
 * The green behind white words on the search pages, a little darker: the tags
 * of the filters in use (SearchContainer) and "Video available". White is 3.63
 * to 1 on the site's green and 4.83 on this one.
 */
const Polish = createGlobalStyle`
  :root {
    --maple-beta-tag-ink: var(--maple-brand-dark);
    --maple-text-muted: #5b6b82;
    --maple-tag-green: #33821d;
  }
  .badge.bg-success {
    --bs-success-rgb: 51, 130, 29;
  }
`

/**
 * What the `livePagePolish` flag changes on every page at once, as styles:
 * the BETA tag's ink, the grey of muted text and the green of small tags.
 * Rendered once, beside the
 * layout; nothing where the flag is off, so the live site looks as it does
 * today.
 */
export function LivePagePolish() {
  const { livePagePolish } = useFlags()
  return livePagePolish ? <Polish /> : null
}
