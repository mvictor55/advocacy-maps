import { faCircleQuestion, faXmark } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useTranslation } from "next-i18next"
import { FormEvent, useEffect, useRef, useState } from "react"
import styled from "styled-components"
import { DottedInternal } from "../../conference/styles"
import { maple } from "../../links"
import { splitCitations } from "./cite"
import type { Turn } from "./context"

const Open = styled.button`
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  /* Over the site's pinned navbar (1030), under its dialogs (1050). */
  z-index: 1040;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 48px;
  padding: 0.625rem 1rem;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--maple-text-inverse);
  background: var(--maple-brand-primary);
  border: 0;
  border-radius: var(--maple-radius-pill);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.25);

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** The helper's panel: a card in the corner, and the whole screen on a
 * phone, where a corner card would leave no room to read an answer. */
const Panel = styled.section`
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 1040;
  display: flex;
  flex-direction: column;
  width: min(26rem, calc(100vw - 2rem));
  max-height: min(40rem, calc(100vh - 2rem));
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.25);

  @media (max-width: 640px) {
    inset: 0;
    width: auto;
    max-height: none;
    border: 0;
    border-radius: 0;
  }
`

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--maple-surface-border);

  h2 {
    flex: 1;
    margin: 0;
    font-family: var(--maple-font-body);
    font-size: 1rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
`

const Demo = styled.span`
  padding: 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--maple-color-blue-subtle-text);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-pill);
`

const Close = styled.button`
  width: 44px;
  height: 44px;
  margin: -0.5rem -0.5rem -0.5rem 0;
  font-size: 1.125rem;
  color: var(--maple-text-body);
  background: transparent;
  border: 0;
  border-radius: var(--maple-radius-md);

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
  }
`

const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.75rem 1rem;
`

const Note = styled.div`
  font-size: 0.8125rem;
  color: var(--maple-text-body);

  summary {
    padding: 0.375rem 0;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  p {
    margin: 0 0 0.5rem;
  }
`

const Starters = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  button {
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
    text-align: left;
    color: var(--maple-brand-primary);
    background: var(--maple-surface-muted);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-md);
  }
`

const Asked = styled.p`
  margin: 1rem 0 0.25rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Answer = styled.div`
  white-space: pre-wrap;
`

const Status = styled.p`
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  color: var(--maple-text-body);
`

const Form = styled.form`
  display: flex;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--maple-surface-border);

  textarea {
    flex: 1;
    min-width: 0;
    padding: 0.5rem 0.75rem;
    font: inherit;
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-text-muted);
    border-radius: var(--maple-radius-md);
    resize: none;
  }
  button {
    align-self: flex-end;
    min-height: 44px;
    padding: 0.5rem 1rem;
    font-weight: 700;
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
    border: 0;
    border-radius: var(--maple-radius-md);
  }
  button:disabled {
    opacity: 0.6;
  }
  textarea:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Left = styled.p`
  margin: 0;
  padding: 0 1rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--maple-text-body);
`

const STARTERS = ["moved", "labels", "both_chambers"] as const

/** The reasons the route gives for not answering, as the page words them. */
const ERRORS = ["busy", "slow", "question", "off"]

/**
 * The issue page's Ask helper (a demo): a button in the corner that opens a
 * panel where a reader asks about the bills on the page. An answer comes
 * from the page's own records and cites bills by number; each citation links
 * to the bill. Renders nothing unless the server says the helper is on.
 */
