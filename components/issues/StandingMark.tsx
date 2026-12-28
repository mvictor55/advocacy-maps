import { ISSUE_STAGES } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { stageWords } from "../bill/statusWords"
import type { Stage } from "./stage"
import { End, standingOf, statusWords } from "./standing"

/**
 * How far a proposal got, drawn as five steps and said in words. The lists
 * show it small, beside each proposal; a proposal's own page shows it large,
 * with each step named.
 *
 * A conference committee is not a step of its own: few bills need one, and
 * both chambers have passed a bill that goes to one.
 */
const TRACK = ["hearing", "reported", "passedOne", "passedBoth", "law"] as const

const REACHED: Record<Stage, number> = {
  filed: 0,
  hearing: 1,
  reported: 2,
  passedOne: 3,
  passedBoth: 4,
  conference: 4,
  law: 5
}

/** The steps, each a bar. A proposal set aside, or left when its session
 * ended, keeps the steps it took, in gray: it is not on its way any more. */
const Bars = styled.span`
  display: grid;
  grid-template-columns: repeat(${TRACK.length}, minmax(0, 1fr));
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
  return standing === "aside" || (Boolean(over) && standing !== "law")
}

/** A proposal's standing in a list. The words say what the bars show, so the
 * bars are hidden from a screen reader. */
export function StandingMark({ stage, end, over = false }: Standing) {
  const { t } = useTranslation("issues")
  const ended = hasEnded({ stage, end, over })
  return (
    <span>
      <Bars aria-hidden="true" data-ended={ended}>
        {TRACK.map((step, i) => (
          <i key={step} data-on={i < REACHED[stage]} />
        ))}
      </Bars>
      <Words data-ended={ended}>{t(statusWords(stage, end, over))}</Words>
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
  return (
    <Large aria-hidden="true" data-ended={ended}>
      {TRACK.map((step, i) => {
        const on = i < REACHED[stage]
        return (
          <span key={step} data-on={on}>
            <i data-on={on} />
            {t(stageWords(ISSUE_STAGES[step]))}
          </span>
        )
      })}
    </Large>
  )
}
