import { TFunction, useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import type {
  BiggerMatch,
  InFinal
} from "../../functions/src/shared/biggerBills"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import type {
  BiggerBillNow,
  BiggerList,
  InBigger,
  ListedMatch
} from "./biggerMatches"
import { About, Line, Section, SectionTitle } from "./IssueDetails"
import { Part } from "./HearingThreads"
import { Method, Why } from "./parts"
import { shortTitle } from "./shortTitle"

/** That nobody has checked something, or that somebody has. */
export const CheckTag = styled.span`
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  margin: 0.125rem 0;
  border: 1px dashed var(--maple-text-muted);
  border-radius: var(--maple-radius-pill);

  &[data-confirmed="true"] {
    border-style: solid;
  }
`

export function Checked({ confirmed }: { confirmed: boolean }) {
  const { t } = useTranslation("issues")
  return (
    <CheckTag data-confirmed={confirmed}>
      {t(confirmed ? "bigger.confirmed" : "bigger.possible")}
    </CheckTag>
  )
}

/** Texts beside each other where there is room, and one over the other on a
 * phone. */
export const Columns = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 0.75rem 1.25rem;
  margin-top: 0.75rem;

  > div {
    min-width: 0;
    padding: 0.75rem 0.875rem;
    background: var(--maple-surface-muted);
    border-radius: var(--maple-radius-md);
  }
  h3,
  h4 {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 700;
    line-height: 1.4;
    color: var(--maple-text-strong);
  }
  p {
    margin: 0.25rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.55;
    color: var(--maple-text-body);
    overflow-wrap: anywhere;
  }
`

const Places = styled.ul`
  list-style: none;
  margin: 0.25rem 0 0;
  padding: 0;

  > li {
    padding: 0.5rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  blockquote {
    margin: 0 0 0.5rem;
    padding-left: 0.75rem;
    border-left: 3px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }
`

/** Links in a row, each of a size to tap. */
export const Links = styled.p`
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.25rem;
  margin: 0.5rem 0 0;
  font-size: 0.9375rem;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
`

/** "40R:9" as its chapter and section. */
const lawWords = (t: TFunction, law: string) => {
  const [chapter, section] = law.split(":")
  return t("bigger.law", { chapter, section })
}

/** How a bigger bill ended, in sentences, and what that means for what the
 * page shows of it: one proposal, or everything on an issue. */
export function endingWords(
  t: TFunction,
  { final, ending }: Pick<BiggerBillNow, "final" | "ending">,
  of: "proposal" | "page",
  result?: InFinal["result"] | null
): string {
  const say = (key: string, more?: Record<string, string>) =>
    t(`bigger.${of === "page" ? "end_page" : "end"}.${key}`, more)
  if (!ending) return say("unread")
  const outcome = result ? [t(`bigger.result.${result}`)] : []
  switch (ending.how) {
    case "died":
      return say("died")
    case "undecided":
      return final
        ? [say("agreed", { bill: formatBillId(final) }), ...outcome].join(" ")
        : say("undecided")
    default: {
      const { how, act } = ending
      return [
        act ? say(how, { act }) : say(`${how}_plain`),
        ...(final ? outcome : [say("not_compared")]),
        ...(how === "inPart" ? [say("veto")] : [])
      ].join(" ")
    }
  }
}

/** The bigger bill's own texts, and its conference committee's page. */
export function BillLinks({
  bill,
  children
}: {
  bill: BiggerBillNow
  children?: React.ReactNode
}) {
  const { t } = useTranslation("issues")
  const { court, versions, final, conference } = bill
  return (
    <Links>
      {children}
      {versions.map(({ branch, bill: id }) => (
        <DottedInternal key={id} href={maple.bill({ court, id })}>
          {t("bigger.read_version", {
            branch: t(`bigger.chamber.${branch}`),
            bill: formatBillId(id)
          })}
        </DottedInternal>
      ))}
      {final && (
        <DottedInternal href={maple.bill({ court, id: final })}>
          {t("bigger.read_final", { bill: formatBillId(final) })}
        </DottedInternal>
      )}
      {conference && (
        <DottedInternal href={maple.conference(conference)}>
          {t("bigger.conference")}
        </DottedInternal>
      )}
    </Links>
  )
}

export const pageTitle = (
  t: TFunction,
  { name, ending }: Pick<BiggerBillNow, "name" | "ending">,
  issue: string,
  /** Whether everything it does about the issue is listed. */
  whole: boolean,
  namespace = ""
) => {
  const how = !whole
    ? "part"
    : !ending || ending.how === "undecided"
    ? "undecided"
    : ending.how === "died"
    ? "died"
    : "law"
  return t(`${namespace}bigger.page.title_${how}`, {
    name,
    issue: inSentence(t(`${namespace}catalog.issues.${issue}`))
  })
}

/** An issue's name inside a sentence: "public health", "technology, AI and
 * privacy". */
export const inSentence = (name: string) =>
  name.replace(/\b[A-Z](?=[a-z])/g, letter => letter.toLowerCase())

/** What a match's proposal would do as one of its bills, by that bill's
 * number. Where another carries the proposal now, it says so, and how that
 * one's terms differ. */
export function AsBill({
  match: { summarizes, asBill, now },
  carrier = now?.bill,
  as: Heading = "h3"
}: {
  match: Pick<BiggerMatch, "summarizes" | "asBill" | "now">
  /** The bill that carries the proposal now; for a page that has not read
   * its record, the one that did when the summary was written. */
  carrier?: string
  as?: "h3" | "h4"
}) {
  const { t } = useTranslation("issues")
  return (
    <div>
      <Heading>
        {t("bigger.as_bill", { bill: formatBillId(summarizes) })}
      </Heading>
      <p>{asBill}</p>
      {carrier && carrier !== summarizes && (
        <p>
          <strong>
            {t("bigger.carried", { bill: formatBillId(carrier) })}
          </strong>{" "}
          {now?.bill === carrier
            ? now.differs
            : t("bigger.carried_unread", { bill: formatBillId(summarizes) })}
        </p>
      )}
    </div>
  )
}

/**
 * "Also in a bigger bill", on a proposal's page: which sections of each
 * version are like it, what it would do as a bill beside what they would, the
 * words they share, and how the bigger bill ended. It says of itself that it
 * is no part of the official record.
 */
export function InBiggerBill({
  found: { bill, match, href, whole },
  issueId,
  carrier,
  id = "bigger"
}: {
  found: InBigger
  issueId: string
  /** The bill that carries the proposal now. */
  carrier: string
  /** What the page's menu calls it; a second one on a page has its own. */
  id?: string
}) {
  const { t } = useTranslation("issues")
  const { name, court, versions } = bill
  const shares = match.places.some(place => place.kind === "shares")
  const added = match.places.every(place => place.added)
  const bills = [...new Set([...match.places.map(p => p.bill), carrier])]
  return (
    <Section id={id} aria-labelledby={`${id}-title`}>
      <SectionTitle id={`${id}-title`}>{t("bigger.title")}</SectionTitle>
      <Checked confirmed={match.confirmed} />
      <Line>
        {t(shares ? "bigger.lead_shares" : "bigger.lead_similar", { name })}{" "}
        {endingWords(t, bill, "proposal", match.result)}
      </Line>
      <Columns>
        <AsBill match={match} carrier={carrier} />
        {versions.map(({ branch }) => (
          <div key={branch}>
            <h3>{t(`bigger.in_${branch.toLowerCase()}`)}</h3>
            <p>
              {match.inBigger[branch] ??
                t(`bigger.no_match_${branch.toLowerCase()}`)}
            </p>
          </div>
        ))}
        {match.inBigger.final && (
          <div>
            <h3>{t("bigger.in_final")}</h3>
            <p>{match.inBigger.final}</p>
          </div>
        )}
      </Columns>
      <Line>{t("bigger.ai")}</Line>
      <Part as="h3">{t("bigger.places")}</Part>
      <Places>
        {match.places.map(place => {
          const { branch } = versions.find(v => v.bill === place.version)!
          return (
            <li key={`${place.version}-${place.bigSection}`}>
              {t(`bigger.place.${place.kind}${place.section ? "" : "_whole"}`, {
                branch: t(`bigger.chamber.${branch}`),
                big: place.bigSection,
                section: place.section,
                bill: formatBillId(place.bill)
              })}{" "}
              {place.law && lawWords(t, place.law)} {place.note}{" "}
              {place.final &&
                t(`bigger.final.${place.final.result}`, {
                  section: place.final.section
                })}
              <Why>
                <summary>{t("bigger.passage")}</summary>
                <blockquote>“{place.passage}”</blockquote>
              </Why>
            </li>
          )
        })}
      </Places>
      <BillLinks bill={bill}>
        {bills.map(id => (
          <DottedInternal key={id} href={maple.bill({ court, id })}>
            {t("bigger.read_bill", { bill: formatBillId(id) })}
          </DottedInternal>
        ))}
      </BillLinks>
      {href && (
        <Links as="p">
          <DottedInternal href={href}>
            {pageTitle(t, bill, issueId, whole)}
          </DottedInternal>
        </Links>
      )}
      <Method>{t(added ? "bigger.apart_added" : "bigger.apart")}</Method>
    </Section>
  )
}

const Rows = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;

  > li {
    position: relative;
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.45;
  }
  /* The whole row opens the proposal. */
  > li > a::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  span {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
`

const Show = styled.button`
  min-height: 2.75rem;
  padding: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--maple-brand-primary);
  background: none;
  border: 0;
`

const sectionsIn = (t: TFunction, { kind, sections }: ListedMatch) =>
  t(`bigger.list.${kind}`, {
    sections: sections
      .map(({ branch, sections }) =>
        t("bigger.list.sections", {
          count: sections.length,
          branch: t(`bigger.chamber.${branch}`),
          list: sections.join(", ")
        })
      )
      .join(", ")
  })

/** Proposals by name, each with its sections in a bigger bill. */
export function MatchRows({
  matches,
  label
}: {
  matches: ListedMatch[]
  label?: string
}) {
  const { t } = useTranslation("issues")
  return (
    <Rows aria-label={label}>
      {matches.map(match => (
        <li key={match.number}>
          <DottedInternal href={match.href}>
            {shortTitle(match.title)}
          </DottedInternal>
          <span>
            {[
              match.numbers.map(formatBillId).join(", "),
              sectionsIn(t, match),
              match.result && t(`bigger.result_short.${match.result}`)
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </li>
      ))}
    </Rows>
  )
}

/** How many of a list show before a reader asks for the rest. */
const FIRST = 4

/** The proposals of an issue, or of a part of one, that are in a bigger bill:
 * a few, then the rest when asked for. */
export function InBiggerBills({
  court,
  issueKey,
  lists
}: {
  court: number
  issueKey: string
  lists: BiggerList[] | undefined
}) {
  const { t } = useTranslation("issues")
  const [open, setOpen] = useState<Record<string, boolean>>({})
  if (!lists?.length) return null
  return (
    <Section id="bigger" aria-labelledby="bigger-title">
      <SectionTitle id="bigger-title">{t("bigger.list.title")}</SectionTitle>
      {lists.map(({ key, name, ending, href, whole, matches }) => {
        const count = matches.length
        const confirmed = matches.every(match => match.confirmed)
        return (
          <div key={key}>
            <Line>
              {t(confirmed ? "bigger.list.lead" : "bigger.list.lead_possible", {
                count,
                name
              })}
            </Line>
            <MatchRows
              matches={open[key] ? matches : matches.slice(0, FIRST)}
              label={name}
            />
            {count > FIRST && !open[key] && (
              <Show
                type="button"
                onClick={() => setOpen({ ...open, [key]: true })}
              >
                {t("bigger.list.all", { count })}
              </Show>
            )}
            {href && (
              <Links as="p">
                <DottedInternal href={href}>
                  {pageTitle(t, { name, ending }, issueKey, whole)}
                </DottedInternal>
              </Links>
            )}
          </div>
        )
      })}
    </Section>
  )
}
