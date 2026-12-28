import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  Card,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { formatBillId } from "../formatting"
import { isIssue, issueOf } from "../getStarted/issues"
import { maple } from "../links"
import { threadHref } from "./catalog"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { ComparePageProps, CompareSection } from "./loadCompare"
import { Trail } from "./Trail"
import { usePartName } from "./usePartName"

/** A section of the later text. Added words are underlined on a tinted
 * ground and removed words struck through, so neither is told by colour
 * alone. */
const Part = styled.details`
  border-top: 1px solid var(--maple-surface-border);

  > summary {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.75rem;
    min-height: 44px;
    padding: 0.625rem 0;
    cursor: pointer;
  }
  > summary strong {
    color: var(--maple-text-strong);
  }
  > summary span {
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
  > p {
    max-width: 46rem;
    margin: 0 0 1rem;
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--maple-text-body);
    overflow-wrap: anywhere;
  }
  ins {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 2px;
    color: var(--maple-text-strong);
    background: var(--maple-color-blue-subtle-bg);
  }
  del {
    text-decoration: line-through;
    color: var(--maple-text-muted);
  }
`

const Key = styled.p`
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  color: var(--maple-text-muted);

  ins {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    color: var(--maple-text-strong);
    background: var(--maple-color-blue-subtle-bg);
  }
  del {
    text-decoration: line-through;
  }
`

function SectionPart({
  section,
  from
}: {
  section: CompareSection
  from: string
}) {
  const { t } = useTranslation("issues")
  const name =
    section.kind === "removed"
      ? t("compare.section_of", { number: section.fromNumber, bill: from })
      : section.number
      ? t("compare.section", { number: section.number })
      : t("compare.whole")
  const note =
    section.kind === "same" || section.kind === "changed"
      ? t(`compare.kind.${section.kind}`, {
          number: section.fromNumber,
          bill: from
        })
      : t(`compare.kind.${section.kind}`, { bill: from })
  return (
    <Part open={section.kind === "changed" || section.kind === "new"}>
      <summary>
        <strong>{name}</strong>
        <span>{note}</span>
      </summary>
      <p>
        {section.kind === "changed" && section.parts
          ? section.parts.map((part, i) =>
              part.kind === "added" ? (
                <ins key={i}>{part.text}</ins>
              ) : part.kind === "removed" ? (
                <del key={i}>{part.text}</del>
              ) : (
                part.text
              )
            )
          : section.text}
      </p>
    </Part>
  )
}

/**
 * Two bill numbers of a thread, compared section by section
 * (textChanges.ts): the later text's sections in order, each said to be the
 * same as a section of the earlier text, changed from one, or new, then
 * the earlier text's sections that were left out.
 */
export function TextCompare({
  issue,
  part,
  outside,
  thread,
  from,
  to,
  counts,
  words,
  sections
}: ComparePageProps) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const issueName = issue.name ?? t(`catalog.issues.${issue.id}`)
  const [earlier, later] = [formatBillId(from.id), formatBillId(to.id)]
  const inLater = sections.filter(s => s.kind !== "removed")
  const removed = sections.filter(s => s.kind === "removed")
  const unmarked = sections.some(s => s.kind === "changed" && !s.parts)
  return (
    <PageColumn>
      <Trail
        court={issue.court}
        topic={isIssue(issue.id) ? issueOf(issue.id).topic : null}
        issue={{ id: issue.id, name: issueName }}
        part={
          outside
            ? undefined
            : {
                id: part.id,
                name: part.isHearing
                  ? part.name ?? t("catalog.unnamed")
                  : partName(issue.id, part.id, part.name)
              }
        }
      />
      <Card as="header">
        <Eyebrow>{t("compare.eyebrow")}</Eyebrow>
        <Title>{t("compare.title", { from: earlier, to: later })}</Title>
        <Line>
          {t("compare.counts", {
            to: later,
            from: earlier,
            total: inLater.length,
            ...counts
          })}{" "}
          {t("compare.words", { ...words, from_bill: earlier, to_bill: later })}
        </Line>
        <Line>{t("compare.method")}</Line>
        <Line>
          <DottedInternal
            href={threadHref(issue.court, issue.id, part.id, thread)}
          >
            {t("compare.back")}
          </DottedInternal>
          {" · "}
          <DottedInternal
            href={maple.bill({ court: issue.court, id: from.id })}
          >
            {t("compare.read", { bill: earlier })}
          </DottedInternal>
          {" · "}
          <DottedInternal href={maple.bill({ court: issue.court, id: to.id })}>
            {t("compare.read", { bill: later })}
          </DottedInternal>
        </Line>
      </Card>
      <Section aria-labelledby="later-title">
        <SectionTitle id="later-title">
          {t("compare.later_title", { bill: later })}
        </SectionTitle>
        {unmarked ? (
          <Line>{t("compare.unmarked")}</Line>
        ) : (
          <Key>
            {t("compare.key_lead")} <ins>{t("compare.key_added")}</ins>{" "}
            <del>{t("compare.key_removed")}</del>
          </Key>
        )}
        {inLater.map((section, i) => (
          <SectionPart key={i} section={section} from={earlier} />
        ))}
      </Section>
      {removed.length > 0 && (
        <Section aria-labelledby="removed-title">
          <SectionTitle id="removed-title">
            {t("compare.removed_title", { from: earlier, to: later })}
          </SectionTitle>
          {removed.map((section, i) => (
            <SectionPart key={i} section={section} from={earlier} />
          ))}
        </Section>
      )}
    </PageColumn>
  )
}
