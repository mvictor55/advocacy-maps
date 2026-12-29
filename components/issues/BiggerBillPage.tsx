import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { Card, Eyebrow, PageColumn, Title } from "../conference/styles"
import { formatBillId } from "../formatting"
import { issueOf } from "../getStarted/issues"
import {
  BillLinks,
  CheckTag,
  Columns,
  endingWords,
  inSentence,
  MatchRows,
  pageTitle
} from "./BiggerBills"
import { Part } from "./HearingThreads"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { BiggerBillPageProps, ChangeNow } from "./loadBiggerBill"
import { Method } from "./parts"
import { sessionYears } from "./session"
import { Trail } from "./Trail"

const Changes = styled.ol`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;

  > li {
    padding: 1.25rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  > li > h3 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.35;
    color: var(--maple-text-strong);
  }
`

const Sections = styled.span`
  display: block;
  font-size: 0.8125rem;
  color: var(--maple-text-muted);
`

function Change({ change, ended }: { change: ChangeNow; ended: boolean }) {
  const { t } = useTranslation("issues")
  const { title, matches } = change
  const confirmed = matches.every(match => match.confirmed)
  const branches = ["House", "Senate", "final"] as const
  return (
    <>
      <h3>{title}</h3>
      <Columns>
        {branches
          .filter(branch => branch !== "final" || ended)
          .map(branch => {
            const has = change[branch]
            const key = branch.toLowerCase()
            return (
              <div key={branch}>
                <h4>{t(`bigger.in_${key}`)}</h4>
                {has ? (
                  <>
                    <Sections>
                      {t("bigger.page.sections", {
                        count: has.sections.length,
                        list: has.sections.join(", ")
                      })}
                    </Sections>
                    <p>{has.says}</p>
                  </>
                ) : (
                  <p>{t(`bigger.nothing_${key}`)}</p>
                )}
              </div>
            )
          })}
      </Columns>
      {matches.length > 0 ? (
        <>
          <Part>
            {t(confirmed ? "bigger.page.like" : "bigger.page.like_possible", {
              count: matches.length
            })}
          </Part>
          <MatchRows matches={matches} />
        </>
      ) : (
        <Line>{t("bigger.page.none_like")}</Line>
      )}
    </>
  )
}

/**
 * What a bigger bill would do about an issue: each change, the House version
 * beside the Senate's, with its sections and the proposals like it. A change
 * like no proposal is listed too.
 */
export function BiggerBillPage({
  bill,
  issue,
  whole,
  changes,
  unchecked
}: BiggerBillPageProps) {
  const { t } = useTranslation("issues")
  const issueName = t(`catalog.issues.${issue}`)
  return (
    <PageColumn>
      <Trail
        court={bill.court}
        topic={issueOf(issue).topic}
        issue={{ id: issue, name: issueName }}
      />
      <Card as="header">
        <Eyebrow>
          {t("bigger.page.eyebrow", { session: sessionYears(bill.court) })}
        </Eyebrow>
        <Title>{pageTitle(t, bill, issue, whole)}</Title>
        <Line>{endingWords(t, bill, "page")}</Line>
        <BillLinks bill={bill} />
      </Card>
      <Section aria-labelledby="changes-title" className="mt-4">
        <SectionTitle id="changes-title">
          {t("bigger.page.changes")}
        </SectionTitle>
        <Line>
          {whole
            ? t("bigger.page.whole", { issue: inSentence(issueName) })
            : t("bigger.page.partial")}
        </Line>
        <Line>
          <CheckTag>{t("bigger.ai_label")}</CheckTag> {t("bigger.ai")}
        </Line>
        {unchecked && <Line>{t("bigger.page.possible")}</Line>}
        <Changes>
          {changes.map(change => (
            <li key={change.title}>
              <Change change={change} ended={bill.final !== null} />
            </li>
          ))}
        </Changes>
        <Method>{t("bigger.apart")}</Method>
      </Section>
    </PageColumn>
  )
}

/** The page's name and description for a link to it. */
export const biggerBillHead = (
  { bill, issue, whole }: Pick<BiggerBillPageProps, "bill" | "issue" | "whole">,
  t: Parameters<typeof pageTitle>[0]
) => ({
  title: pageTitle(t, bill, issue, whole, "issues:"),
  description: t("issues:bigger.page.description", {
    name: bill.name,
    bills: bill.versions.map(({ bill }) => formatBillId(bill)).join(", ")
  })
})
