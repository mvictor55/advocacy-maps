import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { Eyebrow, PageColumn, Title } from "../conference/styles"
import {
  About,
  Header,
  Lead,
  Line,
  Section,
  SectionTitle
} from "../issues/IssueDetails"
import { Meta, Name, Row, Rows } from "../issues/ProposalList"
import { sessionYears } from "../issues/session"
import { External, Internal, maple } from "../links"
import type { CommitteeEntry, Kind } from "./load"
import { committeesUrl } from "./official"

/** One column, the name over what it does. */
const Committee = styled(Row)`
  @media (min-width: 48rem) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const About_ = styled(Line)`
  margin-bottom: 1rem;
`

const KINDS: Kind[] = ["Joint", "House", "Senate"]

/**
 * The committees of a session that have bills, under their chamber and by
 * name, with what each does. It counts nothing beside them: a longer list of
 * bills says what a committee is sent, not how it does.
 */
export function CommitteeDirectory({
  court,
  committees
}: {
  court: number
  /** By name; null where they could not be read. */
  committees: CommitteeEntry[] | null
}) {
  const { t } = useTranslation(["committees", "committeeWork"])
  const session = sessionYears(court)
  return (
    <PageColumn>
      <Header>
        <Eyebrow>{t("list.session", { session })}</Eyebrow>
        <Title>{t("list.title")}</Title>
        <Lead>{t("list.lead")}</Lead>
      </Header>
      {(!committees || committees.length === 0) && (
        <Section>
          <Line>
            {committees ? t("list.none", { session }) : t("list.unread")}
          </Line>
        </Section>
      )}
      {KINDS.map(kind => {
        const held = (committees ?? []).filter(c => c.kind === kind)
        if (held.length === 0) return null
        return (
          <Section key={kind} aria-labelledby={`${kind}-title`}>
            <SectionTitle id={`${kind}-title`}>
              {t(`list.${kind}`)}
            </SectionTitle>
            {kind === "Joint" && <About_>{t("list.Joint_about")}</About_>}
            <Rows>
              {held.map(({ code, name, description }) => (
                <Committee key={code}>
                  <div>
                    <Name>
                      <Internal href={maple.committee({ court, code })}>
                        {name}
                      </Internal>
                    </Name>
                    <Meta>
                      {t(`committeeWork:${code}`, {
                        defaultValue: description
                      })}
                    </Meta>
                  </div>
                </Committee>
              ))}
            </Rows>
          </Section>
        )
      })}
      <Line>
        {t("list.left_out")}{" "}
        <External href={committeesUrl}>{t("list.official")}</External>
      </Line>
      <About>
        <summary>{t("made.summary")}</summary>
        <p>{t("list.made")}</p>
      </About>
    </PageColumn>
  )
}
