import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { useFlags } from "../featureFlags"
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
`

/**
 * Under a hearing's title: the way to its issue, where the issue pages are on
 * (`issuePages`); nothing for a hearing no issue holds. A hearing is an event
 * and no part of an issue, whose bills go by their subjects.
 */
export function HearingIssueLink({
  hearing: { committeeCode, generalCourtNumber, hearingId }
}: {
  hearing: Pick<
    HearingData,
    "committeeCode" | "generalCourtNumber" | "hearingId"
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
  return place ? (
    <Card>
      {t("issue.issue")}{" "}
      <Internal href={place.issueHref}>
        {t(`catalog.issues.${place.issueKey}`, { ns: "issues" })}
      </Internal>
    </Card>
  ) : null
}
