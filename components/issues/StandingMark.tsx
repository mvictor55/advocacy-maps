import type { BillStatusKey, PetitionStanding } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { stageWords } from "../bill/statusWords"
import { BillFate, fatesOf } from "./fates"
import type { Stage } from "./stage"
import { End, isPetition, standingOf, statusWords } from "./standing"

/**
 * How far a proposal got, drawn as steps and said in words: five for a bill,
 * three for an initiative petition. The lists
 * show it small, beside each proposal; a proposal's own page shows it large,
 * with each step named.
 *
 * A conference committee is not a step of its own: few bills need one, and
 * both chambers have passed a bill that goes to one.
 */
const TRACK: BillStatusKey[] = [
  "heard",
  "advanced",
  "passedOne",
  "passedBoth",
  "law"
]

const REACHED: Record<Stage, number> = {
  filed: 0,
  hearing: 1,
  reported: 2,
  passedOne: 3,
  passedBoth: 4,
  conference: 4,
  toGovernor: 4,
  law: 5
}

/** An initiative petition's own steps. No committee sends it on, and neither
 * chamber passes it. */
const PETITION_TRACK: BillStatusKey[] = ["heard", "toVoters", "law"]

const PETITION_REACHED: Record<PetitionStanding, number> = {
  before: 1,
  noResult: 1,
  notOnBallot: 1,
  toVoters: 2,
  rejected: 2,
  approved: 3
}

/** The steps to draw and how many are taken. */
const trackOf = ({ stage, end }: Standing) =>
  // One a chamber did pass takes the steps of any bill.
  isPetition(end) &&
  !["passedOne", "passedBoth", "conference", "toGovernor"].includes(stage)
    ? {
        track: PETITION_TRACK,
        reached: stage === "filed" ? 0 : PETITION_REACHED[end]
      }
    : { track: TRACK, reached: REACHED[stage] }

/** The steps, each a bar. A proposal set aside, or left when its session
 * ended, keeps the steps it took, in gray: it is not on its way any more. */
const Bars = styled.span<{ $steps: number }>`
  display: grid;
  grid-template-columns: repeat(${p => p.$steps}, minmax(0, 1fr));
  gap: 3px;

  i {
    height: 6px;
    border-radius: 3px;
    background: var(--maple-surface-border);
  }
  i[data-on="true"] {
    background: var(--maple-brand-primary);
  }
  &[data-ended="true"] i[data-on="true"] {
    background: var(--maple-text-muted);
  }
`

const Words = styled.span`
  display: block;
  margin-top: 0.3125rem;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--maple-text-strong);

  &[data-ended="true"] {
    font-weight: 600;
    color: var(--maple-text-muted);
  }
`

type Standing = {
  stage: Stage
  end: End | null
  /** Whether its session is over (session.ts): what is not law by then is
   * not on its way any more. */
  over?: boolean
}

const hasEnded = ({ stage, end, over }: Standing) => {
  const standing = standingOf(stage, end)
  // A petition does not end with the session, and the record may not say
  // that it has ended at all.
  if (standing === "petition") return false
  return standing === "aside" || (Boolean(over) && standing !== "law")
}

/** A proposal's standing in a list: the steps of its furthest bill, and in
 * words what happened to each of its `bills`, which are decided one by one. A
 * bill in a list of bills is one alone. The bars are hidden from a screen
 * reader. */
export function StandingMark({
  stage,
  end,
  bills,
  over = false
}: Standing & { bills?: BillFate[] }) {
  const { t, i18n } = useTranslation("issues")
  const ended = hasEnded({ stage, end, over })
  const { track, reached } = trackOf({ stage, end })
  return (
    <span>
      <Bars aria-hidden="true" data-ended={ended} $steps={track.length}>
        {track.map((step, i) => (
          <i key={step} data-on={i < reached} />
        ))}
      </Bars>
      <Words data-ended={ended}>
        {bills
          ? fatesOf(t, i18n.language, bills, over)
          : t(statusWords(stage, end, over))}
      </Words>
    </span>
  )
}

const Large = styled(Bars)`
  gap: 6px;
  max-width: 38rem;
  margin-top: 1.25rem;

  > span {
    font-size: 0.8125rem;
    line-height: 1.25;
    color: var(--maple-text-muted);
  }
  > span[data-on="true"] {
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  i {
    display: block;
    height: 8px;
    margin-bottom: 0.375rem;
    border-radius: 4px;
  }
  /* A phone has no room for five names side by side; the words under the
     steps say which one it reached. */
  @media (max-width: 35.99rem) {
    > span {
      font-size: 0;
    }
  }
`

/** A proposal's standing at the head of its page, each step named. */
export function StandingTrack({ stage, end, over = false }: Standing) {
  const { t } = useTranslation("issues")
  const ended = hasEnded({ stage, end, over })
  const { track, reached } = trackOf({ stage, end })
  return (
    <Large aria-hidden="true" data-ended={ended} $steps={track.length}>
      {track.map((step, i) => {
        const on = i < reached
        return (
          <span key={step} data-on={on}>
            <i data-on={on} />
            {t(stageWords(step))}
          </span>
        )
      })}
    </Large>
  )
}
