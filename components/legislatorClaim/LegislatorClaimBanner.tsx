import { useAuth } from "components/auth"
import {
  useRecheckEmailVerified,
  useRefreshClaims
} from "components/auth/hooks"
import { useMember, useProfile } from "components/db"
import { Internal } from "components/links"
import { MessageBanner } from "components/shared/MessageBanner"
import { currentGeneralCourt } from "functions/src/shared"
import { Trans, useTranslation } from "next-i18next"
import { ReactNode, useCallback, useEffect, useState } from "react"
import styled from "styled-components"
import { ClaimStatus, errorCode, requestLegislatorClaim } from "./api"
import { HelpLink } from "./HelpLink"

/* A button that reads as the banner's links do (SlimBanner). */
const TextButton = styled.button.attrs({ type: "button" })`
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 0.16em;

  &:disabled {
    opacity: 0.6;
  }
`

type Standing = ClaimStatus | "checking" | "sentAgain" | "tooSoon" | "error"

/** For an account that asked to manage a legislator's page: where the request
 * stands, and what to do next. Moves the request along by itself once the
 * account's email is verified. Shows nothing for any other account. */
export const LegislatorClaimBanner = () => {
  const { user, claims } = useAuth()
  const { profile } = useProfile()
  // Kept once seen, so the banner can say so when the page becomes theirs.
  const [wasPending, setWasPending] = useState(false)
  const isPending = claims?.role === "pendingLegislator"
  useEffect(() => {
    if (isPending) setWasPending(true)
  }, [isPending])

  const memberId = profile?.memberId
  if (!user || !memberId) return null
  if (isPending)
    return <PendingBanner memberId={memberId} email={user.email ?? ""} />
  if (wasPending && claims?.role === "legislator")
    return <ClaimedBanner memberId={memberId} />
  return null
}

const useLegislatorName = (memberId: string) => {
  const { t } = useTranslation("legislatorClaim")
  const { member } = useMember(currentGeneralCourt, memberId)
  return member?.Name ?? t("banner.thisLegislator")
}

const Banner = ({
  heading,
  children
}: {
  heading: ReactNode
  children: ReactNode
}) => (
  <div role="status">
    <MessageBanner icon="/Clock.svg" heading={heading} content={children} />
  </div>
)

const ClaimedBanner = ({ memberId }: { memberId: string }) => {
  const { t } = useTranslation("legislatorClaim")
  const legislator = useLegislatorName(memberId)
  return (
    <Banner heading={t("banner.claimedHeading", { legislator })}>
      <Internal href={`/legislators/${currentGeneralCourt}/${memberId}`}>
        {t("banner.seePage")}
      </Internal>
    </Banner>
  )
}

const PendingBanner = ({
  memberId,
  email
}: {
  memberId: string
  email: string
}) => {
  const { t } = useTranslation("legislatorClaim")
  const { user } = useAuth()
  const legislator = useLegislatorName(memberId)
  const recheck = useRecheckEmailVerified()
  const refreshClaims = useRefreshClaims()
  const [standing, setStanding] = useState<Standing>("checking")
  const emailVerified = Boolean(user?.emailVerified)

  const request = useCallback(
    async (resend: boolean) => {
      setStanding("checking")
      try {
        const { status } = (await requestLegislatorClaim({ resend })).data
        setStanding(resend && status === "linkSent" ? "sentAgain" : status)
        if (status === "claimed") await refreshClaims()
      } catch (err) {
        const code = errorCode(err)
        if (code === "functions/resource-exhausted") {
          setStanding("tooSoon")
          return
        }
        setStanding("error")
        // The office may have turned it down since this page's sign-in, which
        // made the account an ordinary one.
        if (code === "functions/permission-denied") await refreshClaims()
      }
    },
    [refreshClaims]
  )

  useEffect(() => {
    if (emailVerified) void request(false)
  }, [emailVerified, request])

  const heading = t("banner.heading", { legislator })

  if (!emailVerified) {
    return (
      <Banner heading={heading}>
        {t("banner.verifyEmail", { email })}{" "}
        <TextButton
          disabled={recheck.loading}
          onClick={() => recheck.execute().catch(() => {})}
        >
          {t("banner.verified")}
        </TextButton>
        {recheck.status === "success" && !recheck.result && (
          <> {t("banner.notYet")}</>
        )}
      </Banner>
    )
  }

  switch (standing) {
    case "checking":
    case "claimed":
      return <Banner heading={heading}>{t("banner.checking")}</Banner>
    case "linkSent":
      return (
        <Banner heading={heading}>
          {t("banner.linkSent")}{" "}
          <TextButton onClick={() => request(true)}>
            {t("banner.sendAgain")}
          </TextButton>
        </Banner>
      )
    case "sentAgain":
    case "tooSoon":
      return <Banner heading={heading}>{t(`banner.${standing}`)}</Banner>
    case "taken":
    case "needsAdmin":
      return (
        <Banner heading={heading}>
          <Trans
            t={t}
            i18nKey={`banner.${standing}`}
            components={{ help: <HelpLink /> }}
          />
        </Banner>
      )
    case "error":
      return (
        <Banner heading={heading}>
          {t("banner.error")}{" "}
          <TextButton onClick={() => request(false)}>
            {t("banner.tryAgain")}
          </TextButton>
        </Banner>
      )
  }
}
