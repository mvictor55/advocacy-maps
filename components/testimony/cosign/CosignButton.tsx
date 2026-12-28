import { useTranslation } from "next-i18next"
import { useRouter } from "next/compat/router"
import { useEffect, useState } from "react"
import { Button } from "react-bootstrap"
import { cosignRefusal } from "functions/src/testimony/cosign"
import { useAuth } from "components/auth"
import { authStepChanged } from "components/auth/redux"
import {
  askToSignIn,
  takeAsked,
  useSignInResumeFlag
} from "components/auth/signInResume"
import type { Testimony } from "components/db"
import { useAppDispatch } from "components/hooks"
import { usePublishState } from "components/publish/hooks/usePublishState"
import { testimonyChangedElsewhere } from "components/publish/redux"
import { CosignModal } from "./CosignModal"
import { linkStyle } from "./helpers"
import { useCosignParent } from "./useCosignParent"
import { WithdrawCosignButton } from "./WithdrawCosign"

/** Roles that cannot publish testimony yet, so are offered no cosign. */
const cannotPublish = (role?: string) =>
  role === "pendingUpgrade" || role === "pendingLegislator"

/**
 * "Cosign" on someone's testimony on a bill. Shown only where the rules allow
 * a cosign: not on the reader's own testimony, a legislator's or a cosign,
 * and not once the reader has testified on the bill. Where they have cosigned
 * this testimony it says so, and lets them withdraw. A signed-out visitor is
 * taken to sign in first. With `signInResume` on, that is the log-in page,
 * which names the cosign and leads back here with the form open
 * (components/auth/signInResume.ts); the form itself says why where the
 * reader turns out not to be able to cosign.
 */
export function CosignButton({ testimony }: { testimony: Testimony }) {
  const { t } = useTranslation("testimony")
  const { user, claims } = useAuth()
  const dispatch = useAppDispatch()
  const publish = usePublishState()
  const [open, setOpen] = useState(false)
  const [cosigned, setCosigned] = useState(false)
  const router = useRouter()
  const resume = useSignInResumeFlag()
  const uid = user?.uid
  useEffect(() => {
    if (resume && uid && takeAsked("cosign", testimony.id)) setOpen(true)
  }, [resume, uid, testimony.id])

  if (testimony.ballotQuestionId || testimony.conferenceId) return null
  if (cosignRefusal(user?.uid, testimony)) return null
  if (cannotPublish(claims?.role)) return null

  // On the bill's own page the reader's testimony on it is already loaded.
  const mine =
    user &&
    !publish.ballotQuestionId &&
    publish.bill?.id === testimony.billId &&
    publish.bill?.court === testimony.court
      ? publish.publication
      : undefined
  const signed = cosigned || mine?.cosignOfId === testimony.id
  // One input per person per bill: nothing to offer once they have testified.
  if (mine && !signed && !open) return null

  const name = testimony.fullName || testimony.authorDisplayName
  return (
    <>
      {signed ? (
        <span className="text-body-secondary">{t("cosign.yours")}</span>
      ) : (
        <Button
          variant="link"
          className={linkStyle}
          aria-label={t("cosign.buttonLabel", { name })}
          onClick={() =>
            user
              ? setOpen(true)
              : resume && router
              ? router.push(
                  askToSignIn({
                    action: "cosign",
                    target: testimony.id,
                    name,
                    path: router.asPath
                  })
                )
              : dispatch(authStepChanged("start"))
          }
        >
          {t("cosign.button")}
        </Button>
      )}
      <WithdrawCosignButton
        cosign={mine?.cosignOfId === testimony.id ? mine : undefined}
        onWithdrawn={() => setCosigned(false)}
      />
      {open && (
        <CosignModal
          target={{
            id: testimony.id,
            authorUid: testimony.authorUid,
            name,
            position: testimony.position,
            court: testimony.court,
            billId: testimony.billId
          }}
          onHide={() => setOpen(false)}
          onPosted={() => {
            setCosigned(true)
            dispatch(testimonyChangedElsewhere())
          }}
        />
      )}
    </>
  )
}

/** "Edit note" on the reader's own cosign, which changes its note alone. */
export function EditCosignButton({ cosign }: { cosign: Testimony }) {
  const { t } = useTranslation("testimony")
  const dispatch = useAppDispatch()
  const { parent } = useCosignParent(cosign)
  const [open, setOpen] = useState(false)
  if (!cosign.cosignOfId || !cosign.cosignOfAuthorUid) return null
  return (
    <>
      <Button
        variant="link"
        className={`${linkStyle} text-secondary`}
        onClick={() => setOpen(true)}
      >
        {t("cosign.editNote")}
      </Button>
      {open && (
        <CosignModal
          target={{
            id: cosign.cosignOfId,
            authorUid: cosign.cosignOfAuthorUid,
            name: parent?.fullName || parent?.authorDisplayName,
            position: cosign.position,
            court: cosign.court,
            billId: cosign.billId
          }}
          onHide={() => setOpen(false)}
          onPosted={() => dispatch(testimonyChangedElsewhere())}
        />
      )}
    </>
  )
}
