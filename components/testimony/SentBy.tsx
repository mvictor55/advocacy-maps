import { useTranslation } from "next-i18next"
import { ReactNode, useId, useState } from "react"
import { Button } from "react-bootstrap"
import styled from "styled-components"
import type { SenderCount } from "./formLetters"

/** How many of a letter's senders show at a time. */
export const SENDERS_SHOWN = 25

const Line = styled.div`
  font-size: 0.9rem;
  color: var(--maple-text-muted);
  margin: 0 0 var(--maple-space-xs);

  .btn {
    padding: 0;
    font-size: inherit;
    text-decoration: none;
    vertical-align: baseline;
  }
`

const Senders = styled.ul`
  list-style: none;
  margin: 0 0 var(--maple-space-sm);
  padding: 0 0 0 var(--maple-space-md);
  border-left: 3px solid var(--maple-surface-border);
  font-size: 0.9rem;

  li + li {
    margin-top: var(--maple-space-sm);
  }
`

/** Words a count of senders: "46 people and 1 organization", or "at least"
 * that many where not all the testimony was loaded. */
export function useSendersPhrase() {
  const { t } = useTranslation("common")
  return ({ people, organizations }: SenderCount, atLeast = false) => {
    const parts = [
      people > 0 && t("formLetter.people", { count: people }),
      organizations > 0 &&
        t("formLetter.organizations", { count: organizations })
    ].filter(Boolean)
    const who = parts.join(t("formLetter.and"))
    return atLeast ? t("formLetter.atLeast", { who }) : who
  }
}

/** What a list with form letters in it says of them, beside its count of all
 * the testimony: how many letters, and how many people sent them. */
export function LetterSummary({
  letters,
  sentBy,
  atLeast
}: {
  letters: number
  /** Everyone who sent any of them. */
  sentBy: SenderCount
  atLeast?: boolean
}) {
  const { t } = useTranslation("common")
  const phrase = useSendersPhrase()
  return letters > 0 ? (
    <>
      {t("formLetter.summary", {
        count: letters,
        who: phrase(sentBy, atLeast)
      })}
    </>
  ) : null
}

/**
 * How many sent a form letter, with a button that lists them. `children`
 * draws one of them, as each page shows its testimony. Nobody is listed, and
 * nothing about them is read, until the reader asks.
 */
export function SentBy<T extends { id: string }>({
  senders,
  sentBy,
  atLeast,
  children
}: {
  /** The copies of the letter, the one shown included. */
  senders: T[]
  sentBy: SenderCount
  /** The list holds only the newest testimony, so more may have sent it. */
  atLeast?: boolean
  children: (sender: T) => ReactNode
}) {
  const { t } = useTranslation("common")
  const phrase = useSendersPhrase()
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(SENDERS_SHOWN)
  const listId = useId()
  const left = senders.length - shown
  return (
    <>
      <Line>
        {t("formLetter.sentBy", { who: phrase(sentBy, atLeast) })}{" "}
        <Button
          variant="link"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={() => setOpen(v => !v)}
        >
          {t(open ? "formLetter.hideWho" : "formLetter.seeWho")}
        </Button>
      </Line>
      {open && (
        <Senders id={listId} aria-label={t("formLetter.who")}>
          {senders.slice(0, shown).map(sender => (
            <li key={sender.id}>{children(sender)}</li>
          ))}
          {left > 0 && (
            <li>
              <Button
                variant="link"
                className="p-0 text-decoration-none"
                onClick={() => setShown(n => n + SENDERS_SHOWN)}
              >
                {t("formLetter.more", { count: Math.min(left, SENDERS_SHOWN) })}
              </Button>
            </li>
          )}
        </Senders>
      )}
    </>
  )
}
