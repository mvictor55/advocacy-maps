import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { ReactNode, RefObject, useRef, useState } from "react"
import styled from "styled-components"
import { timeZone } from "../db/events"
import { useFlags } from "../featureFlags"
import { Internal } from "../links"
import { CatalogHearing, hearingHref, issueHref } from "./catalog"
import { foldMark } from "./foldMark"
import {
  isBlank,
  namesOfHearing,
  namesSubject,
  plainName
} from "./hearingNames"
import { formatDate } from "./IssueDetails"
import { sessionOver } from "./session"
import { usesSubIssues } from "../../functions/src/shared"

/** Where an issue's pages set the menu beside the list rather than over
 * it. */
export const MENU_BESIDE = "(min-width: 62rem)"

/** An issue's page and its hearings' pages: the menu on one side, the list
 * on the other. */
export const Beside = styled.div`
  display: grid;
  /* One column no wider than the page, whatever is in it: without this a
     wide chart or table widens the column past the cards above. */
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;

  @media ${MENU_BESIDE} {
    grid-template-columns: 16.5rem minmax(0, 1fr);
    gap: 1.75rem;
    align-items: start;
  }
`

export const Nav = styled.nav`
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);

  @media ${MENU_BESIDE} {
    padding: 0.5rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  a {
    display: block;
    padding: 0.5rem 0.75rem;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--maple-brand-primary);
    border-radius: var(--maple-radius-md);
    text-decoration: none;
  }
  a:hover {
    background: var(--maple-color-blue-subtle-bg);
  }
  a[aria-current="page"] {
    color: var(--maple-text-strong);
    background: var(--maple-color-blue-subtle-bg);
    box-shadow: inset 3px 0 0 var(--maple-brand-primary);
  }
  a:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
  /* A name can run to several lines; the date tells two alike apart. */
  a b {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-weight: inherit;
  }
  a span {
    display: block;
    font-size: 0.8125rem;
    font-weight: 400;
    color: var(--maple-text-muted);
  }
`

export const Label = styled.h2`
  margin: 0.75rem 0.75rem 0.25rem;
  font-family: var(--maple-font-body);
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--maple-text-muted);
`

/** On a phone the menu is one button that opens it; beside the list it is
 * always open. */
export const Toggle = styled.button`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  min-height: 3rem;
  padding: 0.5rem 1rem;
  font-size: 1rem;
  font-weight: 700;
  text-align: left;
  color: var(--maple-brand-primary);
  background: none;
  border: 0;
  border-radius: inherit;

  &::after {
    content: "";
    width: 0.5rem;
    height: 0.5rem;
    margin: 0 0.25rem 0.25rem 0.75rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  &[aria-expanded="true"]::after {
    margin-bottom: -0.25rem;
    transform: rotate(-135deg);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
  @media ${MENU_BESIDE} {
    display: none;
  }
`

export const Items = styled.div`
  @media (max-width: 61.99rem) {
    padding: 0 0.5rem 0.5rem;

    &[data-open="false"] {
      display: none;
    }
  }
`

/** That a hearing, and not the issue, is what a reader follows. */
export const Hint = styled.p`
  margin: 0;
  padding: 0 0.75rem 0.375rem;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--maple-text-muted);
`

/** Whether a phone's menu is open, where something outside the menu opens it
 * too (FollowAPart). */
export type MenuOpen = {
  open: boolean
  setOpen: (open: boolean) => void
  toggle: RefObject<HTMLButtonElement | null>
}

export const useMenuOpen = (): MenuOpen => {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return { open, setOpen, toggle }
}

const Part = styled.p`
  margin: 0.5rem 0 0;

  button {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0;
    font-size: 1rem;
    font-weight: 700;
    text-align: left;
    color: var(--maple-brand-primary);
    background: none;
    border: 0;
  }
  button::after {
    content: "";
    flex: none;
    width: 0.5rem;
    height: 0.5rem;
    margin: 0 0 0.25rem 0.625rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
  @media ${MENU_BESIDE} {
    display: none;
  }
`

/**
 * On a phone the menu is shut, and the line in it that says its parts can be
 * followed (Hint) is shut away with it. This says so under the issue's
 * description, and opens the menu. Beside the list the menu is open and says
 * it itself, so this is not shown there.
 */
export function FollowAPart({
  menu,
  children
}: {
  menu: MenuOpen
  children: ReactNode
}) {
  return (
    <Part>
      <button
        type="button"
        onClick={() => {
          menu.setOpen(true)
          menu.toggle.current?.focus()
        }}
      >
        {children}
      </button>
    </Part>
  )
}

