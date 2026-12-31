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
import { maple } from "../links"
import { fateOf } from "./fates"
import { shortTitle } from "./shortTitle"
import { Line, Section, SectionTitle } from "./IssueDetails"
import {
  BOND_SECTIONS,
  MANY_LAWS,
  MoneyBill,
  MoneyGroup,
  MoneyPageProps,
  OMNIBUS
} from "./loadMoneyBills"
import { sessionOver, sessionYears } from "./session"
import { Trail } from "./Trail"

const Group = styled.details`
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
    flex: 1 1 16rem;
    color: var(--maple-text-strong);
  }
  > summary span {
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
`

const Bills = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;

  li {
    position: relative;
    padding: 0.5rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
  }
  /* The whole row opens the bill, so there is a target of a size to tap. */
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

function Row({
  bill,
  court,
  named
}: {
  bill: MoneyBill
  court: number
  /** Whether the row is named by the bill's title, not its number alone. */
  named?: boolean
}) {
  const { t, i18n } = useTranslation("issues")
  const number = formatBillId(bill.id)
  return (
    <li>
      <DottedInternal href={maple.bill({ court, id: bill.id })}>
        {named && bill.title ? shortTitle(bill.title) : number}
      </DottedInternal>
      <span>
        {[
          named && bill.title ? number : null,
          fateOf(t, i18n.language, bill.fate, sessionOver(court)),
          bill.tookIn ? t("money.took_in", { count: bill.tookIn }) : null,
          bill.manySubjects ? t("money.many_subjects") : null
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </li>
  )
}

function Groups({ groups, court }: { groups: MoneyGroup[]; court: number }) {
  const { t } = useTranslation("issues")
  return (
    <>
      {groups.map(group => (
        <Group key={group.title} open={groups.length === 1}>
          <summary>
            <strong>{group.title}</strong>
            <span>{t("money.numbers", { count: group.bills.length })}</span>
          </summary>
          <Bills>
            {group.bills.map(bill => (
              <Row key={bill.id} bill={bill} court={court} />
            ))}
          </Bills>
        </Group>
      ))}
    </>
  )
}

/**
 * The bills the issues don't hold well (loadMoneyBills.ts): appropriations
 * bills and bond bills, each title with its bill numbers, the other bills
 * that took in many bills heard at hearings, and those found by reading. Each
 * rule is said on the page, with what it misses.
 */
export function MoneyBills({
  court,
  appropriations,
  bonds,
  omnibus,
  read
}: MoneyPageProps) {
  const { t } = useTranslation("issues")
  return (
    <PageColumn>
      <Trail court={court} topic={null} />
      <Card as="header">
        <Eyebrow>
          {t("money.eyebrow", { session: sessionYears(court) })}
        </Eyebrow>
        <Title>{t("money.title")}</Title>
        <Line>{t("money.lead")}</Line>
      </Card>
      <Section aria-labelledby="appropriations-title">
        <SectionTitle id="appropriations-title">
          {t("money.appropriations.title")}
        </SectionTitle>
        <Line>{t("money.appropriations.rule")}</Line>
        {appropriations.length > 0 ? (
          <Groups groups={appropriations} court={court} />
        ) : (
          <Line>{t("money.none")}</Line>
        )}
      </Section>
      <Section aria-labelledby="bonds-title">
        <SectionTitle id="bonds-title">{t("money.bonds.title")}</SectionTitle>
        <Line>{t("money.bonds.rule")}</Line>
        <Line>
          {t("money.bonds.rule_text", {
            sections: BOND_SECTIONS,
            laws: MANY_LAWS
          })}
        </Line>
        {bonds.length > 0 ? (
          <Groups groups={bonds} court={court} />
        ) : (
          <Line>{t("money.none")}</Line>
        )}
      </Section>
      <Section aria-labelledby="omnibus-title">
        <SectionTitle id="omnibus-title">
          {t("money.omnibus.title")}
        </SectionTitle>
        <Line>{t("money.omnibus.rule", { count: OMNIBUS })}</Line>
        {omnibus.length > 0 ? (
          <Bills>
            {omnibus.map(bill => (
              <Row key={bill.id} bill={bill} court={court} named />
            ))}
          </Bills>
        ) : (
          <Line>{t("money.none")}</Line>
        )}
      </Section>
      {read.length > 0 && (
        <Section aria-labelledby="read-title">
          <SectionTitle id="read-title">{t("money.read.title")}</SectionTitle>
          <Line>{t("money.read.rule")}</Line>
          <Groups groups={read} court={court} />
        </Section>
      )}
    </PageColumn>
  )
}
