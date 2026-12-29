import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { Card, CardTitle, DottedInternal } from "../conference/styles"
import { External } from "../links"
import { placesNaming, rankNeeds } from "./rankedNeeds"
import type { Need, NeedsConfig } from "./types"

const Block = styled(Card)`
  margin-bottom: 1.5rem;
`

const Title = styled(CardTitle)`
  margin-bottom: 0.5rem;
`

const Text = styled.p`
  max-width: 48rem;
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const List = styled.ol`
  list-style: none;
  margin: 1.25rem 0 1rem;
  padding: 0;
`

const Item = styled.li`
  padding: 0.75rem 0;
  border-top: 1px solid var(--maple-surface-border);
`

const Top = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--maple-text-strong);
`

const Count = styled.span`
  flex: none;
`

/** How many of the assessments name the need, drawn. The count beside the
 * need's name says the same in words. */
const Bar = styled.div`
  height: 0.75rem;
  margin: 0.375rem 0;
  background: var(--maple-surface-muted);
  border-radius: 4px;

  span {
    display: block;
    height: 100%;
    background: var(--maple-brand-primary);
    border-radius: inherit;
  }
`

const Under = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const Sources = styled.details`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  summary {
    padding: 0.625rem 0;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  p {
    margin: 0 0 0.5rem;
  }
  ul {
    margin: 0;
    padding-left: 1.25rem;
  }
  li + li {
    margin-top: 0.25rem;
  }
`

/** Where a need's bills are: a sub-issue further down the page, or another
 * issue's page. */
const billsHref = (court: number, need: Need) =>
  need.subIssueId
    ? `#${need.subIssueId}`
    : need.issueId
    ? `/issues/${court}/${need.issueId}`
    : null

/**
 * What communities say they need: each need the assessments name, with how
 * many of them name it and where those are from, most often named first. A
 * need with bills on MAPLE's issue pages links to them. Under the list are
 * the assessments themselves and how they were counted.
 */
export function Needs({ court, needs }: { court: number; needs: NeedsConfig }) {
  const { t } = useTranslation("issues")
  const total = needs.assessments.length
  return (
    <Block aria-labelledby="needs-title">
      <Title id="needs-title">{t("needs.title")}</Title>
      <Text>{needs.intro}</Text>
      <List>
        {rankNeeds(needs).map(need => {
          const count = need.namedBy.length
          const href = billsHref(court, need)
          return (
            <Item key={need.id}>
              <Top>
                <span>{need.name}</span>
                <Count>{t("needs.count", { count, total })}</Count>
              </Top>
              <Bar aria-hidden="true">
                <span style={{ width: `${(100 * count) / total}%` }} />
              </Bar>
              <Under>
                <span>
                  {t("needs.named_by", {
                    places: placesNaming(needs, need).join(", ")
                  })}
                </span>
                {href && (
                  <DottedInternal
                    href={href}
                    aria-label={t("needs.bills_on", { need: need.name })}
                  >
                    {t("needs.bills")}
                  </DottedInternal>
                )}
              </Under>
            </Item>
          )
        })}
      </List>
      {needs.also && <Text>{needs.also}</Text>}
      <Sources>
        <summary>{t("needs.sources")}</summary>
        <p>{needs.method}</p>
        <ul>
          {needs.assessments.map(a => (
            <li key={a.id}>
              {a.place}
              {": "}
              <External href={a.url}>{a.title}</External>({a.by})
            </li>
          ))}
        </ul>
      </Sources>
    </Block>
  )
}
