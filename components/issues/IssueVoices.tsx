import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import type { IssueVoices as Voices } from "./catalog"
import { proposalHref } from "./catalog"
import { foldMark } from "./foldMark"
import { Entry, Filed } from "./HearingThreads"
import {
  Group,
  Groups,
  GroupTitle,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import { ProposalRows } from "./ProposalList"
import { shortTitle } from "./shortTitle"

/** How many proposals show their latest testimony; the rest are a list. */
const SHOWN = 4

const Rest = styled.details`
  margin-top: 1rem;

  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

/**
 * What people have said on an issue: testimony is filed on a bill, and here
 * it is gathered across all of the issue's proposals, the latest first.
 * Positions are not added up: each is on one bill's text.
 */
export function IssueVoices({
  court,
  issueKey,
  voices
}: {
  court: number
  issueKey: string
  voices: Voices
}) {
  const { t } = useTranslation("issues")
  const shown = voices.latest.slice(0, SHOWN)
  const rest = voices.latest.slice(SHOWN)
  return (
    <Section
      id="testimony"
      aria-labelledby="testimony-title"
      className="mt-4 mb-0"
    >
      <SectionTitle id="testimony-title">
        {t("hearing.testimony.title")}
      </SectionTitle>
      <Line>
        {t("voices.count", { count: voices.count })}{" "}
        {t("voices.across", { count: voices.latest.length })}
      </Line>
      <Groups>
        {shown.map(({ proposal, count, entry }) => (
          <Group key={proposal.billId}>
            <GroupTitle>
              <DottedInternal href={proposalHref(court, issueKey, proposal)}>
                {proposal.title
                  ? shortTitle(proposal.title)
                  : formatBillId(proposal.billId)}
              </DottedInternal>
            </GroupTitle>
            <Filed>
              <Entry entry={entry} />
            </Filed>
            {count > 1 && (
              <Line>{t("voices.more_here", { count: count - 1 })}</Line>
            )}
          </Group>
        ))}
      </Groups>
      {rest.length > 0 && (
        <Rest>
          <summary>{t("voices.rest", { count: rest.length })}</summary>
          <ProposalRows
            court={court}
            proposals={rest.map(({ proposal }) => proposal)}
            hrefOf={proposal => proposalHref(court, issueKey, proposal)}
            label={t("voices.rest_label")}
          />
        </Rest>
      )}
    </Section>
  )
}
