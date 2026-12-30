import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { ReactNode, useId } from "react"
import { Alert, Form, Spinner } from "react-bootstrap"
import styled from "styled-components"
import { CopyButton } from "components/buttons"
import { timeZone } from "components/db/events"
import { External, Internal } from "components/links"
import type { NoticeDate } from "functions/src/testimonyEmails/notice"
import {
  EmailKind,
  noticeUrl,
  PlanNotice
} from "functions/src/testimonyEmails/plan"
import { EmailPreview } from "./EmailPreview"
import type { TestimonyEmails } from "./useTestimonyEmails"

const Recipient = styled.section`
  padding: 1rem;
  background: var(--maple-surface-base, white);
  border: 1px solid var(--maple-card-edge);
  border-radius: 1rem;

  h4 {
    margin: 0;
    font-family: var(--maple-font-heading);
    font-size: 1.0625rem;
  }
  .form-switch {
    margin: 0;
  }
  > * + * {
    margin-top: 0.75rem;
  }
  > p {
    margin-bottom: 0;
  }
`

const NoticeText = styled.blockquote`
  max-height: 12rem;
  overflow-y: auto;
  margin-bottom: 0;
  padding: 0.5rem 0.875rem;
  border-left: 3px solid var(--maple-card-edge);
  font-size: 0.875rem;
  white-space: pre-line;
  overflow-wrap: anywhere;
`

/** A date in a notice, with its time where the notice gives one. */
const dateText = ({ at, timed }: NoticeDate) =>
  DateTime.fromMillis(at, { zone: timeZone }).toFormat(
    timed ? "cccc, LLLL d 'at' h:mm a" : "cccc, LLLL d"
  )

/** Said wherever the switch is on in the address alone. */
export const TestNotice = ({ className }: { className?: string }) => {
  const { t } = useTranslation("testimony")
  return (
    <Alert variant="warning" className={className}>
      <strong>{t("emails.test.title")}</strong> {t("emails.test.body")}
    </Alert>
  )
}

function NoticeLink({ notice }: { notice: PlanNotice }) {
  const { t } = useTranslation("testimony")
  return (
    <External href={noticeUrl(notice.hearingId)}>
      {t("emails.committee.readNotice", {
        date: DateTime.fromMillis(notice.startsAt, {
          zone: timeZone
        }).toFormat("LLLL d, yyyy")
      })}
    </External>
  )
}

/** One of the two emails: a switch and the exact words where MAPLE can send
 * it, or why it can't. */
function EmailCard({
  emails,
  kind,
  disabled,
  children
}: {
  emails: TestimonyEmails
  kind: EmailKind
  disabled: boolean
  children?: ReactNode
}) {
  const { t } = useTranslation("testimony")
  const id = useId()
  const email = emails.plan![kind]
  const on = emails.isOn(kind)
  return (
    <Recipient aria-labelledby={id}>
      <div className="d-flex justify-content-between align-items-center gap-3">
        <h4 id={id}>{t(`emails.${kind}.title`)}</h4>
        {email.ready && (
          <Form.Check
            type="switch"
            id={`${id}-on`}
            aria-labelledby={`${id} ${id}-says`}
            label={
              <span id={`${id}-says`}>
                {t(on ? "emails.willSend" : "emails.wontSend")}
              </span>
            }
            checked={on}
            disabled={disabled}
            onChange={e => emails.setOn(kind, e.target.checked)}
          />
        )}
      </div>
      {children}
      {email.ready && (
        <EmailPreview
          letter={email.letter}
          label={t(`emails.${kind}.preview`)}
        />
      )}
    </Recipient>
  )
}

function Legislators({
  emails,
  disabled
}: {
  emails: TestimonyEmails
  disabled: boolean
}) {
  const { t } = useTranslation("testimony")
  const plan = emails.plan!.legislators
  return (
    <EmailCard emails={emails} kind="legislators" disabled={disabled}>
      {!plan.ready && (
        <p>
          {t(`emails.legislators.why.${plan.why}`)}{" "}
          {(plan.why === "noLegislators" || plan.why === "noName") && (
            <Internal href="/edit-profile/about-you">
              {t(`emails.legislators.fix.${plan.why}`)}
            </Internal>
          )}
        </p>
      )}
    </EmailCard>
  )
}

/** For testimony MAPLE can't send the committee: its notice, and how its
 * author can. */
