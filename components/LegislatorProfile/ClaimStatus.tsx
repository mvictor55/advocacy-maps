import { useTranslation } from "next-i18next"
import styled from "styled-components"

import { LegislatorClaim } from "./claim"
import { Chip } from "./ProfileUi"

import { useAuth } from "components/auth"
import { legislatorSignUpRequested } from "components/auth/redux"
import { useProfile } from "components/db"
import { useAppDispatch } from "components/hooks"

/**
 * The public marker of whether the legislator's office manages this page.
 * Shown to everyone, on every legislator's page.
 */
export function ClaimMarker({
  claim,
  title
}: {
  /** `undefined` while it is being read. */
  claim: LegislatorClaim | null | undefined
  /** "Rep. Lastname" */
  title: string
}) {
  const { t } = useTranslation("legislators")
  if (claim === undefined) return null
  return claim ? (
    <Chip $tone="green">{t("claim.claimed", { title })}</Chip>
  ) : (
    <Chip>{t("claim.unclaimed")}</Chip>
  )
}

const PromptRow = styled.div`
  border-top: 1px solid var(--maple-card-outline, #b8c0c9);
  color: #6c757d;
  font-size: 14px;
  margin-top: 12px;
  padding-top: 12px;
  width: 100%;
`

const LinkButton = styled.button.attrs({ type: "button" })`
  background: none;
  border: 0;
  color: #1a3185;
  font: inherit;
  font-weight: 700;
  min-height: 24px;
  padding: 0;
  text-decoration: underline;
`

/**
 * Under the header of an unclaimed page: the way in to the legislator sign-up
 * (docs/legislator-signup.md), which opens with this legislator chosen.
 * Someone already signed in is told what to do instead, since an account can't
 * be turned into a legislator's from here.
 */
export function ClaimPrompt({
  claim,
  memberCode,
  title
}: {
  claim: LegislatorClaim | null | undefined
  memberCode: string
  title: string
}) {
  const { t } = useTranslation("legislators")
  const { user, claims } = useAuth()
  const { profile } = useProfile()
  const dispatch = useAppDispatch()

  if (claim !== null) return null

  if (!user) {
    return (
      <PromptRow>
        {t("claim.prompt", { title })}{" "}
        <LinkButton
          onClick={() => dispatch(legislatorSignUpRequested(memberCode))}
        >
          {t("claim.open")}
        </LinkButton>
        {". "}
        {t("claim.how")}
      </PromptRow>
    )
  }

  if (claims?.role === "pendingLegislator" && profile?.memberId === memberCode)
    return <PromptRow>{t("claim.pending")}</PromptRow>

  return (
    <PromptRow>
      {t("claim.prompt", { title })} {t("claim.signedIn")}
    </PromptRow>
  )
}
