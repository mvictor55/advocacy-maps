import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { useFlags } from "../featureFlags"
import { plainName } from "../issues/hearingNames"
import { placeOfHearing } from "../issues/hearingPlace"
import { Internal } from "../links"
import type { HearingData } from "./hearing"

/* The note a bill's page has for its issue (issues/PartOfThread.tsx). */
const Card = styled.p`
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-md);

  a {
    font-weight: 700;
  }
  /* The second link on a line of its own, a little apart for a thumb. */
  span {
    display: block;
    margin-top: 0.375rem;
  }
`

/**
 * Under a hearing's title: the way to its issue and to the hearing's own
 * page there, which lists the bills it heard as proposals, where each stands
 * and the testimony on them. Shown where the issue pages are on
 * (`issuePages`); nothing for a hearing no issue holds. The second link
 * needs bills on the agenda to lead anywhere, and names the hearing's subject
 * where the standing list of sub-issues has a plain name for it. Where the
 * issue goes by sub-issues a hearing is no part of it and has no page there,
 * so the note names the issue alone.
 */
export function HearingIssueLink({
  hearing: { billsInAgenda, committeeCode, generalCourtNumber, hearingId }
}: {
  hearing: Pick<
    HearingData,
    "billsInAgenda" | "committeeCode" | "generalCourtNumber" | "hearingId"
  >
}) {
  const { issuePages } = useFlags()
  const { t } = useTranslation(["hearing", "issues"])
  if (!issuePages) return null

  const place = placeOfHearing({
    court: generalCourtNumber ? Number(generalCourtNumber) : null,
    id: Number(hearingId),
    committeeCode
  })
  if (!place) return null
  const subject = plainName(Number(hearingId))

  return (
    <Card>
      {t(place.hearingHref ? "issue.part_of" : "issue.issue")}{" "}
      <Internal href={place.issueHref}>
        {t(`catalog.issues.${place.issueKey}`, { ns: "issues" })}
      </Internal>
      {place.hearingHref && billsInAgenda && billsInAgenda.length > 0 && (
        <span>
          <Internal href={place.hearingHref}>
            {subject
              ? t("issue.bills_link_named", { subject })
              : t("issue.bills_link")}
          </Internal>
        </span>
      )}
    </Card>
  )
}
