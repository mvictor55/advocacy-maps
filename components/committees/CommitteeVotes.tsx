import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { COMMITTEE_ACTION_KEYS } from "../bill/committeeVotes"
import { formatHistoryDate } from "../bill/v2/dates"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { foldMark } from "../issues/foldMark"
import { Line } from "../issues/IssueDetails"
import { Meta } from "../issues/ProposalList"
import { maple } from "../links"
import type { CommitteeVote, Votes } from "./load"
import { ShowMore } from "./ShowMore"

/** Votes shown at first, and how many more at a time. */
const FIRST = 5
const MORE = 20
/** Bills named beside a vote before the rest are folded away. */
const NAMED = 6

const List = styled.ol`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;

  > li {
    padding: 1rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
    overflow-wrap: anywhere;
  }
`

const What = styled.h3`
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--maple-text-strong);
`

const Fold = styled.details`
  summary {
    ${foldMark}
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  p {
    margin: 0 0 0.5rem;
  }
`

const SIDES = [
  ["favorable", "forReport"],
  ["adverse", "againstReport"],
  ["reserveRight", "reserved"],
  ["noVoteRecorded", "noVote"]
] as const

function BillLinks({ court, bills }: { court: number; bills: string[] }) {
  return (
    <>
      {bills.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <DottedInternal href={maple.bill({ court, id })}>
            {formatBillId(id)}
          </DottedInternal>
        </span>
      ))}
    </>
  )
}

function Vote({
  court,
  vote,
  voters
}: {
  court: number
  vote: CommitteeVote
  voters: string[]
}) {
  const { t } = useTranslation(["committees", "billPage"])
  const label = COMMITTEE_ACTION_KEYS[vote.action]
  // One bill over is named, not folded.
  const named =
    vote.bills.length <= NAMED + 1 ? vote.bills : vote.bills.slice(0, NAMED)
  const rest = vote.bills.slice(named.length)
  return (
    <li>
      <What>
        {label
          ? t(`billPage:votes.actions.${label}`)
          : t("billPage:votes.recordedAs", { action: vote.action })}
      </What>
      {vote.date && <Meta>{formatHistoryDate(vote.date)}</Meta>}
      <div className="mt-1">
        {t("votes.bills", { count: vote.bills.length })}{" "}
        <BillLinks court={court} bills={named} />
      </div>
      {rest.length > 0 && (
        <Fold>
          <summary>{t("votes.and_more", { count: rest.length })}</summary>
          <p>
            <BillLinks court={court} bills={rest} />
          </p>
        </Fold>
      )}
      {vote.question && (
        <div>{t("votes.question", { question: vote.question })}</div>
      )}
      <div>
        {t("votes.tally", {
          favorable: vote.favorable.length,
          adverse: vote.adverse.length,
          reserveRight: vote.reserveRight.length,
          noVoteRecorded: vote.noVoteRecorded.length
        })}
      </div>
      <Fold>
        <summary>{t("votes.members")}</summary>
        {SIDES.filter(([side]) => vote[side].length > 0).map(
          ([side, words]) => (
            <p key={side}>
              <strong>
                {t(`billPage:votes.${words}`, { count: vote[side].length })}:
              </strong>{" "}
              {vote[side].map(place => voters[place]).join(", ")}
            </p>
          )
        )}
      </Fold>
    </li>
  )
}

/**
 * How a committee's members voted on what it recommended, the latest vote
 * first, as the Legislature has posted it. One vote can be on many bills,
 * and is listed once.
 */
export function CommitteeVotes({
  court,
  joint,
  reportedOut,
  votes: { votes, voters, votedOn },
  over
}: {
  court: number
  joint: boolean
  /** How many bills it has reported out. */
  reportedOut: number
  votes: Votes
  over: boolean
}) {
  const { t } = useTranslation(["committees", "billPage"])
  const [shown, setShown] = useState(FIRST)
  if (reportedOut === 0)
    return (
      <Line>{t(over ? "votes.nothing_out_over" : "votes.nothing_out")}</Line>
    )
  if (votes.length === 0) return <Line>{t("votes.none")}</Line>
  return (
    <>
      <Line>{t("votes.posted", { voted: votedOn, count: reportedOut })}</Line>
      <Line>{t("billPage:votes.committeeIntro")}</Line>
      {joint && <Line>{t("billPage:votes.branchRule")}</Line>}
      <List>
        {votes.slice(0, shown).map((vote, i) => (
          <Vote key={i} court={court} vote={vote} voters={voters} />
        ))}
      </List>
      <ShowMore
        total={votes.length}
        shown={shown}
        step={MORE}
        onShow={setShown}
      />
    </>
  )
}
