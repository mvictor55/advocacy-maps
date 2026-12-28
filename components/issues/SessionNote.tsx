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

/** On the pages of a session that is over: that it is, and what that means
 * for what is listed. Nothing while it runs. */
export function SessionNote({
  court,
  hrefOf
}: {
  court: number
  /** The same page in another session, where it has one. */
  hrefOf?: (court: number) => string
}) {
  const { t, i18n } = useTranslation("issues")
  const lastDay = lastDayOf(court)
  if (!lastDay || !sessionOver(court)) return null
  const newest = issueSessions[0]
  return (
    <Note role="note">
      <strong>
        {t("session.ended", {
          session: sessionYears(court),
          date: lastDay
            .setLocale(i18n.language)
            .toLocaleString(DateTime.DATE_FULL)
        })}
      </strong>{" "}
      {t("session.ended_more")}
      {hrefOf && newest !== court && (
        <>
          {" "}
          <DottedInternal href={hrefOf(newest)}>
            {t("session.see", { session: sessionYears(newest) })}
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
