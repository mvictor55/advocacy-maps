import { useTranslation } from "next-i18next"
import styled, { keyframes } from "styled-components"
import { Button, Spinner } from "components/bootstrap"

/** What is on the way: a list of choices (issues, hearings or bills), the
 * address box, or a line inside something already on the page. */
export type Shape = "list" | "box" | "line"

/** How many blocks stand in for each shape. */
const GHOSTS: Record<Shape, number> = { list: 3, box: 1, line: 0 }

const pulse = keyframes`
  50% { opacity: 0.5; }
`

const Holder = styled.div`
  .saying {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0 0.75rem;
    color: var(--maple-text-body);
  }
  .ghosts {
    display: grid;
    row-gap: 0.75rem;
  }
  /* About the size of one choice, or of the address box, so the step's
     buttons start near where they will be once the piece is in. */
  .ghost {
    height: 7rem;
    border-radius: var(--maple-radius-lg);
    background: var(--maple-color-gray-subtle-bg);
    animation: ${pulse} 1.6s ease-in-out infinite;

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  }
  /* The address box is a field over its button on a phone, and the two side
     by side from about 32rem. */
  &[data-shape="box"] .ghost {
    height: 9.75rem;

    @media (min-width: 32rem) {
      height: 5.5rem;
    }
  }
`

/**
 * What a step of the guided sign-up shows while a piece of it is on the way:
 * a line that says it is loading, and room held for the piece, so the step
 * does not open as a heading over its buttons and then jump. It stands in
 * both for a piece whose own code is arriving and for one waiting on its
 * bills or hearings, so the two waits read as one.
 */
export default function StepLoading({
  label,
  shape = "list",
  error,
  retry
}: {
  /** What is loading, where the piece can say. */
  label?: string
  shape?: Shape
  /** Set when the piece's own code did not arrive, with a way to ask for it
   * again. */
  error?: Error | null
  retry?: () => void
}) {
  const { t } = useTranslation("getStarted")
  if (error)
    return (
      <div>
        <p role="alert">{t("loadFailed")}</p>
        {retry && (
          <Button variant="outline-secondary" size="sm" onClick={retry}>
            {t("retry")}
          </Button>
        )}
      </div>
    )
  return (
    <Holder data-shape={shape}>
      <p className="saying" role="status">
        <Spinner as="span" animation="border" size="sm" aria-hidden="true" />
        {label ?? t("loading")}
      </p>
      {GHOSTS[shape] > 0 && (
        <div className="ghosts" aria-hidden="true">
          {Array.from({ length: GHOSTS[shape] }, (_, i) => (
            <div key={i} className="ghost" />
          ))}
        </div>
      )}
    </Holder>
  )
}