const Fold = styled.details`
  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--maple-text-body);
    cursor: pointer;
  }
`

/** A hearing's name for a reader: the committee's own, or the date where the
 * committee gave none. */
export const useHearingName = () => {
  const { t, i18n } = useTranslation("issues")
  return (label: string | null, startsAt: number) => {
    if (label && !isBlank(label)) return label
    const date = startsAt
      ? formatDate(
          DateTime.fromMillis(startsAt, { zone: timeZone }),
          i18n.language,
          DateTime.DATE_FULL
        )
      : null
    return date ? t("hearing.untitled", { date }) : t("catalog.unnamed")
  }
}

/** Hearings with the most bills first, and the earlier first among equals,
 * as the guided sign-up lists them (getStarted/hearings.ts): a committee's
 * main hearings come ahead of its handfuls of late bills. */
export const byBillCount = (hearings: CatalogHearing[]) =>
  [...hearings].sort(
    (a, b) => b.billCount - a.billCount || a.startsAt - b.startsAt
  )

/** Whether a hearing says what it was about, by its plain name or by the
 * committee's own. */
const subject = (h: CatalogHearing) =>
  plainName(h.id) !== null || namesSubject(h.label, h.committee)

/** Whether an issue's menu says its hearings can be followed: not once the
 * session is over, and not where sub-issues are followed in their place. */
export const hearingsToFollow = (court: number, hearings: CatalogHearing[]) =>
  !sessionOver(court) && !usesSubIssues(court) && hearings.some(subject)

/**
 * The hearings under an issue, beside its list of proposals. Each narrows the
 * list to what one committee heard on one day. The hearings with a plain
 * name, or whose own names say what they were about, come first, the one
 * with the most bills at the top; the rest ("Late Files", "Hearing 4") are
 * folded under them. Each is named as every list of hearings names it
 * (namesOfHearing).
 */
export function HearingMenu({
  court,
  issueKey,
  hearings,
  current,
  menu
}: {
  court: number
  issueKey: string
  hearings: CatalogHearing[]
  /** The hearing whose page this is; none on the issue's own page. */
  current?: number
  /** Given where the page opens the menu from outside it too. */
  menu?: MenuOpen
}) {
  const { t, i18n } = useTranslation("issues")
  const nameOf = useHearingName()
  const { plainHearingMenuLabel } = useFlags()
  const own = useMenuOpen()
  const { open, setOpen, toggle } = menu ?? own
  if (hearings.length === 0) return null
  const named = byBillCount(hearings.filter(subject))
  const rest = byBillCount(hearings.filter(h => !subject(h)))
  const item = (hearing: CatalogHearing) => {
    const { name, title } = namesOfHearing(hearing)
    const date = formatDate(
      DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
      i18n.language,
      DateTime.DATE_MED
    )
    return (
      <li key={hearing.id}>
        <Internal
          href={hearingHref(court, issueKey, hearing.id)}
          aria-current={hearing.id === current ? "page" : undefined}
        >
          <b>{name ?? nameOf(hearing.label, hearing.startsAt)}</b>
          {title && <span>{title}</span>}
          <span>
            {[date, t("bill_count", { count: hearing.billCount })]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </Internal>
      </li>
    )
  }
  return (
    <Nav aria-label={t("menu.label")}>
      <Toggle
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="hearing-menu"
        onClick={() => setOpen(!open)}
      >
        {t(plainHearingMenuLabel ? "menu.toggle_plain" : "menu.toggle", {
          count: hearings.length
        })}
      </Toggle>
      <Items id="hearing-menu" data-open={open}>
        <ul>
          <li>
            <Internal
              href={issueHref(court, issueKey)}
              aria-current={current === undefined ? "page" : undefined}
            >
              {t("menu.all")}
            </Internal>
          </li>
        </ul>
        {named.length > 0 && (
          <>
            <Label>{t("menu.title")}</Label>
            {current === undefined && hearingsToFollow(court, hearings) && (
              <Hint>{t("menu.follow")}</Hint>
            )}
            <ul>{named.map(item)}</ul>
          </>
        )}
        {rest.length > 0 && (
          <Fold open={named.length === 0 || rest.some(h => h.id === current)}>
            <summary>{t("menu.rest", { count: rest.length })}</summary>
            <ul>{rest.map(item)}</ul>
          </Fold>
        )}
      </Items>
    </Nav>
  )
}
