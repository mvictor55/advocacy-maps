import { useTranslation } from "next-i18next"
import { sortBy } from "lodash"
import styled from "styled-components"
import { Internal } from "components/links"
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

const ORDER = ["legislators", "committee"]

/** An email approved for words its author has edited since is not sent, from
 * the moment the edit is published. */
const wasEdited = (e: EmailRecord, version: number | undefined) =>
  (e.status === "notSent" && e.reason === "edited") ||
  (e.status === "waiting" && version !== undefined && e.version !== version)

/** Where one email is, in the words its author reads. "Sent" is all MAPLE
 * knows: never delivered, never opened. */
function Status({
  email,
  edited,
  replaced
}: {
  email: EmailRecord
  edited: boolean
  replaced: boolean
}) {
  const { t } = useTranslation("testimony")
  const { status, reason } = email
  if (edited)
    return <>{t(`emails.status.notSent.${replaced ? "replaced" : "edited"}`)}</>
  if (status === "notSent")
    return <>{t(`emails.status.notSent.${reason ?? "unknown"}`)}</>
  if (status === "sent" || status === "failed")
    return <>{t(`emails.status.${status}`)}</>
  return <>{t("emails.status.waiting")}</>
}

/** Every email approved on one piece of testimony, and where each is. */
export function EmailStatuses({
  records,
  version,
  approveUrl,
  className
}: {
  records: EmailRecord[]
  /** The version of the testimony that is published. */
  version?: number
  /** Where its author can approve an email with what is published. */
  approveUrl?: string
  className?: string
}) {
  const { t } = useTranslation("testimony")
  if (!records.length) return null
  const isReplaced = (e: EmailRecord) =>
    records.some(r => r.kind === e.kind && r.version > e.version)
  const isEdited = (e: EmailRecord) => wasEdited(e, version)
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
            <Status email={r} edited={isEdited(r)} replaced={isReplaced(r)} />
          </li>
        ))}
      </List>
      {approveUrl && records.some(r => isEdited(r) && !isReplaced(r)) && (
        <Internal href={approveUrl}>{t("emails.status.approveNew")}</Internal>
      )}
    </div>
  )
}

/** The same, for the author's testimony on a bill's page. Nothing where MAPLE
 * sends no testimony. */
export function MyEmailStatuses({
  testimony,
  approveUrl,
  className
}: {
  testimony?: { id: string; version: number }
  approveUrl?: string
  className?: string
}) {
  const on = useSending() === "on"
  const { records } = useEmailRecords(on ? testimony?.id : undefined)
  return (
    <EmailStatuses
      records={records ?? []}
      version={testimony?.version}
      approveUrl={approveUrl}
      className={className}
    />
  )
}
