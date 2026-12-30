import { useTranslation } from "next-i18next"
import { ReactNode, useState } from "react"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { foldMark } from "../issues/foldMark"
import { maple } from "../links"
import { formatDate } from "../wrapped/format"
import type { SessionLaw } from "../wrapped/types"
import type { Chamber, PathStep } from "./lawPath"

/** The bills of a step a reader sees before the rest are folded. */
const SHOWN = 6

const Steps = styled.ol`
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;

  > li {
    position: relative;
    padding: 0 0 1.25rem 1.75rem;
    font-size: 1rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  > li::before {
    content: "";
    position: absolute;
    top: 0.75rem;
    bottom: -0.75rem;
    left: 0.4375rem;
    width: 2px;
    background: var(--maple-surface-border);
  }
  > li:last-child {
    padding-bottom: 0;
  }
  > li:last-child::before {
    display: none;
  }
  > li::after {
    content: "";
    position: absolute;
    top: 0.375rem;
    left: 0;
    width: 1rem;
    height: 1rem;
    background: var(--maple-surface-base);
    border: 3px solid var(--maple-text-muted);
    border-radius: 50%;
  }
  > li[data-chamber="House"]::after {
    border-color: var(--maple-brand-primary);
  }
  > li[data-chamber="Senate"]::after {
    border-color: var(--maple-brand-senate);
  }
  > li[data-chamber="House"][data-vote]::after {
    background: var(--maple-brand-primary);
  }
  > li[data-chamber="Senate"][data-vote]::after {
    background: var(--maple-brand-senate);
  }
  > li[data-kind="law"]::after {
    background: var(--maple-color-green-subtle-text);
    border-color: var(--maple-color-green-subtle-text);
  }
  > li[data-kind="law"] {
    font-weight: 600;
    color: var(--maple-text-strong);
  }

  @media (min-width: 48rem) {
    > li {
      display: grid;
      grid-template-columns: 7rem minmax(0, 1fr);
      column-gap: 1rem;
      align-items: baseline;
    }
  }
`

const When = styled.span`
  display: block;
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--maple-text-muted);
`

/** Whose step it is, in words, so that the mark's colour isn't alone. */
const Whose = styled.span`
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  border: 1px solid currentColor;
  border-radius: var(--maple-radius-pill);
  color: var(--maple-brand-primary);

  &[data-chamber="Senate"] {
    color: var(--maple-brand-senate);
  }
`

const Bills = styled.ul`
  list-style: none;
  margin: 0.25rem 0 0;
  padding: 0;
  font-size: 0.9375rem;

  li {
    padding: 0.125rem 0;
  }
`

const Rest = styled.details`
  font-size: 0.9375rem;

  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.25rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

const Said = styled.span`
  display: block;
  margin-top: 0.125rem;
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--maple-text-muted);
`

const Wording = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  margin-top: 0.5rem;
  font-size: 0.9375rem;
  color: var(--maple-text-body);
  cursor: pointer;

  input {
    width: 1.125rem;
    height: 1.125rem;
    accent-color: var(--maple-brand-primary);
  }
`

const other = (chamber: Chamber): Chamber =>
  chamber === "House" ? "Senate" : "House"

const chamberOf = (id: string): Chamber => (id[0] === "S" ? "Senate" : "House")

/** The chamber a step belongs to, where it is one's. A joint committee's work
 * is neither's. */
function whose(step: PathStep): Chamber | null {
  switch (step.kind) {
    case "passed":
    case "amended":
    case "concurred":
      return step.chamber
    case "text":
    case "substitute":
      return chamberOf(step.bill)
    case "draft": {
      const by = step.by && "committee" in step.by ? step.by.committee : ""
      return /^house /i.test(by)
        ? "House"
        : /^senate /i.test(by)
        ? "Senate"
        : null
    }
    case "agreed":
    case "enacted":
      return step.votes.length === 1 ? step.votes[0].chamber : null
    default:
      return null
  }
}

const VOTED = new Set(["passed", "agreed", "enacted"])

/** The words of a step cut at its bill numbers, each made a link. */
function linked(words: string, court: number, ids: string[]): ReactNode {
  const named = ids.map(id => [formatBillId(id), id] as const)
  const parts = words.split(/([HS]\.\d+)/)
  return parts.map((part, i) => {
    const id = named.find(([name]) => name === part)?.[1]
    return id ? (
      <DottedInternal key={i} href={maple.bill({ court, id })}>
        {part}
      </DottedInternal>
    ) : (
      part
    )
  })
}

function Filed({
  court,
  bills
}: {
  court: number
  bills: { id: string; sponsor: string | null }[]
}) {
  const { t } = useTranslation("laws")
  const row = ({ id, sponsor }: { id: string; sponsor: string | null }) => (
    <li key={id}>
      <DottedInternal href={maple.bill({ court, id })}>
        {formatBillId(id)}
      </DottedInternal>
      {sponsor && `, ${sponsor}`}
    </li>
  )
  const rest = bills.slice(SHOWN)
  return (
    <>
      <Bills>{bills.slice(0, SHOWN).map(row)}</Bills>
      {rest.length > 0 && (
        <Rest>
          <summary>{t("path.more_bills", { count: rest.length })}</summary>
          <Bills>{rest.map(row)}</Bills>
        </Rest>
      )}
    </>
  )
}

