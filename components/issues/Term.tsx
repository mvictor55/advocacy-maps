import { ReactNode } from "react"
import { OverlayTrigger, Popover } from "react-bootstrap"
import styled from "styled-components"

/** A word in a sentence that opens its definition: the sentence's own type,
 * marked with a dotted line as the page's links are, and a help cursor. */
const Word = styled.button`
  display: inline;
  margin: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  text-align: inherit;
  background: none;
  border: 0;
  text-decoration: underline dotted;
  text-underline-offset: 3px;
  cursor: help;

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Box = styled(Popover)`
  max-width: min(340px, calc(100vw - 20px));
  font-family: var(--maple-font-body);

  .popover-header {
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  .popover-body {
    font-size: 0.875rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
`

/**
 * A term that opens its definition where the reader is, on a click, a tap or
 * Enter, and closes on a click anywhere else or Escape. `as` swaps the
 * dotted word for another button, such as a bill's standing.
 */
export function Term({
  id,
  name,
  definition,
  children,
  as: Trigger = Word
}: {
  /** Unique on the page, for the pop-up's id. */
  id: string
  name: string
  definition: string
  children: ReactNode
  as?: React.ElementType
}) {
  return (
    <OverlayTrigger
      trigger="click"
      rootClose
      placement="auto"
      overlay={
        <Box id={`term-${id}`}>
          <Popover.Header as="div">{name}</Popover.Header>
          <Popover.Body>{definition}</Popover.Body>
        </Box>
      }
    >
      <Trigger type="button" aria-haspopup="dialog">
        {children}
      </Trigger>
    </OverlayTrigger>
  )
}
