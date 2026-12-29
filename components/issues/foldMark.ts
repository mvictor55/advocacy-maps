import { css } from "styled-components"

/** The mark before a fold's name: a small arrow, turned down when it is open.
 * A summary laid out as a row loses the browser's own. */
export const foldMark = css`
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }
  &::before {
    content: "";
    flex: none;
    width: 0.4375rem;
    height: 0.4375rem;
    margin: 0 0.625rem 0 0.125rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(-45deg);
  }
  /* Written from the summary, since the rules that use this are nested in the
     details' own. */
  &:is(details[open] > *)::before {
    transform: rotate(45deg);
  }
`