/** A step in plain words, and the bills those words name. */
function useWords(law: SessionLaw) {
  const { t } = useTranslation("laws")
  const list = (ids: string[]) =>
    new Intl.ListFormat("en-US").format(ids.map(formatBillId))
  const chamber = (name: Chamber) => t(`chamber.${name}`)
  return (step: PathStep): { words: string; ids: string[] } => {
    const say = (words: string, ...ids: string[]) => ({ words, ids })
    switch (step.kind) {
      case "filed":
        return law.type === "ballot"
          ? say(
              t("step.petition", { bill: list(step.bills.map(b => b.id)) }),
              ...step.bills.map(b => b.id)
            )
          : say(
              step.bills.length === 1 && step.bills[0].sponsor
                ? t("step.filed_by", {
                    bill: formatBillId(step.bills[0].id),
                    sponsor: step.bills[0].sponsor
                  })
                : t("step.filed", {
                    count: step.bills.length,
                    bill: formatBillId(step.bills[0].id)
                  }),
              step.bills[0].id
            )
      case "hearing":
        return say(
          step.committee
            ? t("step.hearing", { committee: step.committee })
            : t("step.hearing_plain")
        )
      case "advanced": {
        // Where several bills are on their way, the step says which.
        const which = law.numbers.length > 1 ? "advanced_bills" : "advanced"
        return say(
          t(`step.${which}${step.committee ? "" : "_plain"}`, {
            committee: step.committee,
            bills: list(step.bills)
          }),
          ...step.bills
        )
      }
      case "draft": {
        const committee =
          step.by && "committee" in step.by ? step.by.committee : ""
        const bill = formatBillId(step.bill)
        return say(
          step.from.length > 2
            ? t("step.draft_many", {
                committee,
                bill,
                count: step.from.length
              })
            : step.from.length > 0
            ? t("step.draft", { committee, bill, from: list(step.from) })
            : t("step.draft_own", { committee, bill }),
          step.bill,
          ...step.from
        )
      }
      case "text": {
        const by = step.by
        const key = !by
          ? "text_plain"
          : "committee" in by
          ? "text"
          : "text_member"
        return say(
          t(`step.${key}`, {
            ...by,
            bill: formatBillId(step.bill),
            replaces: list(step.replaces)
          }),
          step.bill,
          ...step.replaces
        )
      }
      case "substitute":
        return say(
          t("step.substitute", {
            chamber: chamber(chamberOf(step.bill)),
            bill: formatBillId(step.bill),
            from: list(step.from)
          }),
          step.bill,
          ...step.from
        )
      case "split":
        return say(
          t("step.split", {
            from: list(step.from),
            bill: formatBillId(step.bill)
          }),
          step.bill,
          ...step.from
        )
      case "conference":
        return say(
          t("step.conference", { bill: formatBillId(step.bill) }),
          step.bill
        )
      case "passed": {
        // A chamber that prints its changes to the other's bill under a
        // number of its own has passed its own version of it.
        const own = step.as !== null && step.as[0] !== step.bill[0]
        const key = `passed${step.as === null ? "" : own ? "_own" : "_as"}${
          step.tally ? "_tally" : ""
        }`
        return say(
          t(`step.${key}`, {
            chamber: chamber(step.chamber),
            as: step.as && formatBillId(step.as),
            ...step.tally
          }),
          ...(step.as ? [step.as] : [])
        )
      }
      case "amended":
        return say(
          t("step.amended", {
            chamber: chamber(step.chamber),
            bill: formatBillId(step.bill)
          }),
          step.bill
        )
      case "concurred":
        return say(
          t(step.further ? "step.concurred_further" : "step.concurred", {
            chamber: chamber(step.chamber),
            other: chamber(other(step.chamber))
          })
        )
      case "agreed":
      case "enacted": {
        const tallies = step.votes.flatMap(({ chamber: by, tally }) =>
          tally ? t("step.vote", { chamber: chamber(by), ...tally }) : []
        )
        const words = t(`step.${step.kind}`, {
          chambers:
            step.votes.length > 1
              ? t("chamber.both")
              : chamber(step.votes[0].chamber)
        })
        return say(
          tallies.length > 0 ? `${words} ${tallies.join(", ")}.` : words
        )
      }
      case "law":
        return say(
          t(law.type === "ballot" ? "step.law_voters" : "step.law", {
            chapter: law.chapter,
            year: law.year
          })
        )
      default:
        return say(t(`step.${step.kind}`))
    }
  }
}

/** The steps to a law, one under another, each in plain words with its bills
 * linked, and in the Legislature's words for a reader who asks. */
export function LawPath({
  court,
  law,
  path
}: {
  court: number
  law: SessionLaw
  path: PathStep[]
}) {
  const { t } = useTranslation("laws")
  const [worded, setWorded] = useState(false)
  const wordsOf = useWords(law)
  return (
    <>
      <Wording>
        <input
          type="checkbox"
          checked={worded}
          onChange={e => setWorded(e.target.checked)}
        />
        {t("path.wording")}
      </Wording>
      <Steps>
        {path.map((step, i) => {
          const { words, ids } = wordsOf(step)
          const chamber = whose(step)
          return (
            <li
              key={i}
              data-kind={step.kind}
              data-chamber={chamber ?? undefined}
              data-vote={VOTED.has(step.kind) || undefined}
            >
              <When>
                {step.date ? formatDate(step.date) : t("step.undated")}
              </When>
              <div>
                {linked(words, court, ids)}
                {chamber && (
                  <Whose data-chamber={chamber}>
                    {t(`chamber.${chamber}`)}
                  </Whose>
                )}
                {step.kind === "filed" &&
                  law.type !== "ballot" &&
                  step.bills.length > 1 && (
                    <Filed court={court} bills={step.bills} />
                  )}
                {worded &&
                  [...new Set(step.said.map(s => `${s.bill}|${s.action}`))].map(
                    line => {
                      const [bill, action] = line.split(/\|(.*)/s)
                      return (
                        <Said key={line}>
                          {formatBillId(bill)}: “{action}”
                        </Said>
                      )
                    }
                  )}
              </div>
            </li>
          )
        })}
      </Steps>
    </>
  )
}
