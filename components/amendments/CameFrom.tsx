import { AMENDMENT_PARAM } from "components/bill/v2/useBillUrlState"
import { useTranslation } from "next-i18next"
import { Fragment } from "react"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { maple } from "../links"
import type { NamedAmendment, Origin } from "./load"

/** An amendment's place: open on the amendments tab of a bill's page. */
export const amendmentHref = (court: number, bill: string, number: string) =>
  `${maple.bill({ court, id: bill })}?${new URLSearchParams({
    tab: "amendments",
    [AMENDMENT_PARAM]: number
  })}`

/** "Amendment 495, by Sen. Crighton", with a link to it. */
function Named({
  court,
  bill,
  branch,
  one
}: {
  court: number
  bill: string
  branch: "House" | "Senate"
  one: NamedAmendment
}) {
  const { t } = useTranslation("issues")
  return (
    <>
      <DottedInternal
        href={amendmentHref(court, bill, one.number)}
        title={one.title || undefined}
      >
        {t(one.isConsolidated ? "came.consolidated" : "came.amendment", {
          number: one.number
        })}
      </DottedInternal>
      {one.by && t(`came.by.${branch}`, { name: one.by })}
    </>
  )
}

/** "A, B and C". */
function Several({ and, parts }: { and: string; parts: JSX.Element[] }) {
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (i === parts.length - 1 ? ` ${and} ` : "; ")}
          {part}
        </Fragment>
      ))}
    </>
  )
}

const Lines = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  li + li {
    margin-top: 0.25rem;
  }
`

/** Members' amendments named beside a consolidated one. With more, the
 * consolidated one is enough. */
const MEMBERS = 3

/**
 * Where a proposal's sections came from, in one version that passed: the
 * committee's draft, or an amendment (functions/src/shared/amendments/debate.ts).
 * From the Legislature's record and a fixed rule.
 */
export function CameFrom({
  court,
  bill,
  branch,
  origins
}: {
  court: number
  /** The version that passed, whose page has the list. */
  bill: string
  branch: "House" | "Senate"
  origins: readonly Origin[]
}) {
  const { t } = useTranslation("issues")
  const name = (one: NamedAmendment) => (
    <Named key={one.number} {...{ court, bill, branch, one }} />
  )
  const and = t("came.and")
  return (
    <Lines>
      {origins.map(({ how, sections, by, members }) => (
        <li key={`${how} ${sections[0]}`}>
          {origins.length > 1 &&
            `${t(sections.length > MANY ? "came.many" : "omnibus.sections", {
              count: sections.length,
              list: sections.join(", ")
            })}: `}
          {how === "draft" ? (
            t("came.draft")
          ) : by.length === 0 ? (
            t(`came.${how}_none`)
          ) : (
            <>
              {t(`came.${how}`)} <Several and={and} parts={by.map(name)} />
            </>
          )}
          {members.length > 0 && members.length <= MEMBERS && (
            <>
              {". "}
              {t("came.member", { count: members.length })}{" "}
              <Several and={and} parts={members.map(name)} />
            </>
          )}
        </li>
      ))}
    </Lines>
  )
}
const MANY = 6
