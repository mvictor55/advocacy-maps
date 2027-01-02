import { DateTime } from "luxon"
import type { TFunction } from "next-i18next"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { CameFrom } from "../amendments/CameFrom"
import { SITE_PICTURE, FEEDBACK_URL } from "../common"
import {
  Card,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { formatBillId } from "../formatting"
import { issueOf } from "../getStarted/issues"
import { External, maple } from "../links"
import type { HeadMeta } from "../PageHead"
import {
  ConferenceCallout,
  formatDate,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import type {
  BillLink,
  CarrierView,
  OmnibusPageProps,
  OmnibusRow
} from "./omnibus"
import { Method } from "./parts"
import { sessionYears } from "./session"
import { shortTitle } from "./shortTitle"
import { Trail } from "./Trail"

const WIDE = "(min-width: 62rem)"

/** A row for each proposal. On a phone each is a block, with the name of a
 * column over what it says. */
const Rows = styled.ul<{ $columns: number }>`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  > li {
    display: grid;
    gap: 0.5rem 1.25rem;
    padding: 0.875rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.4;
  }
  b {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
  small {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }

  @media ${WIDE} {
    > li {
      grid-template-columns: 1.5fr 1.5fr repeat(${p => p.$columns}, 1fr);
    }
  }
`

/** Bills by number, each a link to its own proposal's page. */
export function BillLinks({ bills }: { bills: BillLink[] }) {
  return (
    <>
      {bills.map(({ bill, title, href }, i) => (
        <span key={bill}>
          {i > 0 && ", "}
          <DottedInternal
            href={href}
            title={title ? shortTitle(title) : undefined}
          >
            {formatBillId(bill)}
          </DottedInternal>
        </span>
      ))}
    </>
  )
}

/** Whether a proposal was introduced before, by the texts MAPLE compared. */
export function Before({
  own,
  before,
  governor
}: Pick<OmnibusRow, "own" | "before" | "governor">) {
  const { t } = useTranslation("issues")
  return (
    <>
      {own.length > 0 && (
        <div>
          {t("omnibus.before.own", { count: own.length })}{" "}
          <BillLinks bills={own} />
        </div>
      )}
      {before.length > 0 && (
        <div>
          {t("omnibus.before.with_others")} <BillLinks bills={before} />
        </div>
      )}
      {own.length + before.length === 0 && (
        <div>
          {governor
            ? t("omnibus.before.governor", { bill: formatBillId(governor) })
            : t("omnibus.before.none")}
        </div>
      )}
    </>
  )
}

function Has({ text }: { text: OmnibusRow["texts"][string] }) {
  const { t } = useTranslation("issues")
  if (!text) return <>{t("omnibus.not_in")}</>
  const { sections, found, of } = text
  const numbers = Array.from(new Set(sections.map(s => s.split(":")[0])))
  return (
    <>
      {found !== undefined && of !== undefined
        ? found === of
          ? t("omnibus.whole", { count: of })
          : t("omnibus.part", { found, count: of })
        : t("omnibus.in")}
      {(numbers.length <= 6 || found === undefined) && (
        <small>
          {t(
            numbers.length <= 6 ? "omnibus.sections" : "omnibus.many_sections",
            { count: numbers.length, list: numbers.join(", ") }
          )}
        </small>
      )}
    </>
  )
}

/** Where the whole bill stands, in a sentence. */
function Stands({ carrier }: { carrier: CarrierView }) {
  const { t, i18n } = useTranslation("issues")
  const { ending, conference } = carrier.now
  const day = (date: string | null) =>
    date && formatDate(DateTime.fromISO(date), i18n.language, DateTime.DATE_MED)
  return (
    <Line>
      {ending.how === "law" || ending.how === "inPart"
        ? t(`omnibus.stands.${ending.how}${ending.date ? "" : "_undated"}`, {
            date: day(ending.date),
            act: ending.act,
            bill: formatBillId(ending.bill)
          })
        : ending.how === "died"
        ? t("omnibus.stands.died")
        : conference
        ? t("omnibus.stands.conference", { date: day(conference) })
        : t("omnibus.stands.undecided")}
    </Line>
  )
}

/** The page of an omnibus proposal: the proposals in it, whether each was
 * introduced before, and which version has it. */
export function OmnibusPage({
  carrier,
  readFor,
  rows,
  checked,
  byAi
}: OmnibusPageProps) {
  const { t, i18n } = useTranslation("issues")
  const { court, title, versions, final, now } = carrier
  const columns = [
    ...versions,
    ...(final ? [{ bill: final, branch: null }] : [])
  ].map(({ bill, branch }) => ({
    bill,
    branch,
    name: branch
      ? t(`omnibus.version.${branch}`, { bill: formatBillId(bill) })
      : t("omnibus.version.final", { bill: formatBillId(bill) })
  }))
  const issue = readFor && t(`catalog.issues.${readFor}`)
  return (
    <PageColumn>
      <Trail
        court={court}
        topic={readFor && issueOf(readFor).topic}
        issue={readFor && issue ? { id: readFor, name: issue } : undefined}
      />
      <Card as="header">
        <Eyebrow>
          {t("omnibus.eyebrow", { session: sessionYears(court) })}
        </Eyebrow>
        <Title>{title}</Title>
        <Line>{t("omnibus.what")}</Line>
        <Stands carrier={carrier} />
        <Line>
          {columns.map(({ bill, name }, i) => {
            const passed = now.texts.find(text => text.bill === bill)?.passed
            return (
              <span key={bill}>
                {i > 0 && " · "}
                <DottedInternal href={maple.bill({ court, id: bill })}>
                  {name}
                </DottedInternal>
                {passed &&
                  `, ${t("omnibus.passed", {
                    date: formatDate(
                      DateTime.fromISO(passed),
                      i18n.language,
                      DateTime.DATE_MED
                    )
                  })}`}
              </span>
            )
          })}
        </Line>
      </Card>
      {carrier.conference && (
        <ConferenceCallout
          conference={carrier.conference}
          of="thread"
          done={now.ending.how !== "undecided"}
        />
      )}
      <Section aria-labelledby="inside-title" className="mt-4">
        <SectionTitle id="inside-title">
          {issue
            ? t("omnibus.count_on", { issue, count: rows.length })
            : t("omnibus.count", { count: rows.length })}
        </SectionTitle>
        <Line>{t(readFor ? "omnibus.only" : "omnibus.found_only")}</Line>
        <Rows $columns={columns.length}>
          {rows.map(row => (
            <li key={row.key}>
              <div>
                <h3>
                  <DottedInternal href={row.href}>
                    {readFor ? row.name : shortTitle(row.name)}
                  </DottedInternal>
                </h3>
              </div>
              <div>
                <b>{t("omnibus.column.before")}</b>
                <Before
                  own={row.own}
                  before={row.before}
                  governor={row.governor}
                />
              </div>
              {columns.map(({ bill, name, branch }) => (
                <div key={bill}>
                  <b>{name}</b>
                  <Has text={row.texts[bill]} />
                  {branch && row.origins[bill] && (
                    <CameFrom
                      court={court}
                      bill={bill}
                      branch={branch}
                      origins={row.origins[bill]}
                    />
                  )}
                </div>
              ))}
            </li>
          ))}
        </Rows>
        <Line>
          {t(
            checked
              ? "carried.checked"
              : readFor
              ? "omnibus.who_read"
              : byAi
              ? "carried.unchecked_ai"
              : "carried.unchecked"
          )}{" "}
          {rows.some(({ origins }) => Object.keys(origins).length > 0) &&
            `${t("came.who")} `}
          <External href={FEEDBACK_URL}>{t("carried.report")}</External>
        </Line>
        <Method>{t("omnibus.method")}</Method>
      </Section>
    </PageColumn>
  )
}

export const omnibusHead = (
  { carrier, rows }: OmnibusPageProps,
  t: TFunction
): HeadMeta => ({
  title: carrier.title,
  description: t("issues:omnibus.description", {
    name: carrier.title,
    count: rows.length
  }),
  image: SITE_PICTURE
})
