import { useTranslation } from "next-i18next"
import { FormEvent, useRef, useState } from "react"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import {
  fetchTranscriptionData,
  formatMilliseconds,
  formatTotalSeconds,
  Paragraph
} from "../hearing/hearing"
import { maple } from "../links"
import { markTerms, matches, searchTerms, snippet } from "./search"
import type { IssueHearing } from "./types"

const Form = styled.form`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0 0;

  input {
    flex: 1 1 14rem;
    min-width: 0;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    font-size: 0.9375rem;
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-text-muted);
    border-radius: var(--maple-radius-md);
  }
  button {
    min-height: 44px;
    padding: 0.5rem 1rem;
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
    border: 0;
    border-radius: var(--maple-radius-md);
  }
  input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Label = styled.label`
  display: block;
  margin: 1.25rem 0 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Note = styled.p`
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

const Results = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--maple-text-body);

  li {
    padding: 0.5rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  mark {
    padding: 0;
    font-weight: 700;
    color: inherit;
    background: var(--maple-color-blue-subtle-bg);
  }
`

/** How many matching passages show before the rest are left to the
 * hearing's own page. */
const SHOWN = 6

/** Searches offered by name, each a button of a size to tap. */
const Offered = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
  color: var(--maple-text-muted);

  button {
    min-height: 2.75rem;
    padding: 0 0.875rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-pill);
  }
  button:hover {
    border-color: var(--maple-text-muted);
  }
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

type Hit = { video: number; paragraph: Paragraph }

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "failed" }
  | { status: "done"; terms: string[]; hits: Hit[] }

/**
 * A search of what was said at a sub-issue's hearing, on the issue's page.
 * The hearing's transcripts are read the first time someone searches, in
 * the reader's browser. Each passage found opens the hearing's page at that
 * moment of its video. Renders nothing for a hearing with no transcript.
 */
export function HearingSearch({
  hearing,
  inputId,
  suggestions = []
}: {
  hearing: IssueHearing
  inputId: string
  /** Searches to offer under the box, each run on a click: a thread's bill
   * numbers, as a witness would say them. */
  suggestions?: string[]
}) {
  const { t } = useTranslation("issues")
  const [query, setQuery] = useState("")
  const [state, setState] = useState<State>({ status: "idle" })
  // The hearing's transcripts, read once.
  const loaded = useRef<Promise<Hit[]> | null>(null)

  if (hearing.transcripts.length === 0) return null

  const load = () =>
    (loaded.current ??= Promise.all(
      hearing.transcripts.map(async ({ video, transcriptionId }) =>
        (await fetchTranscriptionData(transcriptionId)).map(
          (paragraph): Hit => ({ video, paragraph })
        )
      )
    ).then(all => all.flat()))

  const search = (e: FormEvent) => {
    e.preventDefault()
    return run(query)
  }

  const run = async (asked: string) => {
    const terms = searchTerms(asked)
    if (terms.length === 0) return setState({ status: "idle" })
    setState({ status: "loading" })
    try {
      const all = await load()
      setState({
        status: "done",
        terms,
        hits: all.filter(h => matches(h.paragraph.text, terms))
      })
    } catch {
      // Let the next search try the read again.
      loaded.current = null
      setState({ status: "failed" })
    }
  }

  const at = (hit: Hit) =>
    `${maple.hearing(hearing)}?v=${hit.video}&t=${formatTotalSeconds(
      hit.paragraph.start
    )}`

  return (
    <div>
      <Label htmlFor={inputId}>{t("said.label")}</Label>
      <Form role="search" onSubmit={search}>
        <input
          id={inputId}
          type="search"
          value={query}
          placeholder={t("said.placeholder")}
          onChange={e => setQuery(e.target.value)}
        />
        <button type="submit">{t("said.search")}</button>
      </Form>
      {suggestions.length > 0 && (
        <Offered>
          {t("said.try")}
          {suggestions.map(asked => (
            <button
              key={asked}
              type="button"
              onClick={() => {
                setQuery(asked)
                run(asked)
              }}
            >
              {asked}
            </button>
          ))}
        </Offered>
      )}
      <div aria-live="polite">
        {state.status === "loading" && <Note>{t("said.loading")}</Note>}
        {state.status === "failed" && <Note>{t("said.failed")}</Note>}
        {state.status === "done" && (
          <>
            <Note as="p">
              {state.hits.length === 0
                ? t("said.none")
                : t("said.count", { count: state.hits.length })}
            </Note>
            <Results>
              {state.hits.slice(0, SHOWN).map(hit => (
                <li key={`${hit.video}-${hit.paragraph.start}`}>
                  <DottedInternal href={at(hit)}>
                    {formatMilliseconds(hit.paragraph.start)}
                  </DottedInternal>{" "}
                  {markTerms(
                    snippet(hit.paragraph.text, state.terms),
                    state.terms
                  ).map((part, i) =>
                    part.hit ? <mark key={i}>{part.text}</mark> : part.text
                  )}
                </li>
              ))}
            </Results>
            {state.hits.length > SHOWN && (
              <Note>
                {t("said.more", { count: state.hits.length - SHOWN })}{" "}
                <DottedInternal href={maple.hearing(hearing)}>
                  {t("said.more_link")}
                </DottedInternal>
              </Note>
            )}
          </>
        )}
      </div>
      <Note>{t("said.note")}</Note>
    </div>
  )
}