function SubmitItYourself({
  notice,
  testimony
}: {
  notice: PlanNotice
  testimony: string
}) {
  const { t } = useTranslation("testimony")
  return (
    <>
      {notice.text && (
        <div>
          <p className="mb-1">{t("emails.committee.whatWeHave")}</p>
          <NoticeText tabIndex={0}>{notice.text}</NoticeText>
        </div>
      )}
      <div>
        <p className="mb-1">{t("emails.committee.yourself.title")}</p>
        <ol className="mb-2">
          <li>
            {t("emails.committee.yourself.open")} <NoticeLink notice={notice} />
          </li>
          <li>{t("emails.committee.yourself.find")}</li>
          <li>{t("emails.committee.yourself.send")}</li>
        </ol>
        <CopyButton
          text={testimony}
          format="text/plain"
          variant="outline-secondary"
          size="sm"
        >
          {t("emails.committee.yourself.copy")}
        </CopyButton>
      </div>
    </>
  )
}

/** That the testimony is counted in the summary the committee gets before its
 * hearing, whatever its author turns off here. */
function InTheSummary({
  emails,
  cosign = false
}: {
  emails: TestimonyEmails
  cosign?: boolean
}) {
  const { t } = useTranslation("testimony")
  const summary = emails.plan!.summary
  if (!summary) return null
  return (
    <p>
      {t(`emails.summary.${summary}`)}{" "}
      <strong>
        {t(cosign ? "emails.summary.cosign" : "emails.summary.testimony")}
      </strong>
    </p>
  )
}

function Committee({
  emails,
  testimony,
  disabled
}: {
  emails: TestimonyEmails
  testimony: string
  disabled: boolean
}) {
  const { t } = useTranslation("testimony")
  const plan = emails.plan!.committee
  if (!plan.ready)
    return (
      <EmailCard emails={emails} kind="committee" disabled={disabled}>
        <p>{t(`emails.committee.why.${plan.why}`)}</p>
        <InTheSummary emails={emails} />
        {plan.notice &&
          (plan.why === "hearingOver" || plan.why === "deadlinePassed" ? (
            <p>
              <NoticeLink notice={plan.notice} />
            </p>
          ) : (
            plan.why !== "noName" && (
              <SubmitItYourself notice={plan.notice} testimony={testimony} />
            )
          ))}
      </EmailCard>
    )
  const { notice, addresses } = plan
  return (
    <EmailCard emails={emails} kind="committee" disabled={disabled}>
      <p>
        {t("emails.committee.address", { address: addresses.join(", ") })}{" "}
        <NoticeLink notice={notice} />
      </p>
      {notice.deadline && (
        <p>
          {t("emails.committee.deadline", { date: dateText(notice.deadline) })}
        </p>
      )}
      <InTheSummary emails={emails} />
    </EmailCard>
  )
}

/**
 * The emails MAPLE would send for testimony on a bill, exactly as they would
 * go out, each to be turned on or off by its author. `kinds` leaves out one
 * that was approved already, or that doesn't apply.
 */
export function EmailReview({
  emails,
  testimony,
  kinds = ["legislators", "committee"],
  cosign = false,
  disabled = false,
  className
}: {
  emails: TestimonyEmails
  /** The author's words, to copy where they have to send them themselves. */
  testimony: string
  kinds?: EmailKind[]
  /** The testimony is a co-sign, which has no email to the committee. */
  cosign?: boolean
  disabled?: boolean
  className?: string
}) {
  const { t } = useTranslation("testimony")
  const { sending, plan, loading, failed, unverified } = emails
  if (sending === "off" || !kinds.length) return null
  return (
    <div className={className}>
      {sending === "test" && <TestNotice className="mb-3" />}
      {unverified ? (
        <p role="alert">{t("emails.unverified")}</p>
      ) : failed ? (
        <p role="alert">{t("emails.loadFailed")}</p>
      ) : !plan ? (
        loading && (
          <div className="d-flex align-items-center gap-2">
            <Spinner animation="border" size="sm" />
            <span>{t("emails.loading")}</span>
          </div>
        )
      ) : (
        <div className="d-flex flex-column gap-3">
          {emails.replacing && (
            <Alert variant="warning" className="mb-0">
              {t("emails.replacing")}
            </Alert>
          )}
          {kinds.some(kind => plan[kind].ready) && (
            <p className="mb-0">{t("emails.intro")}</p>
          )}
          {kinds.includes("legislators") && (
            <Legislators emails={emails} disabled={disabled} />
          )}
          {kinds.includes("committee") && (
            <Committee
              emails={emails}
              testimony={testimony}
              disabled={disabled}
            />
          )}
          {cosign && (
            <div>
              <InTheSummary emails={emails} cosign />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