export function AskHelper({ court, id }: { court: number; id: string }) {
  const { t } = useTranslation("issues")
  const [on, setOn] = useState(false)
  const [open, setOpen] = useState(false)
  const [left, setLeft] = useState<number | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState("")
  const [asking, setAsking] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let live = true
    fetch("/api/issues/ask")
      .then(r => (r.ok ? r.json() : { on: false }))
      .then(state => {
        if (!live || !state.on) return
        setOn(true)
        setLeft(state.remaining ?? null)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" })
  }, [turns, asking, error])

  // Escape closes the panel wherever focus is: a starter question leaves
  // the page when it is asked, and takes focus with it.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(false)
      setTimeout(() => opener.current?.focus(), 0)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  if (!on) return null

  const show = () => {
    setOpen(true)
    // On a phone, focus would raise the keyboard over the panel.
    if (window.matchMedia?.("(min-width: 641px)").matches)
      setTimeout(() => input.current?.focus(), 0)
  }
  const hide = () => {
    setOpen(false)
    setTimeout(() => opener.current?.focus(), 0)
  }

  const ask = async (q: string) => {
    const text = q.trim()
    if (text.length < 3 || asking) return
    setAsking(text)
    setError(null)
    setQuestion("")
    try {
      const r = await fetch("/api/issues/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          court,
          id,
          question: text,
          history: turns.slice(-3)
        })
      })
      const out = await r.json().catch(() => ({}))
      if (typeof out.remaining === "number") setLeft(out.remaining)
      if (r.ok && out.text) setTurns(all => [...all, { q: text, a: out.text }])
      else {
        // At the limit, the line under the box says so; no second message.
        if (out.error === "limit") setLeft(0)
        else setError(ERRORS.includes(out.error) ? out.error : "failed")
        setQuestion(text)
      }
    } catch {
      setError("failed")
      setQuestion(text)
    } finally {
      setAsking(null)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(question)
  }

  if (!open)
    return (
      <Open ref={opener} type="button" aria-haspopup="dialog" onClick={show}>
        <FontAwesomeIcon icon={faCircleQuestion} aria-hidden="true" />
        {t("ask.open")}
      </Open>
    )

  const out = left === 0
  return (
    <Panel role="dialog" aria-labelledby="ask-title">
      <Head>
        <h2 id="ask-title">{t("ask.title")}</h2>
        <Demo>{t("ask.demo")}</Demo>
        <Close type="button" aria-label={t("ask.close")} onClick={hide}>
          <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
        </Close>
      </Head>
      <Body>
        <Note>
          {t("ask.note")}
          <details>
            <summary>{t("ask.how_summary")}</summary>
            <p>{t("ask.how")}</p>
          </details>
        </Note>
        {turns.length === 0 && !asking && (
          <Starters aria-label={t("ask.starters")}>
            {STARTERS.map(s => (
              <li key={s}>
                <button
                  type="button"
                  disabled={out}
                  onClick={() => ask(t(`ask.starter.${s}`))}
                >
                  {t(`ask.starter.${s}`)}
                </button>
              </li>
            ))}
          </Starters>
        )}
        <div aria-live="polite">
          {turns.map((turn, i) => (
            <div key={i}>
              <Asked>{turn.q}</Asked>
              <Answer>
                {splitCitations(turn.a).map((part, j) =>
                  part.bill ? (
                    <DottedInternal
                      key={j}
                      href={maple.bill({ court, id: part.bill })}
                    >
                      {part.text}
                    </DottedInternal>
                  ) : (
                    part.text
                  )
                )}
              </Answer>
            </div>
          ))}
          {asking && (
            <>
              <Asked>{asking}</Asked>
              <Status>{t("ask.working")}</Status>
            </>
          )}
          {error && <Status role="alert">{t(`ask.error.${error}`)}</Status>}
        </div>
        <div ref={end} />
      </Body>
      <Form onSubmit={submit}>
        <textarea
          ref={input}
          rows={2}
          value={question}
          maxLength={600}
          aria-label={t("ask.input")}
          placeholder={t("ask.placeholder")}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault()
              ask(question)
            }
          }}
        />
        <button type="submit" disabled={!!asking || out}>
          {t("ask.send")}
        </button>
      </Form>
      {left !== null && (
        <Left>
          {out ? t("ask.error.limit") : t("ask.left", { count: left })}
        </Left>
      )}
    </Panel>
  )
}
