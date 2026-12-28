import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { ReactNode } from "react"
import styled from "styled-components"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { useFlags } from "../featureFlags"
import { issueHref } from "../issues/catalog"
import {
  About,
  formatDate,
  Header,
  Lead,
  Line,
  Section,
  SectionTitle
} from "../issues/IssueDetails"
import { lastDayOf, sessionOver, sessionYears } from "../issues/session"
import { Nav, Steps } from "../issues/Trail"
import { committeeURL, External, maple } from "../links"
import { CommitteeBills } from "./CommitteeBills"
import { CommitteeHearings } from "./CommitteeHearings"
import { CommitteeMembers } from "./CommitteeMembers"
import { CommitteeVotes } from "./CommitteeVotes"
import type { CommitteePageProps } from "./load"
import {
  aboutUrl,
  drawsOnRules,
  givesNotice,
  HEARS_MEMBERS_ONLY,
  NOTICE_RULE,
  noticeUrl,
  Rule,
  RULES
} from "./official"

/** The way to the committee's issue page: the first thing under what the
 * committee does, because that page sorts the same bills by subject. */
const IssueCard = styled.div`
  max-width: 48rem;
  margin: 1.25rem 0 0;
  padding: 1rem 1.25rem;
  color: var(--maple-text-body);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-lg);

  h2 {
    margin: 0 0 0.25rem;
    font-family: var(--maple-font-heading);
    font-size: 1.125rem;
    font-weight: 600;
    color: var(--maple-text-strong);
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 700;
  }
`

const Note = styled.p`
  max-width: 48rem;
  margin: 1rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  border-left: 4px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-sm);
`

const Contents = styled.nav`
  margin: 1rem 0 0;

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    column-gap: 1.5rem;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    text-decoration: underline dotted;
    text-underline-offset: 3px;
  }
`

const Ways = styled.dl`
  margin: 0;
  max-width: 46rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  dt {
    margin-top: 1rem;
    font-size: 1rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  dd {
    margin: 0.125rem 0 0;
  }
  /* A link on a line of its own is tall enough to tap. */
  .alone a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 600;
  }
`

const SECTIONS = ["members", "hearings", "bills", "votes", "testify"] as const
type SectionKey = (typeof SECTIONS)[number]

const Part = ({
  part,
  children
}: {
  part: SectionKey
  children: ReactNode
}) => {
  const { t } = useTranslation("committees")
  return (
    <Section id={part} aria-labelledby={`${part}-title`}>
      <SectionTitle id={`${part}-title`}>{t(`${part}.title`)}</SectionTitle>
      {children}
    </Section>
  )
}

/** A sentence that states a rule, with the rule's name in it a link to where
 * it can be read. */
function Stated({ words, rule }: { words: string; rule: Rule }) {
  const { t } = useTranslation("committees")
  const [before, after] = t(words, { rule: "\u0000" }).split("\u0000")
  return (
    <>
      {before}
      {/* No space after the name, as External leaves: a bracket follows. */}
      <a href={RULES[rule]} target="_blank" rel="noreferrer">
        {t(`rules.${rule}`)}
      </a>
      {after}
    </>
  )
}

/** The ways to be heard on a committee's bills. Everything it says the
 * committee has to do is a rule of the Legislature's, with a link to it. */
function HowToTestify({
  court,
  code,
  kind,
  givesAddress,
  hearings,
  over
}: Pick<
  CommitteePageProps,
  "court" | "code" | "kind" | "givesAddress" | "hearings"
> & { over: boolean }) {
  const { t, i18n } = useTranslation("committees")
  if (over)
    return <Line>{t("testify.over", { session: sessionYears(court) })}</Line>
  const next = hearings?.upcoming[0]
  return (
    <Ways>
      <dt>{t("testify.notice")}</dt>
      {code === HEARS_MEMBERS_ONLY ? (
        <dd>
          <Stated words="testify.members_only" rule="house_7B" />
        </dd>
      ) : (
        <>
          <dd>
            {kind === "Joint" && (
              <>
                <Stated words="testify.every_bill" rule="joint_1B" />{" "}
              </>
            )}
            {givesNotice(code) && (
              <Stated
                words={`testify.notice_${kind === "Joint" ? "joint" : kind}`}
                rule={NOTICE_RULE[kind]}
              />
            )}
          </dd>
          {hearings && (
            <dd>
              {next ? (
                <>
                  {t("testify.next", {
                    date: formatDate(
                      DateTime.fromMillis(next.startsAt, { zone: timeZone }),
                      i18n.language,
                      DateTime.DATE_FULL
                    )
                  })}{" "}
                  <External href={noticeUrl(next.id)} plain>
                    {t("testify.next_link")}
                  </External>
                </>
              ) : (
                t("testify.no_next")
              )}
            </dd>
          )}
        </>
      )}
      <dt>{t("testify.committee")}</dt>
      <dd>{t(givesAddress ? "testify.address" : "testify.no_address")}</dd>
      <dd className="alone">
        <External
          href={
            givesAddress ? aboutUrl(court, code) : committeeURL(code, court)
          }
        >
          {t("testify.address_link")}
        </External>
      </dd>
      <dt>{t("testify.maple")}</dt>
      <dd>{t("testify.maple_text")}</dd>
      <dd className="alone">
        <a href="#bills">{t("testify.maple_link")}</a>
      </dd>
    </Ways>
  )
}

