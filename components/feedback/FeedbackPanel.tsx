import { Trans, useTranslation } from "next-i18next"
import { FormEvent, ReactNode, useEffect, useId, useRef, useState } from "react"
import { flags } from "../featureFlags"
import { Internal } from "../links"
import { FEEDBACK_EMAIL } from "../shared/CopyEmail"
import * as S from "./styles"
import { Draft, KINDS, MAX_CHANGES, MAX_MESSAGE, PageContext } from "./types"
import { FeedbackForm } from "./useFeedbackForm"

type Props = {
  feedback: FeedbackForm
  context: PageContext
  onClose?: () => void
}

const useText = () => useTranslation("common", { keyPrefix: "site_feedback" })

/** Whether the chat is on here: the flag, and a chat service to answer. */
function useChatOn() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!flags().feedbackChat) return
    let current = true
    fetch("/api/feedback/chat")
      .then(r => (r.ok ? r.json() : { on: false }))
      .then(r => current && setOn(Boolean(r.on)))
      .catch(() => {})
    return () => {
      current = false
    }
  }, [])
  return on
}

/** The feedback form, in the dialog and on its own page: writing it, the
 * chat's questions, its write-up to confirm, and the thank you. */
export function FeedbackPanel({ feedback, context, onClose }: Props) {
  const { step } = feedback.form
  const top = useRef<HTMLDivElement>(null)
  const shown = useRef(step)
  // Each new step starts at its top, and is read out from there.
  useEffect(() => {
    if (shown.current !== step) {
      top.current?.focus({ preventScroll: true })
      top.current?.scrollIntoView?.({ block: "start" })
    }
    shown.current = step
  }, [step])
  return (
    <S.Panel ref={top} tabIndex={-1}>
      {step === "write" && <Write feedback={feedback} context={context} />}
      {step === "chat" && <Chat feedback={feedback} context={context} />}
      {step === "review" && <Review feedback={feedback} context={context} />}
      {step === "sent" && <Sent feedback={feedback} onClose={onClose} />}
    </S.Panel>
  )
}

function Write({ feedback, context }: Props) {
  const { t } = useText()
  const { form, set, startChat, send } = feedback
  const chatOn = useChatOn()
  const id = useId()
  const talk = chatOn && (form.kind === "bug" || form.kind === "idea")

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (form.busy) return
    if (talk) startChat(pageFor(context))
    else send(context, false)
  }

  return (
    <form onSubmit={submit} noValidate>
      <S.Intro>
        {t("intro")}{" "}
        <Trans
          t={t}
          i18nKey="testimony_hint"
          components={{ bills: <Internal key="bills" href="/bills" /> }}
        />
      </S.Intro>
      <S.Kinds>
        <legend>{t("kind_label")}</legend>
        <div>
          {KINDS.map(kind => (
            <label key={kind} data-on={form.kind === kind || undefined}>
              <input
                type="radio"
                name={`${id}-kind`}
                checked={form.kind === kind}
                onChange={() => set({ kind })}
              />
              {t(`kind.${kind}`)}
            </label>
          ))}
        </div>
      </S.Kinds>
      {form.kind && (
        <>
          <S.Field>
            <label htmlFor={`${id}-message`}>
              {t(`message_label.${form.kind}`)}
            </label>
            <textarea
              id={`${id}-message`}
              rows={4}
              maxLength={MAX_MESSAGE}
              value={form.message}
              onChange={e => set({ message: e.target.value, problem: null })}
              aria-describedby={`${id}-message-hint`}
              aria-invalid={form.problem === "missing" || undefined}
            />
            <S.Hint id={`${id}-message-hint`}>{t("message_hint")}</S.Hint>
            {form.problem === "missing" && (
              <S.Alert role="alert">{t("message_missing")}</S.Alert>
            )}
          </S.Field>
          <Contact feedback={feedback} />
          <WhatWeSend context={context} />
          {/* Not shown or read out, and not something a person would reach. */}
          <S.Trap aria-hidden="true">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={e => set({ website: e.target.value })}
            />
          </S.Trap>
          <SendProblem feedback={feedback} />
          <S.Actions>
            <S.Primary type="submit" disabled={form.busy}>
              {form.busy ? t("sending") : talk ? t("next") : t("send")}
            </S.Primary>
            {talk && (
              <S.Quiet
                type="button"
                disabled={form.busy}
                onClick={() => send(context, false)}
              >
                {t("send_as_is")}
              </S.Quiet>
            )}
          </S.Actions>
          {talk && <S.Hint>{t("next_hint")}</S.Hint>}
        </>
      )}
    </form>
  )
}

/** The form's own page says nothing about where a problem is. */
const pageFor = (context: PageContext) =>
  context.path === "/feedback" ? "" : context.path

