import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { partHref, proposalHref } from "./address"
import { fatesOf } from "./fates"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { ProposalPageProps } from "./loadProposal"
import { proposalTitle } from "./proposalTitle"
import { usePartName } from "./usePartName"

const Others = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;

  li {
    position: relative;
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  /* The whole row opens its page, so there is a target of a size to tap. */
  li > a::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  li span {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
`

/** Others of each sub-issue a proposal is associated with, and the way to all of
 * them: the last of its page's sections. */
export function NeighborSections({
  court,
  neighbors,
  over
}: Pick<ProposalPageProps, "court" | "neighbors"> & {
  /** Whether the session is over. */
  over: boolean
}) {
  const { t, i18n } = useTranslation("issues")
  const partName = usePartName()
  return (
    <>
      {neighbors.map(({ part, proposals }) => (
        <Section
          key={`${part.issue} ${part.id}`}
          aria-labelledby={`others-${part.id}`}
        >
          <SectionTitle id={`others-${part.id}`}>
            {t("thread.others.in_sub_issue", {
              subIssue: partName(part.issue, part.id, part.name)
            })}
          </SectionTitle>
          {proposals.length > 0 && (
            <Others>
              {proposals.map(other => (
                <li key={other.id}>
                  <DottedInternal href={proposalHref(court, other.id)}>
                    {proposalTitle(other)}
                  </DottedInternal>
                  <span>{fatesOf(t, i18n.language, other.bills, over)}</span>
                </li>
              ))}
            </Others>
          )}
          <Line>
            <DottedInternal href={partHref(court, part.issue, part.id)}>
              {t("proposal.all_in_sub_issue")}
            </DottedInternal>
          </Line>
        </Section>
      ))}
    </>
  )
}
