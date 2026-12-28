import styled from "styled-components"

export const Panel = styled.div`
  color: var(--maple-text-body);
  outline: none;
  /* Room above it when a new step scrolls to its top. */
  scroll-margin-top: 1.5rem;

  a {
    color: var(--maple-brand-primary);
    text-decoration: underline;
  }
  p {
    margin: 0 0 1rem;
  }
`

export const Intro = styled.p`
  line-height: 1.5;
`

export const Heading = styled.h3`
  margin: 0 0 1rem;
  font-family: var(--maple-font-heading);
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const label = `
  margin: 0 0 0.375rem;
  font-size: 1rem;
  font-weight: 600;
  color: var(--maple-text-strong);
`

export const Kinds = styled.fieldset`
  margin: 0 0 1.25rem;

  legend {
    ${label}
    margin-bottom: 0.5rem;
  }
  > div {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--maple-border-default);
    border-radius: var(--maple-radius-lg);
    line-height: 1.25;
    cursor: pointer;
  }
  label[data-on] {
    border-color: var(--maple-brand-primary);
    background: var(--maple-surface-accent);
    color: var(--maple-text-strong);
  }
  label:focus-within {
    outline: 3px solid var(--maple-focus-ring);
  }
  input {
    flex: none;
    accent-color: var(--maple-brand-primary);
  }
  @media (max-width: 479.98px) {
    > div {
      grid-template-columns: 1fr;
    }
  }
`

export const Field = styled.div`
  margin-bottom: 1.25rem;

  > label:first-child {
    ${label}
    display: block;
  }
  textarea,
  input[type="email"] {
    display: block;
    width: 100%;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--maple-text-muted);
    border-radius: var(--maple-radius-lg);
    background: var(--maple-surface-base);
    color: var(--maple-text-strong);
    /* 16px, or a phone zooms in on the field. */
    font-size: 1rem;
    line-height: 1.5;
  }
  textarea {
    resize: vertical;
  }
  textarea:focus,
  input[type="email"]:focus {
    border-color: var(--maple-brand-primary);
    outline: 3px solid var(--maple-focus-ring);
  }
  [aria-invalid] {
    border-color: var(--maple-brand-danger);
  }
`

export const Hint = styled.p`
  &&& {
    margin: 0.375rem 0 0;
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
`

export const Alert = styled.p`
  &&& {
    margin: 0.5rem 0 0.75rem;
    color: var(--maple-brand-danger);
  }
`

export const Check = styled.label`
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.625rem;
  line-height: 1.4;
  cursor: pointer;

  input {
    flex: none;
    width: 1.125rem;
    height: 1.125rem;
    margin-top: 0.125rem;
    accent-color: var(--maple-brand-primary);
  }
`

export const Trap = styled.div`
  position: absolute;
  left: -10000px;
`

export const Details = styled.details`
  margin-bottom: 1.25rem;
  font-size: 0.875rem;

  summary {
    color: var(--maple-text-muted);
    cursor: pointer;
  }
  dl {
    margin: 0.5rem 0 0;
    padding: 0.75rem;
    border-radius: var(--maple-radius-lg);
    background: var(--maple-surface-page);
  }
  dl > div {
    display: flex;
    gap: 0.75rem;
    padding: 0.125rem 0;
  }
  dt {
    flex: none;
    width: 6.5rem;
    font-weight: 600;
  }
  dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
`

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
`

const button = `
  min-height: 2.75rem;
  padding: 0.5rem 1.25rem;
  border-radius: var(--maple-radius-lg);
  font-weight: 600;

  &:focus-visible {
    outline: 3px solid var(--maple-focus-ring);
    outline-offset: 1px;
  }
  &:disabled {
    opacity: 0.6;
  }
`

export const Primary = styled.button`
  ${button}
  border: 1px solid var(--maple-brand-primary);
  background: var(--maple-brand-primary);
  color: var(--maple-text-inverse);

  &:hover:not(:disabled) {
    background: var(--maple-brand-primary-strong);
  }
`

export const Quiet = styled.button`
  ${button}
  border: 1px solid var(--maple-border-default);
  background: var(--maple-surface-base);
  color: var(--maple-brand-primary);

  &:hover:not(:disabled) {
    background: var(--maple-surface-accent);
  }
`

/** The ways out of the chat, apart from answering it. */
export const Foot = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--maple-surface-border);
`

export const Turns = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.625rem;
  max-height: 45vh;
  margin-bottom: 1rem;
  overflow-y: auto;
`

export const Bubble = styled.div<{ $mine: boolean }>`
  max-width: 85%;
  padding: 0.625rem 0.875rem;
  border-radius: 0.75rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  ${({ $mine }) =>
    $mine
      ? `align-self: flex-end;
         background: var(--maple-brand-primary);
         color: var(--maple-text-inverse);`
      : `background: var(--maple-surface-page);
         border: 1px solid var(--maple-surface-border);
         color: var(--maple-text-strong);`}
`

export const Card = styled.section`
  margin-bottom: 1.25rem;
  padding: 1rem;
  border: 1px solid var(--maple-border-default);
  border-radius: var(--maple-radius-xl);
  background: var(--maple-surface-page);

  h4 {
    margin: 0 0 0.75rem;
    font-family: var(--maple-font-heading);
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.35;
    color: var(--maple-text-strong);
  }
  dl,
  dd,
  ol {
    margin: 0;
  }
  dl > div + div {
    margin-top: 0.75rem;
  }
  dt {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--maple-text-muted);
  }
  dd {
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  ol {
    padding-left: 1.25rem;
  }
`

export const Similar = styled.section`
  margin-bottom: 1.25rem;

  > p {
    ${label}
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li + li {
    margin-top: 0.75rem;
  }
`

export const Ticket = styled.div`
  margin-bottom: 1rem;
  padding: 1rem;
  border: 1px solid var(--maple-border-default);
  border-radius: var(--maple-radius-xl);
  background: var(--maple-surface-page);

  strong {
    color: var(--maple-text-strong);
  }
  > p {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin: 0.5rem 0 0.75rem;
  }
  span {
    padding: 0.125rem 0.625rem;
    border: 1px solid var(--maple-border-default);
    border-radius: var(--maple-radius-pill);
    font-size: 0.8125rem;
  }
  pre {
    max-height: 22rem;
    margin: 0;
    overflow-y: auto;
    font-family: inherit;
    font-size: 0.8125rem;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
`