function Contact({ feedback }: { feedback: FeedbackForm }) {
  const { t } = useText()
  const { form, set } = feedback
  const id = useId()
  return (
    <S.Field>
      <label htmlFor={`${id}-email`}>{t("email_label")}</label>
      <input
        id={`${id}-email`}
        type="email"
        autoComplete="email"
        maxLength={200}
        value={form.email}
        onChange={e => set({ email: e.target.value, problem: null })}
        aria-describedby={`${id}-email-hint`}
        aria-invalid={form.problem === "email" || undefined}
      />
      <S.Hint id={`${id}-email-hint`}>{t("email_hint")}</S.Hint>
      {form.problem === "email" && (
        <S.Alert role="alert">{t("email_invalid")}</S.Alert>
      )}
      {form.kind !== "other" && form.email.trim() && (
        <S.Check>
          <input
            type="checkbox"
            checked={form.wantsPreview}
            onChange={e => set({ wantsPreview: e.target.checked })}
          />
          {t("wants_preview")}
        </S.Check>
      )}
    </S.Field>
  )
}

/** Exactly what goes along with the message. */
function WhatWeSend({ context }: { context: PageContext }) {
  const { t } = useText()
  const { t: common } = useTranslation("common")
  const rows: [string, string][] = [
    ["path", context.path],
    ["browser", typeof navigator === "undefined" ? "" : navigator.userAgent],
    ["window", context.window],
    ["screen", context.screen],
    ["signed_in", common(context.signedIn ? "yes" : "no")]
  ]
  return (
    <S.Details>
      <summary>{t("context_summary")}</summary>
      <dl>
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`context.${key}`)}</dt>
            <dd>{value || t("context.unknown")}</dd>
          </div>
        ))}
      </dl>
    </S.Details>
  )
}

function SendProblem({ feedback: { form } }: { feedback: FeedbackForm }) {
  const { t } = useText()
  if (form.problem !== "failed" && form.problem !== "limit") return null
  const mailto = `mailto:${FEEDBACK_EMAIL}?${new URLSearchParams({
    subject: "Feedback on MAPLE",
    body: form.message.slice(0, 1500)
  })
    .toString()
    .replace(/\+/g, "%20")}`
  return (
    <S.Alert role="alert">
      <Trans
        t={t}
        i18nKey={form.problem}
        // eslint-disable-next-line jsx-a11y/anchor-has-content
        components={{ mail: <a key="mail" href={mailto} /> }}
      />
    </S.Alert>
  )
}

function Chat({ feedback, context }: Props) {
  const { t } = useText()
  const { form, set, answer, send } = feedback
  const [text, setText] = useState("")
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const asked = form.turns[form.turns.length - 1]?.role === "assistant"
  const stopped = form.elsewhere || form.chatProblem !== null

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" })
    if (asked && !form.busy) box.current?.focus()
  }, [asked, form.busy, form.turns.length])

  const reply = (words: string) => {
    if (!words.trim() || form.busy) return
    setText("")
    answer(words, pageFor(context))
  }

  return (
    <>
      <S.Turns role="log" aria-label={t("chat.label")}>
        {form.turns.map((turn, i) => (
          <S.Bubble key={i} $mine={turn.role === "user"}>
            <span className="visually-hidden">
              {t(turn.role === "user" ? "chat.you" : "chat.maple")}:{" "}
            </span>
            {turn.text}
          </S.Bubble>
        ))}
        {form.busy && <S.Hint>{t("chat.thinking")}…</S.Hint>}
        {form.elsewhere && (
          <S.Bubble $mine={false}>
            <Trans
              t={t}
              i18nKey="chat.elsewhere"
              components={{ bills: <Internal key="bills" href="/bills" /> }}
            />
          </S.Bubble>
        )}
        {form.chatProblem && (
          <S.Alert role="alert">{t(`chat.${form.chatProblem}`)}</S.Alert>
        )}
        <div ref={end} />
      </S.Turns>
      {asked && !stopped && (
        <form
          onSubmit={e => {
            e.preventDefault()
            reply(text)
          }}
        >
          <S.Field>
            <label htmlFor={`${id}-answer`}>{t("chat.answer_label")}</label>
            <textarea
              id={`${id}-answer`}
              ref={box}
              rows={2}
              maxLength={MAX_MESSAGE}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault()
                  reply(text)
                }
              }}
            />
          </S.Field>
          <S.Actions>
            <S.Primary type="submit" disabled={form.busy || !text.trim()}>
              {t("chat.reply")}
            </S.Primary>
            <S.Quiet
              type="button"
              disabled={form.busy}
              onClick={() => reply(t("chat.not_sure"))}
            >
              {t("chat.not_sure")}
            </S.Quiet>
          </S.Actions>
        </form>
      )}
      <SendProblem feedback={feedback} />
      <S.Foot>
        <S.Quiet
          type="button"
          disabled={form.busy}
          onClick={() => set({ step: "write", problem: null })}
        >
          {t("back")}
        </S.Quiet>
        <S.Quiet
          type="button"
          disabled={form.busy}
          onClick={() => send(context, false)}
        >
          {t("send_as_is")}
        </S.Quiet>
      </S.Foot>
    </>
  )
}

const partsOf = (draft: Draft): [string, string | string[]][] =>
  draft.kind === "bug"
    ? [
        ["happened", draft.happened],
        ["expected", draft.expected],
        ["steps", draft.steps]
      ]
    : [
        ["proposal", draft.proposal],
        ["helps", draft.helps],
        ["why", draft.why]
      ]

