import { useTranslation } from "next-i18next"
import { sortBy } from "lodash"
import styled from "styled-components"
import { EmailRecord, useEmailRecords } from "./records"
import { useSending } from "./sending"

const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    padding: 0.5rem 0;
    overflow-wrap: anywhere;
  }
  li + li {
    border-top: 1px solid var(--maple-card-edge);
  }
`

const ORDER = ["legislators", "committee", "cosignTotal"]

/** Where one email is, in the words its author reads. "Sent" is all MAPLE
 * knows: never delivered, never opened. */
function Status({ email }: { email: EmailRecord }) {
  const { t } = useTranslation("testimony")
  const { kind, status, reason } = email
  if (status === "notSent")
    return <>{t(`emails.status.notSent.${reason ?? "unknown"}`)}</>
  if (status === "sent" || status === "failed")
    return <>{t(`emails.status.${status}`)}</>
  return (
    <>
      {t(
        kind === "cosignTotal" && status === "waiting"
          ? "emails.status.waitingTotal"
          : "emails.status.waiting"
      )}
    </>
  )
}

/** Every email approved on one piece of testimony, and where each is. */
export function EmailStatuses({
  records,
  className
}: {
  records: EmailRecord[]
  className?: string
}) {
  const { t } = useTranslation("testimony")
  if (!records.length) return null
  const ordered = sortBy(
    records,
    r => r.version,
    r => ORDER.indexOf(r.kind)
  )
  return (
    <div className={className}>
      <h4 className="fs-6 fw-bold">{t("emails.status.title")}</h4>
      <List>
        {ordered.map(r => (
          <li key={r.id}>
            <span className="d-block fw-semibold">
              {t(`emails.status.to.${r.kind}`, { to: r.letter.to })}
              {r.updated && ` ${t("emails.status.updated")}`}
            </span>
            <Status email={r} />
          </li>
        ))}
      </List>
    </div>
  )
}

/** The same, for the author's testimony on a bill's page. Nothing where MAPLE
 * sends no testimony. */
export function MyEmailStatuses({
  testimonyId,
  className
}: {
  testimonyId?: string
  className?: string
}) {
  const on = useSending() === "on"
  const { records } = useEmailRecords(on ? testimonyId : undefined)
  return <EmailStatuses records={records ?? []} className={className} />
}
