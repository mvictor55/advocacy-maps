import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { formatDate } from "./IssueDetails"
import { LineageChart, scaleOf } from "./lineageChart"

/** A row's height in rem: tall enough to tap its bill number. */
const ROW = 2.75
/** The column of bill numbers, and the room left at each end of the days so
 * a mark on the first or last is not cut off. */
const LABEL = "4.75rem"
const PAD = "0.875rem"
/** The width a marked day needs for its date to be read. */
const DAY_WIDTH = 2.75

const Figure = styled.figure`
  margin: 1rem 0 0;

  figcaption {
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--maple-text-muted);
  }
  /* Said only where the picture may be wider than the screen. */
  figcaption span[data-narrow] {
    display: none;
  }
  @media (max-width: 47.99rem) {
    figcaption span[data-narrow] {
      display: inline;
    }
  }
`

/** A thread that changed number many times is wider than a phone; it slides
 * sideways rather than squeeze its days together. */
const Slide = styled.div`
  overflow-x: auto;
  padding-bottom: 0.25rem;

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

const Plot = styled.div`
  position: relative;
`

/** The dates of the marked days, on two lines turn about so neighbours
 * don't run into each other. */
const Days = styled.div`
  position: relative;
  height: 2.5rem;
  margin: 0 ${PAD} 0 calc(${LABEL} + ${PAD});
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: var(--maple-text-muted);

  span {
    position: absolute;
    top: 0;
    white-space: nowrap;
    transform: translateX(-50%);
  }
  span[data-line="1"] {
    top: 1.25rem;
  }
  span[data-edge="start"] {
    transform: none;
  }
  span[data-edge="end"] {
    transform: translateX(-100%);
  }
`

const Rows = styled.ul`
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;

  > li {
    display: grid;
    grid-template-columns: ${LABEL} minmax(0, 1fr);
    align-items: center;
    height: ${ROW}rem;
    border-top: 1px solid var(--maple-surface-border);
  }
  > li a {
    position: relative;
    z-index: 3;
    font-weight: 600;
  }
  > li[data-now] a {
    font-weight: 800;
  }
`

/** Where a row's bar and the marks over the rows are placed: the width the
 * days run across. */
const Track = styled.div`
  position: relative;
  height: 100%;
  margin: 0 ${PAD};
`

const Over = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(${LABEL} + ${PAD});
  right: ${PAD};
  pointer-events: none;
`

/** A marked day's line down the rows; the hearing's is dashed. */
const Guide = styled.span`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-left: 1px solid var(--maple-surface-border);

  &[data-hearing] {
    border-left: 2px dashed var(--maple-text-muted);
    margin-left: -1px;
  }
`

/** A bill number, from its first recorded action to its latest. */
const Bar = styled.span`
  position: absolute;
  top: 50%;
  height: 0.625rem;
  min-width: 0.625rem;
  margin-top: -0.3125rem;
  background: var(--maple-brand-primary);
  border-radius: var(--maple-radius-pill);
  z-index: 1;

  /* The bill that carries the thread now ends in a ringed dot. */
  &[data-now]::after {
    content: "";
    position: absolute;
    top: 50%;
    right: -0.25rem;
    width: 1rem;
    height: 1rem;
    margin-top: -0.5rem;
    background: var(--maple-brand-primary);
    border: 3px solid var(--maple-surface-base);
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--maple-brand-primary);
  }
`

/** A tie between two bills, on its day: a line from one's row to the
 * other's, with a head at the bill the proposal moved to. */
const Tie = styled.span`
  position: absolute;
  width: 0;
  border-left: 2px solid var(--maple-text-strong);
  z-index: 2;

  &[data-head]::after {
    content: "";
    position: absolute;
    left: -6px;
    border: 5px solid transparent;
  }
  &[data-head="down"]::after {
    bottom: -2px;
    border-top: 7px solid var(--maple-text-strong);
    border-bottom: 0;
  }
  &[data-head="up"]::after {
    top: -2px;
    border-bottom: 7px solid var(--maple-text-strong);
    border-top: 0;
  }
`

const pct = (share: number) => `${(share * 100).toFixed(2)}%`

/**
 * A thread's bill numbers drawn over time (lineageChart.ts): a row for each
 * number, a bar as long as its record runs, and a line with a head wherever
 * the record moves the proposal from one number to another. The list of
 * dated steps under it says the same in words, so nothing is in the picture
 * alone.
 */