function Review({ feedback, context }: Props) {
  const { t } = useText()
  const { form, set, change, send } = feedback
  const [changing, setChanging] = useState(false)
  const [text, setText] = useState("")
  const id = useId()
  const { draft } = form
  if (!draft) return null

  return (
    <>
      <S.Heading>{t("review.title")}</S.Heading>
      <S.Card aria-live="polite" aria-busy={form.busy}>
        <h4>{draft.title}</h4>
        <dl>
          {partsOf(draft)
            .filter(([, value]) => value.length > 0)
            .map(([key, value]) => (
              <div key={key}>
                <dt>{t(`review.${key}`)}</dt>
                <dd>
                  {Array.isArray(value) ? (
                    <ol>
                      {value.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
        </dl>
      </S.Card>
      {form.similar.length > 0 && (
        <S.Similar>
          <p>{t("review.similar")}</p>
          <ul>
            {form.similar.map(issue => (
              <li key={issue.number}>
                <a
                  href={`https://github.com/codeforboston/maple/issues/${issue.number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {issue.title}
                </a>
                <S.Check>
                  <input
                    type="checkbox"
                    checked={form.sameAs === issue.number}
                    aria-label={`${t("review.same")}: ${issue.title}`}
                    onChange={e =>
                      set({ sameAs: e.target.checked ? issue.number : null })
                    }
                  />
                  {t("review.same")}
                </S.Check>
              </li>
            ))}
          </ul>
        </S.Similar>
      )}
      {form.chatProblem && (
        <S.Alert role="alert">{t(`chat.${form.chatProblem}`)}</S.Alert>
      )}
      {changing ? (
        <form
          onSubmit={async e => {
            e.preventDefault()
            if (!text.trim() || form.busy) return
            await change(text, pageFor(context))
            setText("")
            setChanging(false)
          }}
        >
          <S.Field>
            <label htmlFor={`${id}-change`}>{t("review.change_label")}</label>
            <textarea
              id={`${id}-change`}
              rows={2}
              maxLength={MAX_MESSAGE}
              value={text}
              autoFocus
              onChange={e => setText(e.target.value)}
            />
          </S.Field>
          <S.Actions>
            <S.Primary type="submit" disabled={form.busy || !text.trim()}>
              {form.busy ? `${t("chat.thinking")}…` : t("review.update")}
            </S.Primary>
            <S.Quiet
              type="button"
              disabled={form.busy}
              onClick={() => setChanging(false)}
            >
              {t("back")}
            </S.Quiet>
          </S.Actions>
        </form>
      ) : (
        <>
          <Contact feedback={feedback} />
          <SendProblem feedback={feedback} />
          <S.Actions>
            <S.Primary
              type="button"
              disabled={form.busy}
              onClick={() => send(context, true)}
            >
              {form.busy ? t("sending") : t("review.yes")}
            </S.Primary>
            {form.changes < MAX_CHANGES && (
              <S.Quiet
                type="button"
                disabled={form.busy}
                onClick={() => setChanging(true)}
              >
                {t("review.no")}
              </S.Quiet>
            )}
          </S.Actions>
        </>
      )}
    </>
  )
}

/** A ticket's Markdown as plain text, for reading here rather than on GitHub. */
const asText = (body: string) =>
  body
    .replace(/\]\(https:\/\/[^)]*\)/g, "]")
    .replace(/^\|[ |-]*\|$\n/gm, "")
    .replace(/^\| (.+?) \| (.+) \|$/gm, "$1: $2")
    .replace(/<\/?(details|summary)>/g, "")
    .replace(/^(### |> ?)/gm, "")
    .replace(/\*\*|`|^_|_$/gm, "")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")

function Sent({
  feedback,
  onClose
}: {
  feedback: FeedbackForm
  onClose?: () => void
}) {
  const { t } = useText()
  const { reply } = feedback.form
  let body: ReactNode = null
  if (reply?.filed) body = <p>{t("sent.body", { number: reply.number })}</p>
  else if (reply) {
    const link = reply.ticket.body.match(
      /\]\((https:\/\/github\.com\/[^)]+\/issues\/new[^)]*)\)/
    )?.[1]
    body = (
      <>
        <p>{t("sent.trial")}</p>
        <S.Ticket>
          <strong>{reply.ticket.title}</strong>
          <p>
            {reply.ticket.labels.map(label => (
              <span key={label}>{label}</span>
            ))}
          </p>
          <pre>{asText(reply.ticket.body)}</pre>
        </S.Ticket>
        {link && (
          <p>
            <a href={link} target="_blank" rel="noopener noreferrer">
              {t("sent.trial_link")}
            </a>
          </p>
        )}
      </>
    )
  }
  return (
    <>
      <S.Heading>{t("sent.title")}</S.Heading>
      {body}
      <S.Actions>
        {onClose && (
          <S.Primary type="button" onClick={onClose}>
            {t("sent.close")}
          </S.Primary>
        )}
        <S.Quiet type="button" onClick={feedback.reset}>
          {t("sent.another")}
        </S.Quiet>
      </S.Actions>
    </>
  )
}
