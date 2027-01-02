import { DateTime } from "luxon"
import type { TFunction } from "next-i18next"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  Happened,
  isWhole,
  Share
} from "../../functions/src/shared/omnibus/happened"
import { CameFrom } from "../amendments/CameFrom"
import { FEEDBACK_URL } from "../common"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { External } from "../links"
import { compareHref } from "./address"
import { formatDate } from "./IssueDetails"
import type { InCarrier } from "./omnibus"

/** Made to stand out: for a proposal that became law in a budget, its own
 * bills' status says only that they went no further. */
const Box = styled.div`
  margin: 1rem 0 0;
  padding: 0.875rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  border: 1px solid var(--maple-surface-border);
  border-left: 4px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-sm);

  &[data-law="true"] {
    border-left-color: var(--maple-brand-primary);
  }
  h2 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.4;
    color: var(--maple-text-strong);
  }
  p,
  ul {
    margin: 0.375rem 0 0;
  }
  ul {
    list-style: none;
    padding: 0;
  }
  small {
    display: block;
    margin-top: 0.625rem;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
`

const capital = (words: string) => words[0].toUpperCase() + words.slice(1)

/** The ends of a carrier that settle what its final text has. */
const SETTLED: readonly Happened["how"][] = ["law", "inPart", "agreed"]

/** What happened to a proposal in a bill that carries it, in a line, and what a
 * reader has to know beside it. */
export function happenedWords(
  t: TFunction,
  language: string,
  { carrier, happened }: Pick<InCarrier, "carrier" | "happened">
): { title: string; more: string[] } {
  const { how, share, shares, date, act } = happened
  const day = (of: string | null) =>
    of && formatDate(DateTime.fromISO(of), language, DateTime.DATE_MED)
  const text = carrier.now.texts.find(({ bill }) => bill === share.version)
  const words = {
    name: carrier.name,
    Name: capital(carrier.name),
    bill: formatBillId(share.version),
    final: carrier.final && formatBillId(carrier.final),
    chamber: text?.branch && t(`carried.chamber.${text.branch}`),
    found: share.found,
    of: share.of,
    act,
    date: day(date)
  }
  const part = isWhole(share) ? "" : "_part"
  const say = (key: string, more = {}) =>
    t(`carried.${key}`, { ...words, ...more })
  const title =
    how === "leftOut" || how === "unread"
      ? say(`title.${how}`)
      : how === "law" && !part && !date
      ? say("title.law_undated")
      : say(`title.${how}${part}`)
  const more: string[] = []
  if (how === "law")
    more.push(
      part
        ? say(date ? "more.law_part" : "more.law_part_undated")
        : act
        ? say("more.act")
        : ""
    )
  if (how === "inPart") more.push(say("more.inPart"))
  if (how === "agreed") more.push(say("more.agreed"))
  if (how === "unread") more.push(say("more.unread"))
  if (how === "leftOut") {
    more.push(say("more.leftOut"))
    if (date) more.push(say("more.leftOut_law"))
  }
  if (how === "died") more.push(say("more.died"))
  if (how === "passedHouse" || how === "passedSenate") {
    // A chamber whose version is there and has none of it is said to.
    const other = carrier.versions.find(
      ({ bill }) => !shares.some(({ version }) => version === bill)
    )
    if (other)
      more.push(
        say(share.bill === null ? "more.not_in_read" : "more.not_in", {
          bill: formatBillId(other.bill),
          chamber: t(`carried.chamber.${other.branch}`)
        })
      )
  }
  const since = day(carrier.now.conference)
  if (
    since &&
    ["passedBoth", "passedHouse", "passedSenate", "posted"].includes(how)
  )
    more.push(say("more.conference", { date: since }))
  return { title, more: more.filter(Boolean) }
}

/** How much of the proposal one of the carrier's texts has, and which amendment
 * added it there. */
function Amount({
  court,
  share,
  carrier,
  origins,
  from
}: {
  court: number
  share: Share
  carrier: InCarrier["carrier"]
  origins: InCarrier["origins"]
  /** The bill the page is by, which the comparison's address names. */
  from: string
}) {
  const { t } = useTranslation("issues")
  const branch = carrier.versions.find(
    ({ bill }) => bill === share.version
  )?.branch
  const origin = origins[share.version]
  const came = branch && origin && (
    <CameFrom
      court={court}
      bill={share.version}
      branch={branch}
      origins={origin}
    />
  )
  if (share.bill === null)
    return came ? (
      <li>
        {t("carried.in_version", {
          version: formatBillId(share.version),
          chamber: t(`carried.chamber.${branch}`)
        })}{" "}
        {came}
      </li>
    ) : null
  const words = {
    bill: formatBillId(share.bill),
    version: formatBillId(share.version),
    chamber: branch && t(`carried.chamber.${branch}`),
    found: share.found,
    count: share.of
  }
  return (
    <li>
      {t(branch ? "carried.in_version" : "carried.in_final", words)}{" "}
      {t(isWhole(share) ? "carried.whole" : "carried.part", words)}{" "}
      <DottedInternal
        href={compareHref(court, from, share.bill, share.version)}
      >
        {t("carried.compare")}
      </DottedInternal>
      {came}
    </li>
  )
}

/**
 * At the top of a proposal's page, what happened to it in each bill that
 * carries it beside others (functions/src/shared/omnibus/happened.ts). It is
 * MAPLE's finding and not the record's, and says so; where each of the
 * proposal's own bills stands is under it, unchanged.
 */
export function WhatHappened({
  court,
  id,
  found
}: {
  court: number
  /** The bill the proposal's address names. */
  id: string
  found: InCarrier[]
}) {
  const { t, i18n } = useTranslation("issues")
  return (
    <>
      {found.map(({ carrier, happened, checked, origins }) => {
        const { title, more } = happenedWords(t, i18n.language, {
          carrier,
          happened
        })
        const { how, share, shares } = happened
        const listed = SETTLED.includes(how) ? [share] : shares
        const counted = listed.filter(({ bill }) => bill !== null)
        const traced = listed.some(({ version }) => origins[version])
        const isLaw = how === "law" || how === "inPart"
        return (
          <Box key={carrier.key} data-law={isLaw}>
            <h2>{title}</h2>
            {more.length > 0 && <p>{more.join(" ")}</p>}
            {(counted.length > 0 || traced) && (
              <ul>
                {listed.map(share => (
                  <Amount
                    key={share.version}
                    court={court}
                    share={share}
                    carrier={carrier}
                    origins={origins}
                    from={id}
                  />
                ))}
              </ul>
            )}
            <p>
              <DottedInternal href={carrier.href}>
                {t("carried.see", { name: carrier.name })}
              </DottedInternal>
            </p>
            <small>
              {t(
                counted.length === 0
                  ? "carried.read_by_ai"
                  : checked
                  ? "carried.checked"
                  : counted.some(({ byAi }) => byAi)
                  ? "carried.unchecked_ai"
                  : "carried.unchecked",
                { name: carrier.name }
              )}{" "}
              {traced && `${t("came.who")} `}
              <External href={FEEDBACK_URL}>{t("carried.report")}</External>
            </small>
          </Box>
        )
      })}
    </>
  )
}
