import ErrorPage from "next/error"
import Head from "next/head"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { Container } from "../bootstrap"
import { useFlags } from "../featureFlags"
import { Internal, maple } from "../links"

const Column = styled.div`
  max-width: 44rem;
  padding: 2rem 0 3rem;

  h1 {
    margin: 0 0 0.75rem;
  }
`

const Lead = styled.p`
  margin: 0;
  font-size: 1.125rem;
  color: var(--maple-text-body);
`

/* The issues page's search box (IssueCatalog.tsx), with its label in view. */
const SearchForm = styled.form`
  margin: 2rem 0 0;

  label {
    display: block;
    margin: 0 0 0.5rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  div {
    display: flex;
    gap: 0.5rem;
  }
  input {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 3.25rem;
    padding: 0.5rem 1rem;
    font-size: 1.125rem;
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
    border: 2px solid var(--maple-brand-primary);
    border-radius: var(--maple-radius-md);
  }
  input::placeholder {
    color: var(--maple-text-muted);
  }
  button {
    flex: none;
    min-height: 3.25rem;
    padding: 0 1.5rem;
    font-weight: 700;
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
    border: 0;
    border-radius: var(--maple-radius-md);
  }
  button:hover {
    background: var(--maple-brand-primary-strong);
  }
  input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }

  /* On a phone, room for the whole of the box's hint. */
  @media (max-width: 479.98px) {
    input {
      padding: 0.5rem 0.75rem;
      font-size: 1rem;
    }
    button {
      padding: 0 1rem;
    }
  }
`

const Ways = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 2rem 0 0;
  padding: 0;
  list-style: none;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 1.25rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    text-decoration: none;
    background: var(--maple-surface-base);
    border: 2px solid var(--maple-brand-primary);
    border-radius: var(--maple-radius-md);
  }
  a:hover {
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
  }
  a:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/**
 * The page for an address the site has nothing at.
 *
 * Where `livePagePolish` is on it says so in plain words and offers ways on:
 * the issue search box and links to Issues and Bills where the issue pages
 * are on (`issuePages`), and links to Bills and the home page where they are
 * not. Where it is off, it is the bare "404" page the live site shows today.
 */
export function NotFound() {
  const { livePagePolish, issuePages } = useFlags()
  const { t } = useTranslation("common")

  if (!livePagePolish)
    return <ErrorPage statusCode={404} withDarkMode={false} />

  return (
    <Container>
      <Head>
        <title>
          {`${t("notFound.title")} | ${t("maple_abbr")}: ${t(
            "maple_fullName"
          )}`}
        </title>
      </Head>
      <Column>
        <h1>{t("notFound.title")}</h1>
        <Lead>{t("notFound.lead")}</Lead>
        {issuePages && (
          // The issues page answers a search in its address (/issues?q=…).
          <SearchForm action="/issues" method="get" role="search">
            <label htmlFor="not-found-search">
              {t("notFound.search.label")}
            </label>
            <div>
              <input
                id="not-found-search"
                type="search"
                name="q"
                required
                placeholder={t("notFound.search.placeholder")}
              />
              <button type="submit">{t("notFound.search.button")}</button>
            </div>
          </SearchForm>
        )}
        <Ways aria-label={t("notFound.ways")}>
          {issuePages && (
            <li>
              <Internal href="/issues">{t("notFound.issues")}</Internal>
            </li>
          )}
          <li>
            <Internal href={maple.billSearch()}>{t("notFound.bills")}</Internal>
          </li>
          {!issuePages && (
            <li>
              <Internal href={maple.home()}>{t("notFound.home")}</Internal>
            </li>
          )}
        </Ways>
      </Column>
    </Container>
  )
}