/**
 * One committee: what it does, who is on it, its hearings, the bills before
 * it and those it has reported out, how it has voted, and how to testify.
 *
 * Most committees with bills are the committee behind one issue, and that
 * issue's page has their bills by subject. This page does not repeat it; it
 * links there first.
 */
export function CommitteePage(props: CommitteePageProps) {
  const { court, code, name, kind, issue, hearings, before, out } = props
  const { t, i18n } = useTranslation(["committees", "committeeWork", "issues"])
  const { issuePages } = useFlags()
  const over = sessionOver(court)
  const session = sessionYears(court)
  // The Legislature's words stand in for a committee MAPLE has none for.
  const own = t(`committeeWork:${code}`, { defaultValue: "" })
  return (
    <PageColumn>
      <Nav aria-label={t("list.title")}>
        <Steps>
          <li>
            <DottedInternal href={maple.committees()}>
              {t("list.title")}
            </DottedInternal>
          </li>
        </Steps>
      </Nav>
      <Header style={{ paddingTop: "0.5rem" }}>
        <Eyebrow>{t("list.session", { session })}</Eyebrow>
        <Title>{name}</Title>
        {(own || props.description) && (
          <Lead>
            {own || t("official_words", { words: props.description })}
          </Lead>
        )}
        <Line>
          <External href={committeeURL(code, court)}>
            {t("official_link")}
          </External>
        </Line>
        {over && (
          <Note role="note">
            <strong>
              {t("session.over", {
                session,
                date: formatDate(
                  lastDayOf(court)!,
                  i18n.language,
                  DateTime.DATE_FULL
                )
              })}
            </strong>{" "}
            {t("session.over_more")}
          </Note>
        )}
        {issue && issuePages && (
          <IssueCard>
            <h2>{t("issue.title")}</h2>
            <p>{t("issue.text")}</p>
            <DottedInternal href={issueHref(court, issue)}>
              {t("issue.link", {
                issue: t(`issues:catalog.issues.${issue}`)
              })}
            </DottedInternal>
          </IssueCard>
        )}
        <Contents aria-label={t("contents")}>
          <ul>
            {SECTIONS.map(part => (
              <li key={part}>
                <a href={`#${part}`}>{t(`${part}.title`)}</a>
              </li>
            ))}
          </ul>
        </Contents>
      </Header>
      <Part part="members">
        <CommitteeMembers
          court={court}
          kind={kind}
          people={props.people}
          readAt={props.readAt}
          over={over}
        />
      </Part>
      <Part part="hearings">
        <CommitteeHearings hearings={hearings} over={over} />
      </Part>
      <Part part="bills">
        <CommitteeBills court={court} before={before} out={out} over={over} />
      </Part>
      <Part part="votes">
        <CommitteeVotes
          court={court}
          joint={kind === "Joint"}
          reportedOut={out.length}
          votes={props.votes}
          over={over}
        />
      </Part>
      <Part part="testify">
        <HowToTestify
          court={court}
          code={code}
          kind={kind}
          givesAddress={props.givesAddress}
          hearings={hearings}
          over={over}
        />
      </Part>
      <About>
        <summary>{t("made.summary")}</summary>
        {own && (
          <p>
            {t("made.what", {
              source: t(
                drawsOnRules(code)
                  ? "made.what_from_rules"
                  : "made.what_from_page"
              )
            })}{" "}
            <External href={aboutUrl(court, code)}>
              {t("made.what_link")}
            </External>
          </p>
        )}
        <p>{t("made.record")}</p>
        <p>{t("made.before")}</p>
        <p>{t("made.status")}</p>
        <p>{t("made.votes")}</p>
      </About>
    </PageColumn>
  )
}
