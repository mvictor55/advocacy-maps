import { useTranslation } from "next-i18next"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { Filed } from "./HearingThreads"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { ListedInside, ListedOmnibus } from "./omnibus"

/** On a sub-issue's page, the proposals associated with it that have no bill of
 * their own: each is inside an omnibus proposal. */
export function InsideList({ listed }: { listed: ListedInside[] }) {
  const { t } = useTranslation("issues")
  if (listed.length === 0) return null
  return (
    <Section aria-labelledby="inside-title" className="mt-4 mb-0">
      <SectionTitle id="inside-title">{t("inside.list.title")}</SectionTitle>
      <Line>{t("inside.list.lead", { count: listed.length })}</Line>
      <Filed>
        {listed.map(({ name, href, carrier, versions }) => (
          <li key={href} className="mt-2">
            <DottedInternal href={href}>{name}</DottedInternal>
            <br />
            {t("inside.list.in", {
              name: carrier.name,
              bills: versions.map(({ bill }) => formatBillId(bill)).join(", ")
            })}
          </li>
        ))}
      </Filed>
      <Line>{t("inside.who_listed")}</Line>
    </Section>
  )
}

/** On an issue's page, the omnibus proposals MAPLE has read for it. */
export function OmnibusList({ listed }: { listed: ListedOmnibus[] }) {
  const { t } = useTranslation("issues")
  if (listed.length === 0) return null
  return (
    <Section aria-labelledby="omnibus-title" className="mt-4">
      <SectionTitle id="omnibus-title">
        {t("omnibus.list.title", { count: listed.length })}
      </SectionTitle>
      {listed.map(({ title, href, count }) => (
        <Line key={href}>
          <DottedInternal href={href}>{title}</DottedInternal>
          {`: ${t("omnibus.list.count", { count })}`}
        </Line>
      ))}
    </Section>
  )
}