export function LineagePicture({
  chart,
  court,
  carriedBy,
  hearingDay
}: {
  chart: LineageChart
  court: number
  /** The bill that carries the thread now. */
  carriedBy: string
  /** The day of the hearing the thread is from, "2025-05-12"; null where
   * it has not been held. */
  hearingDay: string | null
}) {
  const { t, i18n } = useTranslation("issues")
  const { knots, place } = scaleOf(chart, hearingDay ? [hearingDay] : [])
  const rowOf = new Map(chart.rows.map((row, i) => [row.id, i]))

  const dayLabel = (date: string, i: number) =>
    formatDate(
      DateTime.fromISO(date),
      i18n.language,
      // The year where the days begin and wherever it changes.
      i === 0 || date.slice(0, 4) !== knots[i - 1].date.slice(0, 4)
        ? DateTime.DATE_MED
        : { month: "short", day: "numeric" }
    )
  const fullDate = (date: string) =>
    formatDate(DateTime.fromISO(date), i18n.language, DateTime.DATE_MED)

  // Ties made on one day stand a little apart, so each can be followed.
  const onDay = new Map<string, number>()
  const drawn = chart.ties.flatMap(tie => {
    const [from, to] = [rowOf.get(tie.from), rowOf.get(tie.to)]
    if (tie.date === null || from === undefined || to === undefined) return []
    const nth = onDay.get(tie.date) ?? 0
    onDay.set(tie.date, nth + 1)
    return [{ tie, from, to, nth }]
  })

  return (
    <Figure>
      <Slide tabIndex={0} role="group" aria-label={t("thread.picture.label")}>
        <Plot
          style={{
            minWidth: `calc(${LABEL} + ${PAD} + ${PAD} + ${
              knots.length * DAY_WIDTH
            }rem)`
          }}
        >
          <Days aria-hidden="true">
            {knots.map((knot, i) => (
              <span
                key={knot.date}
                style={{ left: pct(knot.at) }}
                data-line={i % 2}
                data-edge={
                  knots.length === 1
                    ? undefined
                    : i === 0
                    ? "start"
                    : i === knots.length - 1
                    ? "end"
                    : undefined
                }
              >
                {dayLabel(knot.date, i)}
              </span>
            ))}
          </Days>
          <Rows>
            {chart.rows.map(row => {
              const now = row.id === carriedBy
              return (
                <li key={row.id} data-now={now || undefined}>
                  <span>
                    <DottedInternal href={maple.bill({ court, id: row.id })}>
                      {formatBillId(row.id)}
                    </DottedInternal>
                    <span className="visually-hidden">
                      {row.start && row.end
                        ? t("thread.picture.row", {
                            from: fullDate(row.start),
                            to: fullDate(row.end)
                          })
                        : t("thread.picture.row_unknown")}
                      {now && ` ${t("thread.picture.row_now")}`}
                    </span>
                  </span>
                  <Track aria-hidden="true">
                    {row.start && row.end && (
                      <Bar
                        data-now={now || undefined}
                        style={{
                          left: pct(place(row.start)),
                          width: pct(place(row.end) - place(row.start))
                        }}
                      />
                    )}
                  </Track>
                </li>
              )
            })}
            <Over aria-hidden="true">
              {knots.map(knot => (
                <Guide
                  key={knot.date}
                  style={{ left: pct(knot.at) }}
                  data-hearing={knot.date === hearingDay || undefined}
                />
              ))}
              {drawn.map(({ tie, from, to, nth }) => {
                const shift = (nth - ((onDay.get(tie.date!) ?? 1) - 1) / 2) * 8
                return (
                  <Tie
                    key={`${tie.from}-${tie.to}`}
                    data-head={
                      tie.directed ? (to > from ? "down" : "up") : undefined
                    }
                    style={{
                      left: `calc(${pct(place(tie.date!))} + ${shift - 1}px)`,
                      top: `${(Math.min(from, to) + 0.5) * ROW}rem`,
                      height: `${Math.abs(to - from) * ROW}rem`
                    }}
                  />
                )
              })}
            </Over>
          </Rows>
        </Plot>
      </Slide>
      <figcaption>
        {t("thread.picture.caption")}
        {hearingDay && ` ${t("thread.picture.caption_hearing")}`}{" "}
        {t("thread.picture.caption_scale")}
        {knots.length > 4 && (
          <span data-narrow> {t("thread.picture.caption_slide")}</span>
        )}
      </figcaption>
    </Figure>
  )
}
