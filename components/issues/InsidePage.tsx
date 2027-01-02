import { DateTime } from "luxon"
import type { TFunction } from "next-i18next"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { SITE_PICTURE } from "../common"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { formatBillId } from "../formatting"
import { issueOf } from "../getStarted/issues"
import { maple } from "../links"
import type { HeadMeta } from "../PageHead"
import { BillTable, Source } from "./Differences"
import { FollowThread } from "./FollowThread"
import { Beside } from "./HearingMenu"
import { Primary, Testify, testifyHref, Top } from "./HearingThreads"
import {
  ConferenceCallout,
  formatDate,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import { Laws } from "./Laws"
import { NeighborSections } from "./NeighborSections"
import type { InsidePageProps, InsideTextView } from "./omnibus"
import { BillLinks } from "./OmnibusPage"
import { SectionMenu } from "./parts"
import { sessionOver, sessionYears } from "./session"
import { Trail } from "./Trail"
import { usePartName } from "./usePartName"
import { useLanding } from "./useLanding"
import { WhatHappened } from "./WhatHappened"

const Lead = styled.p`
  max-width: 44rem;
  margin: 0.5rem 0 0;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--maple-text-strong);
`

const Small = styled.p`
  max-width: 44rem;
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

const Bills = styled.ul`
  max-width: 44rem;
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  li + li {
    margin-top: 0.375rem;
  }
`

/**
 * The page of a proposal that no bill is just about: every bill that carries it
 * holds other proposals too (functions/src/shared/omnibus). It is like any
 * other proposal's (ProposalPage.tsx), without what belongs to a bill of its
 * own: a status, hearings, votes and testimony.
 */
export function InsidePage({
  court,
  insideKey,
  name,
  would,
  carrier,
  happened,
  texts,
  parts,
  before,
  laws,
  neighbors,
  origins
}: InsidePageProps) {
  const { t, i18n } = useTranslation("issues")
  useLanding()
  const partName = usePartName()
  const over = sessionOver(court)
  const decided = carrier.now.ending.how !== "undecided"
  const [first, ...others] = parts
  const issue =
    first && others.every(part => part.issue === first.issue)
      ? first.issue
      : null
  const on = happened.share.version
  const day = (date: string) =>
    formatDate(DateTime.fromISO(date), i18n.language, DateTime.DATE_MED)
  const nameOf = (bill: string, of: InsideTextView["of"]) => (
    <>
      <DottedInternal href={maple.bill({ court, id: bill })}>
        {formatBillId(bill)}
      </DottedInternal>
      <br />
      {t(`inside.of.${of}`)}
    </>
  )
  const has = new Map(texts.map(text => [text.bill, text]))
  // A chamber that has nothing on it is a difference too.
  const without = carrier.versions.filter(({ bill }) => !has.has(bill))
  const rows = [
    ...texts.map(({ bill, of, says, passed, posted }) => ({
      key: bill,
      name: nameOf(bill, of),
      cells: [says],
      status: passed
        ? t("inside.passed", {
            chamber: t(`carried.chamber.${of}`),
            date: day(passed)
          })
        : posted
        ? t("inside.filed", { date: day(posted) })
        : ""
    })),
    ...without.map(({ bill, branch }) => {
      const passed = carrier.now.texts.find(text => text.bill === bill)?.passed
      return {
        key: bill,
        name: nameOf(bill, branch),
        cells: [t("inside.nothing")],
        status: passed
          ? t("inside.passed", {
              chamber: t(`carried.chamber.${branch}`),
              date: day(passed)
            })
          : ""
      }
    })
  ]
  return (
    <PageColumn>
      <Trail
        court={court}
        topic={issue && issueOf(issue).topic}
        issue={
          issue ? { id: issue, name: t(`catalog.issues.${issue}`) } : undefined
        }
        part={
          issue && others.length === 0
            ? { id: first.id, name: partName(issue, first.id, first.name) }
            : undefined
        }
      />
      <Top as="header">
        <div>
          <Eyebrow>
            {t("inside.eyebrow", { session: sessionYears(court) })}
          </Eyebrow>
          <Title>{name}</Title>
          <Lead>{would}</Lead>
          <WhatHappened
            court={court}
            id={insideKey}
            found={[
              { carrier, happened, differs: [], checked: false, origins }
            ]}
          />
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {t("inside.testimony", { bill: formatBillId(on) })}
          {!over && !decided && (
            <div>
              <Primary href={testifyHref({ court, id: on })}>
                {t("hearing.write", { bill: formatBillId(on) })}
              </Primary>
            </div>
          )}
          <FollowThread
            ended={over || decided}
            words="inside.follow"
            subIssues={parts}
            thread={{
              court,
              billId: insideKey,
              title: name,
              own: [],
              billIds: []
            }}
          />
        </Testify>
      </Top>
      {carrier.conference && (
        <ConferenceCallout
          conference={carrier.conference}
          of="thread"
          done={decided}
        />
      )}
      <Beside className="mt-4">
        <SectionMenu
          parts={[
            ["differences", null],
            ["carried", null],
            ...(laws ? [["laws", null] as [string, null]] : [])
          ]}
          nameOf={part =>
            part === "carried"
              ? t("inside.carried.title")
              : part === "laws"
              ? t("laws.title")
              : undefined
          }
        />
        <div>
          <Section id="differences" aria-labelledby="differences-title">
            <SectionTitle id="differences-title">
              {t("thread.nav.differences")}
            </SectionTitle>
            <BillTable
              labelledBy="differences-title"
              columns={[t("inside.says")]}
              rows={rows}
            />
            <Source>{t("inside.who")}</Source>
          </Section>
          <Section id="carried" aria-labelledby="carried-title">
            <SectionTitle id="carried-title">
              {t("inside.carried.title")}
            </SectionTitle>
            <Line>{t("inside.carried.lead")}</Line>
            <Bills>
              <li>
                <DottedInternal href={carrier.href}>
                  {carrier.title}
                </DottedInternal>
                {": "}
                {texts.map(({ bill, of, sections }, i) => {
                  const numbers = Array.from(
                    new Set(sections.map(section => section.split(":")[0]))
                  )
                  return (
                    <span key={bill}>
                      {i > 0 && "; "}
                      {t("inside.carried.sections", {
                        count: numbers.length,
                        list: numbers.join(", "),
                        bill: formatBillId(bill),
                        of: t(`inside.of.${of}`)
                      })}
                    </span>
                  )
                })}
              </li>
              {before.length > 0 && (
                <li>
                  {t("inside.carried.before")} <BillLinks bills={before} />
                </li>
              )}
            </Bills>
            {before.length === 0 && (
              <Line>{t("inside.carried.no_earlier")}</Line>
            )}
            <Small>{t("inside.carried.who")}</Small>
          </Section>
          {laws && <Laws view={laws} inLaw={happened.how === "law"} />}
          <NeighborSections court={court} neighbors={neighbors} over={over} />
        </div>
      </Beside>
    </PageColumn>
  )
}

export const insideHead = (
  { name, would, carrier }: InsidePageProps,
  t: TFunction
): HeadMeta => ({
  title: name,
  description: `${would} ${t("issues:inside.part_of", {
    name: carrier.name
  })}`,
  image: SITE_PICTURE
})
