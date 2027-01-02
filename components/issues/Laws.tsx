import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { formatBillId } from "../formatting"
import { External } from "../links"
import { About, Line, Section, SectionTitle } from "./IssueDetails"
import type { Law, LawSection, LawsView } from "./laws"

const List = styled.ul`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  li + li {
    margin-top: 0.625rem;
  }
`

const Site = styled(External)`
  color: var(--maple-brand-primary);
  text-decoration: underline dotted;
  text-underline-offset: 3px;
`

const Name = styled.span`
  display: block;
  font-weight: 600;
  overflow-wrap: anywhere;
`

/** More than these are folded away, or counted. */
const FIRST_LAWS = 6
const FIRST_SECTIONS = 10
/** As long as the name of an act can be. */
const NAME = 110

const shortened = (name: string) =>
  name.length <= NAME
    ? name
    : `${name.slice(0, name.lastIndexOf(" ", NAME)).replace(/,$/, "")} …`

/** "Laws it would change", near the end of a proposal's page: each law the text
 * names, with its current text on the Legislature's site (laws/index.ts). */
export function Laws({
  view: { bill, laws },
  inLaw = false
}: {
  view: LawsView
  /** Whether that bill is law by now. */
  inLaw?: boolean
}) {
  const { t } = useTranslation("issues")
  const [first, rest] = [laws.slice(0, FIRST_LAWS), laws.slice(FIRST_LAWS)]
  const list = (some: Law[]) => (
    <List>
      {some.map(law => (
        <LawLine
          key={`${law.of} ${law.year} ${law.chapter}`}
          law={law}
          inLaw={inLaw}
        />
      ))}
    </List>
  )
  return (
    <Section id="laws" aria-labelledby="laws-title">
      <SectionTitle id="laws-title">
        {t(inLaw ? "laws.title_law" : "laws.title")}
      </SectionTitle>
      <Line>{t("laws.who", { bill: formatBillId(bill) })}</Line>
      {list(first)}
      {rest.length > 0 && (
        <About>
          <summary>{t("laws.more", { count: rest.length })}</summary>
          {list(rest)}
        </About>
      )}
    </Section>
  )
}

function LawLine({ law, inLaw }: { law: Law; inLaw: boolean }) {
  const { t } = useTranslation("issues")
  const number =
    law.chapter === null
      ? t("laws.new_chapter")
      : t(law.year ? `laws.of_${law.of}` : "laws.chapter", {
          chapter: law.chapter,
          year: law.year
        })
  const shown = law.name
    ? t("laws.named", { law: number, name: shortened(law.name) })
    : number
  const marks = (is: { isNew: boolean; isRepealed: boolean }) =>
    is.isRepealed
      ? ` (${t(inLaw ? "laws.repealed" : "laws.repeal")})`
      : is.isNew && law.chapter !== null
      ? ` (${t("laws.new")})`
      : ""
  const sections = law.sections.slice(0, FIRST_SECTIONS)
  const more = law.sections.length - sections.length
  return (
    <li>
      <Name>
        {law.href ? <Site href={law.href}>{shown}</Site> : shown}
        {marks(law)}
      </Name>
      {sections.length > 0 && (
        <>
          {t("laws.sections", { count: law.sections.length })}{" "}
          {sections.map((section, i) => (
            <span key={section.number}>
              {i > 0 && ", "}
              <SectionNumber section={section} />
              {marks(section)}
            </span>
          ))}
          {more > 0 && ` ${t("laws.more_sections", { count: more })}`}
        </>
      )}
    </li>
  )
}

function SectionNumber({ section }: { section: LawSection }) {
  const { t } = useTranslation("issues")
  const number =
    section.number === UNNUMBERED ? t("laws.unnumbered") : section.number
  return section.href ? (
    <Site href={section.href}>{number}</Site>
  ) : (
    <>{number}</>
  )
}

/** A new section that the text gives no number. */
const UNNUMBERED = "a–new–section"
