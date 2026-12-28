import { ReactElement } from "react"
import { Button, ButtonProps, Image } from "react-bootstrap"
import styled from "styled-components"
import { SignInWithButton, useAuth } from "../../auth"
import { signInHref, useSignInResumeFlag } from "../../auth/signInResume"
import { formatBillId } from "../../formatting"
import { Wrap } from "../../links"
import { formUrl, usePublishState } from "../hooks"
import { useTranslation } from "next-i18next"

export type PanelCtaVariant = "default" | "ballotQuestion"

/** The bill new testimony goes on, where it isn't the page's own. */
export type WritesOn = { id: string; court: number }

const Styled = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  background-color: var(--bs-blue);
  border-radius: 1rem;
  padding: 1.5rem 1rem 1.5rem 1rem;
  color: white;

  .title {
    font-size: 1.25rem;
    font-weight: bold;
  }
`

const Cta = ({
  title,
  cta,
  className
}: {
  title: string
  cta: ReactElement
  className?: string
}) => {
  return (
    <Styled className={className}>
      <div className="text-center title">{title}</div>
      <Image alt="" className="mt-2 mb-2" src="/testimony-panel-empty.svg" />
      {cta}
    </Styled>
  )
}

const CompactPanel = ({
  title,
  cta
}: {
  title?: string
  cta: ReactElement
}) => (
  <div className="d-grid gap-3">
    {title && (
      <div className="rounded border bg-light px-3 py-3 small text-body-secondary fw-semibold">
        {title}
      </div>
    )}
    {cta}
  </div>
)

const OpenForm = ({
  label,
  writesOn,
  ...props
}: { label: string; writesOn?: WritesOn } & ButtonProps) => {
  const { bill, ballotQuestionId } = usePublishState()
  if (!bill) return null
  const on = writesOn ?? bill
  return (
    <Wrap href={formUrl(on.id, on.court, "position", ballotQuestionId)}>
      <Button variant="primary" {...props}>
        {label}
      </Button>
    </Wrap>
  )
}

export const CreateTestimony = ({
  variant = "default",
  writesOn
}: {
  variant?: PanelCtaVariant
  writesOn?: WritesOn
}) => {
  const { t } = useTranslation("testimony")
  const namespace =
    variant === "ballotQuestion" ? "ballotQuestion.panel" : "panel"
  const names = writesOn && { bill: formatBillId(writesOn.id) }
  const cta = (
    <OpenForm
      writesOn={writesOn}
      label={
        names
          ? t("panel.writesOn.label", names)
          : t(`${namespace}.createTestimony.label`)
      }
      className={
        variant === "ballotQuestion"
          ? "w-100 py-2 small fw-semibold"
          : undefined
      }
    />
  )

  return variant === "ballotQuestion" ? (
    <CompactPanel cta={cta} />
  ) : (
    <Cta
      title={
        names
          ? t("panel.writesOn.title", names)
          : t(`${namespace}.createTestimony.title`)
      }
      cta={cta}
    />
  )
}

export const CompleteTestimony = ({
  variant = "default"
}: {
  variant?: PanelCtaVariant
}) => {
  const { t } = useTranslation("testimony")
  const namespace =
    variant === "ballotQuestion" ? "ballotQuestion.panel" : "panel"
  // Outside a ballot question, inverse-button makes it white with blue text
  // on the panel's blue (styles/globals.css), where white text on Bootstrap's
  // pale info is hard to read.
  const cta = (
    <OpenForm
      label={t(`${namespace}.completeTestimony.label`)}
      variant={variant === "ballotQuestion" ? "primary" : "info"}
      className={
        variant === "ballotQuestion"
          ? "w-100 py-2 small fw-semibold"
          : "inverse-button"
      }
    />
  )

  return variant === "ballotQuestion" ? (
    <CompactPanel cta={cta} />
  ) : (
    <Cta
      title={t(`${namespace}.completeTestimony.title`)}
      cta={cta}
      className="text-info"
    />
  )
}

export const SignedOut = ({
  variant = "default",
  asButton = false,
  writesOn
}: {
  variant?: PanelCtaVariant
  /** The panel as its button alone, carrying the panel's title: the new
   * bill page at phone width, where the full panel fills the screen. */
  asButton?: boolean
  writesOn?: WritesOn
}) => {
  const { t } = useTranslation("testimony")
  const namespace =
    variant === "ballotQuestion" ? "ballotQuestion.panel" : "panel"
  const title =
    variant === "ballotQuestion"
      ? t(`${namespace}.createTestimony.title`)
      : writesOn
      ? t("panel.writesOn.signIn", { bill: formatBillId(writesOn.id) })
      : t("panel.signedOut.title")
  // With signInResume on, the button leads to the log-in page for this
  // testimony, and from there to the form, in place of the sign-in window
  // that leaves the reader on this page (components/auth/signInResume.ts).
  const { bill, ballotQuestionId } = usePublishState()
  const resume = useSignInResumeFlag()
  const on = writesOn ?? bill
  const href =
    resume && on
      ? signInHref(formUrl(on.id, on.court, "position", ballotQuestionId))
      : undefined
  const cta =
    variant === "ballotQuestion" ? (
      <SignInWithButton
        label={t(`${namespace}.createTestimony.label`)}
        buttonClassName="py-2 small fw-semibold"
        href={href}
      />
    ) : (
      <SignInWithButton href={href} label={asButton ? title : undefined} />
    )

  return variant === "ballotQuestion" ? (
    <CompactPanel cta={cta} />
  ) : asButton ? (
    cta
  ) : (
    <Cta title={title} cta={cta} />
  )
}

export const UnverifiedEmail = ({
  variant = "default"
}: {
  variant?: PanelCtaVariant
}) => {
  const { t } = useTranslation("testimony")
  const id = useAuth().user?.uid!
  const cta = (
    <Wrap href={`/profile?id=${id}`}>
      <Button
        variant="primary"
        className={
          variant === "ballotQuestion"
            ? "w-100 py-2 small fw-semibold"
            : undefined
        }
      >
        {t("panel.unverifiedEmail.label")}
      </Button>
    </Wrap>
  )

  return variant === "ballotQuestion" ? (
    <CompactPanel title={t("panel.unverifiedEmail.title")} cta={cta} />
  ) : (
    <Cta title={t("panel.unverifiedEmail.title")} cta={cta} />
  )
}

export const PendingUpgrade = ({
  variant = "default"
}: {
  variant?: PanelCtaVariant
}) => {
  const { t } = useTranslation("testimony")
  const cta = (
    <Button
      variant="primary"
      disabled
      className={
        variant === "ballotQuestion"
          ? "w-100 py-2 small fw-semibold"
          : undefined
      }
    >
      {t("panel.pendingUpgrade.label")}
    </Button>
  )

  return variant === "ballotQuestion" ? (
    <CompactPanel title={t("panel.pendingUpgrade.title")} cta={cta} />
  ) : (
    <Cta title={t("panel.pendingUpgrade.title")} cta={cta} />
  )
}

export const PendingLegislator = ({
  variant = "default"
}: {
  variant?: PanelCtaVariant
}) => {
  const { t } = useTranslation("testimony")
  const cta = (
    <Button
      variant="primary"
      disabled
      className={
        variant === "ballotQuestion"
          ? "w-100 py-2 small fw-semibold"
          : undefined
      }
    >
      {t("panel.pendingLegislator.label")}
    </Button>
  )

  return variant === "ballotQuestion" ? (
    <CompactPanel title={t("panel.pendingLegislator.title")} cta={cta} />
  ) : (
    <Cta title={t("panel.pendingLegislator.title")} cta={cta} />
  )
}
