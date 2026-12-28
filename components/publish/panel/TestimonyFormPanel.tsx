import { useEffect } from "react"
import { useAuth } from "../../auth"
import { Spinner } from "../../bootstrap"
import { Bill } from "../../db"
import { useAppDispatch } from "../../hooks"
import { resolveBill, usePanelStatus } from "../hooks"
import {
  CompleteTestimony,
  CreateTestimony,
  PanelCtaVariant,
  PendingLegislator,
  PendingUpgrade,
  SignedOut,
  UnverifiedEmail,
  WritesOn
} from "./ctas"
import { ThankYouModal } from "./ThankYouModal"
import { YourTestimony } from "./YourTestimony"
import { useTranslation } from "next-i18next"

export const TestimonyFormPanel = ({
  bill,
  ballotQuestionId,
  variant = "default",
  signedOutAsButton = false,
  writesOn
}: {
  bill: Bill
  ballotQuestionId?: string
  variant?: PanelCtaVariant
  /** For a signed-out reader, the sign-in button alone in place of the
   * panel around it. Every other state of the panel is as it is without. */
  signedOutAsButton?: boolean
  /** The bill new testimony goes on, where it isn't this one: the number that
   * carries the bill's proposal now. Testimony the reader has already given
   * or begun on this bill stays where it is. */
  writesOn?: WritesOn
}) => {
  const dispatch = useAppDispatch()
  const authorUid = useAuth().user?.uid
  useEffect(() => {
    dispatch(resolveBill({ bill, ballotQuestionId }))
  }, [authorUid, bill, ballotQuestionId, dispatch])
  return (
    <div className={variant === "ballotQuestion" ? "mt-3" : "mt-4"}>
      <ThankYouModal />
      <Panel
        variant={variant}
        signedOutAsButton={signedOutAsButton}
        writesOn={writesOn}
      />
    </div>
  )
}

const Panel = ({
  variant,
  signedOutAsButton,
  writesOn
}: {
  variant: PanelCtaVariant
  signedOutAsButton: boolean
  writesOn?: WritesOn
}) => {
  const status = usePanelStatus()

  switch (status) {
    case "loading":
      return <LoadingPanel variant={variant} />
    case "signedOut":
      return (
        <SignedOut
          variant={variant}
          asButton={signedOutAsButton}
          writesOn={writesOn}
        />
      )
    case "unverified":
      return <UnverifiedEmail variant={variant} />
    case "noTestimony":
      return <CreateTestimony variant={variant} writesOn={writesOn} />
    case "createInProgress":
      return <CompleteTestimony variant={variant} />
    case "pendingUpgrade":
      return <PendingUpgrade variant={variant} />
    case "pendingLegislator":
      return <PendingLegislator variant={variant} />
    default:
      return <YourTestimony variant={variant} />
  }
}

const LoadingPanel = ({ variant }: { variant: PanelCtaVariant }) => {
  const { t } = useTranslation("testimony")
  const loadingText =
    variant === "ballotQuestion"
      ? t("ballotQuestion.panel.loading")
      : t("panel.loading")

  return (
    <div
      className={
        variant === "ballotQuestion"
          ? "rounded border bg-light px-3 py-3 small text-body-secondary d-flex align-items-center gap-2"
          : "rounded border bg-light px-3 py-3 text-body-secondary d-flex align-items-center gap-2"
      }
    >
      <Spinner animation="border" size="sm" />
      <span>{loadingText}</span>
    </div>
  )
}
