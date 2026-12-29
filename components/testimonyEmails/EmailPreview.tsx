import { useTranslation } from "next-i18next"
import styled from "styled-components"
import type { Letter } from "functions/src/testimonyEmails/letter"

const Message = styled.div`
  max-height: 26rem;
  overflow-y: auto;
  padding: 1rem;
  background: var(--maple-surface-base, white);
  border: 1px solid var(--maple-card-edge);
  border-radius: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.55;
  /* A long unbroken run, in the author's words or an address, wraps. */
  overflow-wrap: anywhere;

  p {
    margin: 0 0 0.75rem;
  }
  dl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.25rem 0.75rem;
    margin: 0 0 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--maple-card-edge);
  }
  dl > div {
    display: contents;
  }
  dt {
    font-weight: 400;
    color: var(--bs-secondary-color);
  }
  dd {
    margin: 0;
  }
  blockquote {
    margin: 0 0 0.75rem;
    padding-left: 0.875rem;
    border-left: 3px solid var(--maple-card-edge);
  }
  .foot {
    margin: 0;
    font-size: 0.75rem;
    color: var(--bs-secondary-color);
  }
`

const HEADERS = ["from", "replyTo", "cc", "to", "subject"] as const

/** The email, word for word as it will be sent. */
export function EmailPreview({
  letter,
  label
}: {
  letter: Letter
  /** Names the email for a screen reader. */
  label: string
}) {
  const { t } = useTranslation("testimony")
  return (
    // It scrolls, so a keyboard has to be able to reach it.
    <Message role="region" aria-label={label} tabIndex={0}>
      <dl>
        {HEADERS.map(key => (
          <div key={key}>
            <dt>{t(`emails.preview.${key}`)}</dt>
            <dd>{letter[key]}</dd>
          </div>
        ))}
      </dl>
      <p>{letter.salutation}</p>
      {letter.paragraphs.map((p, i) => (
        <p key={i} style={{ whiteSpace: "pre-line" }}>
          {p}
        </p>
      ))}
      {letter.cosigned && (
        <>
          <p>
            <strong>{letter.cosigned.lead}</strong>
          </p>
          <blockquote>
            {letter.cosigned.quote.map((p, i) => (
              <p key={i} style={{ whiteSpace: "pre-line" }}>
                {p}
              </p>
            ))}
          </blockquote>
        </>
      )}
      <p>
        {letter.signature.map((s, i) => (
          <span key={i} className="d-block">
            {s}
          </span>
        ))}
      </p>
      <p className="foot">{letter.footer}</p>
    </Message>
  )
}
