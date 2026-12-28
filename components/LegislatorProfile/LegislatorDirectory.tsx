import { useTranslation } from "next-i18next"
import { useMemo, useState } from "react"
import styled from "styled-components"
import { currentGeneralCourt } from "functions/src/shared"

import { lastName } from "./names"
import { Card, Empty, Pills, SectionTitle, tapTarget } from "./ProfileUi"

import { Container, Form } from "components/bootstrap"
import { MemberSearchIndex, useMemberSearch } from "components/db"
import { useFlags } from "components/featureFlags"
import HomeLookup from "components/getStarted/HomeLookup"
import LearnBreadcrumb from "components/learn/LearnBreadcrumb"
import { LegislatorLookupResult } from "components/legislatorLookup"
import { Internal, maple } from "components/links"

type Chamber = "House" | "Senate"

/** A legislator as the page lists one. */
export type ListedMember = {
  code: string
  name: string
  chamber: Chamber
  /** Missing for a member the Legislature hasn't given a district yet. */
  district?: string
  party?: string
}

/** Lowercase and without accents, so "gomez" finds "Gómez". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

/** The session's members as one list, in order of last name. */
export function listMembers(index: MemberSearchIndex): ListedMember[] {
  return [...index.representatives, ...index.senators]
    .map(m => ({
      code: m.MemberCode,
      name: m.Name,
      chamber: m.Branch,
      district: m.District || undefined,
      party: m.Party || undefined
    }))
    .sort(
      (a, b) =>
        fold(lastName(a.name)).localeCompare(fold(lastName(b.name))) ||
        fold(a.name).localeCompare(fold(b.name))
    )
}

/** A title typed in front of a name ("Rep. Ellery") is not part of it. */
const TITLES = new Set(["rep", "representative", "sen", "senator"])

/** Whether every word typed is somewhere in the name or the district. */
export function matchesQuery(member: ListedMember, query: string): boolean {
  const text = fold(`${member.name} ${member.district ?? ""}`)
  return fold(query)
    .split(/\s+/)
    .map(word => word.replace(/\.$/, ""))
    .filter(word => word && !TITLES.has(word))
    .every(word => text.includes(word))
}

/* On a phone the breadcrumb's link is tall enough to press with a thumb. */
const Trail = styled.div`
  a {
    ${tapTarget}
  }
`

/* Around the address lookup: on a phone its box and button are tall enough
   to press with a thumb. */
const Lookup = styled.div`
  @media (max-width: 767.98px) {
    input,
    button {
      min-height: 44px;
    }
  }
`

const Title = styled.h1`
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--maple-text-strong);
  margin: 0 0 var(--maple-space-sm);
`

const Lead = styled.p`
  color: var(--maple-text-body);
  max-width: 44rem;
  margin: 0 0 var(--maple-space-lg);
`

const NameBox = styled(Form.Group)`
  max-width: 28rem;
  margin-bottom: var(--maple-space-md);

  input {
    min-height: 44px;
  }
`

const Count = styled.p`
  font-size: 0.875rem;
  color: var(--maple-text-muted);
  margin: 0 0 var(--maple-space-md);
`

/** The legislators as a grid of links: one column on a phone, more as the
 * page widens. Each link is the whole box. */
const Members = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: var(--maple-space-sm);

  a {
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 100%;
    min-height: 44px;
    padding: var(--maple-space-sm) var(--maple-space-md);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-md);
    text-decoration: none;
    overflow-wrap: anywhere;
  }

  a:hover,
  a:focus-visible {
    border-color: var(--bs-primary);
    background: var(--maple-color-blue-subtle-bg);
  }

  .name {
    font-weight: 700;
    color: var(--bs-secondary);
  }

  .meta {
    font-size: 0.875rem;
    color: var(--maple-text-body);
  }
`

function MemberLinks({ members }: { members: ListedMember[] }) {
  const { t } = useTranslation("legislators")
  const party = (name?: string) =>
    name === "Democrat"
      ? t("party.democratic")
      : name === "Republican"
      ? t("party.republican")
      : name
  return (
    <Members>
      {members.map(m => (
        <li key={m.code}>
          <Internal
            href={maple.legislator({
              court: currentGeneralCourt,
              memberCode: m.code
            })}
          >
            <span className="name">
              {t(
                m.chamber === "Senate"
                  ? "directory.list.senator"
                  : "directory.list.representative",
                { name: m.name }
              )}
            </span>
            <span className="meta">
              {[m.district, party(m.party)].filter(Boolean).join(" · ")}
            </span>
          </Internal>
        </li>
      ))}
    </Members>
  )
}

/**
 * The legislators page: find your own two by address (the guided sign-up's
 * address box, where the lookup is on; nothing is saved), or find any member
 * of the current session by name. Every legislator links to their page.
 */
export function LegislatorDirectory() {
  const { t } = useTranslation("legislators")
  const { legislatorAddressLookup } = useFlags()
  const { index, loading } = useMemberSearch()
  const members = useMemo(() => (index ? listMembers(index) : []), [index])
  const [found, setFound] = useState<LegislatorLookupResult | null>(null)
  const [query, setQuery] = useState("")
  const [chamber, setChamber] = useState<Chamber | "all">("all")

  // The two the address lookup found, as the list has them. A vacant seat
  // has no one to link to; the lookup says so itself.
  const yours = found
    ? [found.representative, found.senator].flatMap(seat =>
        members.filter(m => m.code === seat.member?.id)
      )
    : []
  const shown = members.filter(
    m => (chamber === "all" || m.chamber === chamber) && matchesQuery(m, query)
  )
  const count = (of: Chamber) => members.filter(m => m.chamber === of).length
  const chambers = [
    ["all", "all", members.length],
    ["House", "house", count("House")],
    ["Senate", "senate", count("Senate")]
  ] as const

  return (
    <Container className="my-3">
      <Trail>
        <LearnBreadcrumb eyebrow={t("legislators")} />
      </Trail>
      <Title>{t("directory.title")}</Title>
      <Lead>{t("directory.lead")}</Lead>

      {legislatorAddressLookup && (
        <Card aria-labelledby="directory-address">
          <SectionTitle id="directory-address">
            {t("directory.address.title")}
          </SectionTitle>
          <Lookup>
            <HomeLookup found={found} onFound={setFound} />
          </Lookup>
          {yours.length > 0 && (
            <div className="mt-3">
              <p className="mb-2">{t("directory.address.pages")}</p>
              <MemberLinks members={yours} />
            </div>
          )}
        </Card>
      )}

      <Card aria-labelledby="directory-list">
        <SectionTitle id="directory-list">
          {t("directory.list.title")}
        </SectionTitle>
        {loading ? (
          <Empty>{t("directory.list.loading")}</Empty>
        ) : !index ? (
          <Empty role="alert">{t("directory.list.failed")}</Empty>
        ) : (
          <>
            <NameBox controlId="directory-name">
              <Form.Label>{t("directory.list.search")}</Form.Label>
              <Form.Control
                type="search"
                autoComplete="off"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </NameBox>
            <Pills role="group" aria-label={t("directory.list.chamber")}>
              {chambers.map(([key, label, total]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={chamber === key}
                  onClick={() => setChamber(key)}
                >
                  {t(`directory.list.${label}`, { total })}
                </button>
              ))}
            </Pills>
            <Count aria-live="polite">
              {shown.length > 0
                ? t("directory.list.count", { count: shown.length })
                : t("directory.list.none")}
            </Count>
            <MemberLinks members={shown} />
          </>
        )}
      </Card>
    </Container>
  )
}
