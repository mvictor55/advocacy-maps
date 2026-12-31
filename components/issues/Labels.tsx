import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { FromTag } from "./FromTag"

/**
 * What kind of bill a proposal is, where that is worth knowing before anything
 * else: a city's or town's own request for a law that applies there alone
 * ("Home rule"), or a bill about one named person ("One person"). One can be
 * both.
 *
 * The first is a fixed rule's, from the Legislature's record (functions/src/
 * shared/homeRule.ts). AI drafted the list of the second, and nobody has
 * checked it.
 */
export type Label = "home_rule" | "one_person"

const Chip = styled.span`
  display: inline-block;
  padding: 0.0625rem 0.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.5;
  color: var(--maple-text-strong);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-md);
`

const Chips = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0.25rem 0;
`

const Explained = styled.dl`
  margin: 0;

  dt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    margin-top: 0.75rem;
    font-weight: 400;
  }
  dd {
    margin: 0.25rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
`

export const labelsOf = (homeRule?: boolean, onePerson?: boolean): Label[] => [
  ...(homeRule ? (["home_rule"] as const) : []),
  ...(onePerson ? (["one_person"] as const) : [])
]

/** The labels alone, for a row in a list and the top of a page. */
export function Labels({ labels }: { labels: Label[] }) {
  const { t } = useTranslation("issues")
  if (labels.length === 0) return null
  return (
    <Chips>
      {labels.map(label => (
        <Chip key={label}>{t(`label.${label}.name`)}</Chip>
      ))}
    </Chips>
  )
}

/** Each label with what it means and who put it there. */
export function LabelsExplained({ labels }: { labels: Label[] }) {
  const { t } = useTranslation("issues")
  if (labels.length === 0) return null
  return (
    <Explained>
      {labels.map(label => (
        <div key={label}>
          <dt>
            <Chip>{t(`label.${label}.name`)}</Chip>
            <FromTag by={label === "home_rule" ? "rule" : "ai"} />
          </dt>
          <dd>{t(`label.${label}.means`)}</dd>
        </div>
      ))}
    </Explained>
  )
}
