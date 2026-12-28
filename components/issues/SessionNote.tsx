import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { issueSessions, lastDayOf, sessionOver, sessionYears } from "./session"

const Note = styled.p`
  max-width: 46rem;
  margin: 1rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  border-left: 4px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-sm);

  strong {
    color: var(--maple-text-strong);
  }
`

/** What the link to a newer session offers there: its issues, this issue's
 * sub-issues, or this very thing. Keys under "session" in issues.json. */
type Follow = "follow_all" | "follow_issue" | "follow"

/**
 * What a reader has to know about the session a page is for, where it is not
 * simply the one under way:
 *
 * - it is over: that it is, and what that means for what is listed;
 * - it is over and a newer one has pages: that this is last session's, not
 *   the current one, with a link to the same page there, where things can be
 *   followed;
 * - the newer one's bills are awaited (opening.ts), which only the list of
 *   issues is told: that this is why the earlier session is shown, and on
 *   the new session's own list, that its bills are still to come.
 *
 * Nothing on the pages of the newest session while it runs and has bills.
 */
export function SessionNote({
  court,
  hrefOf,
  follow = "follow",
  awaited = null
}: {
  court: number
  /** The same page in another session, where it has one. */
  hrefOf?: (court: number) => string
  follow?: Follow
  /** The newest session, while its bills are awaited; only the list of
   * issues is told. */
  awaited?: number | null
}) {
  const { t, i18n } = useTranslation("issues")
  const [newest, before] = issueSessions
  if (awaited === court)
    return (
      <Note role="note">
        <strong>{t("session.new", { session: sessionYears(court) })}</strong>{" "}
        {t("session.new_more")}
        {hrefOf && before !== undefined && (
          <>
            {" "}
            <DottedInternal href={hrefOf(before)}>
              {t("session.see", { session: sessionYears(before) })}
            </DottedInternal>
          </>
        )}
      </Note>
    )
  const lastDay = lastDayOf(court)
  if (!lastDay) return null
  const over = sessionOver(court)
  /** A later session with issue pages. */
  const newer = newest > court ? newest : null
  // While it runs, only the list of issues has something to say: why it
  // is not the newer session's that is shown.
  if (!over && (newer === null || awaited === null)) return null
  const session = sessionYears(court)
  const date = lastDay
    .setLocale(i18n.language)
    .toLocaleString(DateTime.DATE_FULL)
  return (
    <Note role="note">
      <strong>
        {!over
          ? t("session.ending", {
              session,
              date,
              next: sessionYears(newer as number)
            })
          : newer !== null && court === before
          ? t("session.last", { session, date })
          : t("session.ended", { session, date })}
      </strong>
      {over && <> {t("session.ended_more")}</>}
      {awaited !== null && (
        <>
          {" "}
          {t("session.awaited", {
            session: sessionYears(awaited),
            shown: session
          })}
        </>
      )}
      {hrefOf && newer !== null && (
        <>
          {" "}
          <DottedInternal href={hrefOf(newer)}>
            {t(`session.${follow}`, { session: sessionYears(newer) })}
          </DottedInternal>
        </>
      )}
    </Note>
  )
}

const Switch = styled.nav`
  margin: 0.75rem 0 0;

  ul {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 1.25rem;
    margin: 0;
    padding: 0;
    font-size: 0.9375rem;
  }
  a,
  span {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
  span {
    font-weight: 700;
    color: var(--maple-text-strong);
  }
`

/** The sessions a page can be read for, once there is more than one. */
export function SessionSwitch({
  court,
  hrefOf
}: {
  court: number
  hrefOf: (court: number) => string
}) {
  const { t } = useTranslation("issues")
  if (issueSessions.length < 2) return null
  return (
    <Switch aria-label={t("session.label")}>
      <ul>
        {issueSessions.map(other => (
          <li key={other}>
            {other === court ? (
              <span aria-current="true">{sessionYears(other)}</span>
            ) : (
              <DottedInternal href={hrefOf(other)}>
                {sessionYears(other)}
              </DottedInternal>
            )}
          </li>
        ))}
      </ul>
    </Switch>
  )
}
