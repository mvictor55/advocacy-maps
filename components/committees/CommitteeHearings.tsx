import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { timeZone } from "../db/events"
import { formatDate, Line } from "../issues/IssueDetails"
import { Meta } from "../issues/ProposalList"
import { External, Internal, maple } from "../links"
import type { CommitteeHearing, Hearings } from "./load"
import { noticeUrl } from "./official"
import { ShowMore } from "./ShowMore"

/** Hearings listed at first, and how many more at a time. */
const FIRST = 5
const MORE = 20

const Heading = styled.h3`
  margin: 1.25rem 0 0.25rem;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  > li {
    padding: 0.75rem 0;
    border-top: 1px solid var(--maple-surface-border);
    line-height: 1.45;
    overflow-wrap: anywhere;
  }
  > li:first-child {
    border-top: 0;
  }
  a {
    font-weight: 700;
  }
`

/** Room for a thumb around the smaller link. */
const Notice = styled.span`
  display: block;
  font-size: 0.9375rem;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
`

const WHEN: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit"
}

function HearingItem({
  hearing: { id, startsAt, name, billCount, joint },
  upcoming = false
}: {
  hearing: CommitteeHearing
  upcoming?: boolean
}) {
  const { t, i18n } = useTranslation("committees")
  const date = formatDate(
    DateTime.fromMillis(startsAt, { zone: timeZone }),
    i18n.language,
    WHEN
  )
  const named = name ?? t("hearings.unnamed")
  return (
    <li>
      <Internal href={maple.hearing({ eventId: id })}>{named}</Internal>
      <Meta>
        {[date, t("hearings.bills", { count: billCount })]
          .filter(Boolean)
          .join(" · ")}
      </Meta>
      {joint && <Meta>{t("hearings.together")}</Meta>}
      {upcoming && (
        <Notice>
          <External href={noticeUrl(id)}>
            {t("hearings.notice_label", { hearing: named })}
          </External>
        </Notice>
      )}
    </li>
  )
}

/** A committee's hearings: those coming up, then the latest it has held. It
 * says plainly where there are none. */
export function CommitteeHearings({
  hearings,
  over
}: {
  /** Null where they could not be read. */
  hearings: Hearings | null
  over: boolean
}) {
  const { t } = useTranslation("committees")
  const [shown, setShown] = useState(FIRST)
  if (!hearings) return <Line>{t("hearings.unread")}</Line>
  const { upcoming, past } = hearings
  if (upcoming.length === 0 && past.length === 0)
    return (
      <Line>
        {!over && `${t("hearings.none_upcoming")} `}
        {t(over ? "hearings.none_over" : "hearings.none")}
      </Line>
    )
  return (
    <>
      {upcoming.length > 0 ? (
        <>
          <Heading>{t("hearings.upcoming")}</Heading>
          <List>
            {upcoming.map(hearing => (
              <HearingItem key={hearing.id} hearing={hearing} upcoming />
            ))}
          </List>
        </>
      ) : (
        !over && <Line>{t("hearings.none_upcoming")}</Line>
      )}
      {past.length > 0 && (
        <>
          <Heading>{t("hearings.past")}</Heading>
          <List>
            {past.slice(0, shown).map(hearing => (
              <HearingItem key={hearing.id} hearing={hearing} />
            ))}
          </List>
        </>
      )}
      <ShowMore
        total={past.length}
        shown={shown}
        step={MORE}
        onShow={setShown}
      />
    </>
  )
}
