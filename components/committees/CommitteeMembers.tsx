import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { timeZone } from "../db/events"
import { formatDate, Line } from "../issues/IssueDetails"
import { Meta, More } from "../issues/ProposalList"
import { LegislatorLink } from "../links"
import type { Chamber, Kind, People, Person } from "./load"

/** Members listed on a phone before the rest are folded away. */
const FIRST = 6

const People_ = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  column-gap: 1.5rem;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 600;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }

  @media (max-width: 47.99rem) {
    &[data-folded="true"] li:nth-child(n + ${FIRST + 1}) {
      display: none;
    }
  }
`

const Chairs = styled(People_)`
  margin-bottom: 0.5rem;

  li {
    padding: 0.25rem 0 0.5rem;
  }
  a {
    min-height: 2.25rem;
    font-size: 1.0625rem;
    font-weight: 700;
  }
`

const Group = styled.h3`
  margin: 1rem 0 0.25rem;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

/** The rest of a long list is only folded away on a phone. */
const Unfold = styled(More)`
  @media (min-width: 48rem) {
    display: none;
  }
`

const link = (court: number, person: Person) => (
  <LegislatorLink
    court={court}
    memberCode={person.code}
    known={person.chamber !== null}
  >
    {person.name}
  </LegislatorLink>
)

function Members({
  court,
  title,
  members
}: {
  court: number
  title: string
  members: Person[]
}) {
  const { t } = useTranslation("committees")
  const [open, setOpen] = useState(false)
  // One or two over are listed, not folded.
  const folded = !open && members.length > FIRST + 2
  if (members.length === 0) return null
  return (
    <>
      <Group>{title}</Group>
      <People_ data-folded={folded}>
        {members.map(member => (
          <li key={member.code}>{link(court, member)}</li>
        ))}
      </People_>
      {folded && (
        <Unfold type="button" onClick={() => setOpen(true)}>
          {t("members.all", { count: members.length - FIRST })}
        </Unfold>
      )}
    </>
  )
}

const CHAMBERS: Chamber[] = ["Senate", "House"]

/**
 * Who is on a committee, its chairs first, each linked to their page, and
 * when MAPLE read the list. Members are named some weeks into a session, so
 * a list with none says that rather than showing nothing.
 */
export function CommitteeMembers({
  court,
  kind,
  people: { chairs, members },
  readAt,
  over
}: {
  court: number
  kind: Kind
  people: People
  readAt: string
  over: boolean
}) {
  const { t, i18n } = useTranslation("committees")
  const read = (
    <Line>
      {t("members.read", {
        date: formatDate(
          DateTime.fromISO(readAt).setZone(timeZone),
          i18n.language,
          DateTime.DATE_FULL
        )
      })}
    </Line>
  )
  if (chairs.length === 0 && members.length === 0)
    return (
      <>
        <Line>{t(over ? "members.none_over" : "members.none")}</Line>
        {read}
      </>
    )
  const joint = kind === "Joint"
  const without = joint
    ? CHAMBERS.filter(c => !chairs.some(chair => chair.chamber === c))
    : []
  const unplaced = members.filter(m => m.chamber === null)
  return (
    <>
      {chairs.length > 0 ? (
        <Chairs>
          {chairs.map(chair => (
            <li key={chair.code}>
              <Meta as="div">
                {joint && chair.chamber
                  ? t(`members.${chair.chamber}_chair`)
                  : t("members.chair")}
              </Meta>
              {link(court, chair)}
            </li>
          ))}
        </Chairs>
      ) : (
        <Line>{t("members.no_chair")}</Line>
      )}
      {/* One chamber's chair can be missing while the other's is named. */}
      {chairs.length > 0 &&
        chairs.every(chair => chair.chamber !== null) &&
        without.map(chamber => (
          <Line key={chamber}>{t(`members.no_${chamber}_chair`)}</Line>
        ))}
      {joint ? (
        <>
          {CHAMBERS.map(chamber => (
            <Members
              key={chamber}
              court={court}
              title={t(`members.${chamber}`)}
              members={members.filter(m => m.chamber === chamber)}
            />
          ))}
          <Members
            court={court}
            title={t("members.others")}
            members={unplaced}
          />
        </>
      ) : (
        <Members court={court} title={t("members.others")} members={members} />
      )}
      {read}
    </>
  )
}
