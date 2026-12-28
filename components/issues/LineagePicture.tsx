import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useEffect, useRef, useState } from "react"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import { formatDate } from "./IssueDetails"
import {
  DAY_ON_PHONE,
  daysOnOneLine,
  LEAST_ACROSS,
  LineageChart,
  scaleOf
} from "./lineageChart"
import { Why } from "./parts"

/** A row's height in rem: tall enough to tap its bill number. */
const ROW = 2.75
/** The column of bill numbers, and the room left at each end of the days so
 * a mark on the first or last is not cut off. */
const LABEL = "4.75rem"
const PAD = "0.875rem"
/** Half the height of a bill number's bar. */
const HALF_BAR = "0.3125rem"

const Figure = styled.figure`
  margin: 1rem 0 0;

  figcaption {
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--maple-text-muted);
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

/** Where the chart has the room to label every marked day. */
const ROOMY = "(min-width: 48rem)"

/** The width a marked day is sure of: less on a phone, so that a thread
 * of half a dozen such days still fits one. */
const Plot = styled.div`
  position: relative;
  --day: ${DAY_ON_PHONE / 16}rem;

  @media ${ROOMY} {
    --day: 2.75rem;
  }
`

/** The dates of the marked days, on three lines turn about so neighbours
 * don't run into each other. */
const Days = styled.div`
  position: relative;
  display: none;
  height: 3.75rem;
  margin: 0 ${PAD} 0 calc(${LABEL} + ${PAD});
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: var(--maple-text-muted);

  @media ${ROOMY} {
    display: block;
  }
  span {
    position: absolute;
    top: 0;
    white-space: nowrap;
    transform: translateX(-50%);
  }
  span[data-line="1"] {
    top: 1.25rem;
  }
  span[data-line="2"] {
    top: 2.5rem;
  }
  span[data-edge="start"] {
    transform: none;
  }
  span[data-edge="end"] {
    transform: translateX(-100%);
  }
`

/** On a phone, the dates there is room for on one line (daysOnOneLine). */
const FewDays = styled(Days)`
  display: block;
  height: 1.75rem;

  @media ${ROOMY} {
    display: none;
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
  /* The bill numbers stay put while the days slide under them. */
  > li > span:first-child {
    position: sticky;
    left: 0;
    z-index: 3;
    align-self: stretch;
    display: flex;
    align-items: center;
    background: var(--maple-surface-base);
  }
  > li a {
    display: inline-flex;
    align-items: center;
    min-height: ${ROW}rem;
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

  /* A bill on record for a single day: a mark wide enough to be seen, to
     the left of its day, where the ties of that day land. */
  &[data-day] {
    min-width: 1.5rem;
    margin-left: -1.125rem;
  }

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

/** A tie between two bills, on its day: a line from the edge of one's bar
 * to the edge of the other's, with a head at the bill the proposal moved
 * to. */
const Tie = styled.span`
  position: absolute;
  width: 0;
  border-left: 2px solid var(--maple-text-strong);
  z-index: 2;

  &[data-head]::after {
    content: "";
    position: absolute;
    left: -7px;
    border: 6px solid transparent;
  }
  &[data-head="down"]::after {
    bottom: 0;
    border-top: 8px solid var(--maple-text-strong);
    border-bottom: 0;
  }
  &[data-head="up"]::after {
    top: 0;
    border-bottom: 8px solid var(--maple-text-strong);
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

  // Ties made on one day stand a little apart, so each can be followed:
  // the shortest on the day itself, the longer ones stepping to its left,
  // clear of the rows they pass.
  const onDay = new Map<string, number>()
  const drawn = chart.ties
    .flatMap(tie => {
      const [from, to] = [rowOf.get(tie.from), rowOf.get(tie.to)]
      return tie.date === null || from === undefined || to === undefined
        ? []
        : [{ tie, date: tie.date, from, to }]
    })
    .sort((a, b) => Math.abs(a.to - a.from) - Math.abs(b.to - b.from))
    .map(tie => {
      const nth = onDay.get(tie.date) ?? 0
      onDay.set(tie.date, nth + 1)
      return { ...tie, nth }
    })

  // A picture wider than its frame opens at its end: where the proposal is
  // now.
  const slide = useRef<HTMLDivElement>(null)
  const [slides, setSlides] = useState(false)
  useEffect(() => {
    const frame = slide.current
    if (!frame || frame.scrollWidth <= frame.clientWidth + 1) return
    frame.scrollLeft = frame.scrollWidth
    setSlides(true)
  }, [])

  return (
    <Figure>
      <Slide
        ref={slide}
        tabIndex={0}
        role="group"
        aria-label={t("thread.picture.label")}
      >
        <Plot
          style={{
            minWidth: `calc(${LABEL} + ${PAD} + ${PAD} + max(${
              knots.length
            } * var(--day), ${LEAST_ACROSS / 16}rem))`
          }}
        >
          <Days aria-hidden="true">
            {knots.map((knot, i) => (
              <span
                key={knot.date}
                style={{ left: pct(knot.at) }}
                data-line={i % 3}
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
          <FewDays aria-hidden="true">
            {daysOnOneLine(knots, hearingDay ? [hearingDay] : []).map(day => (
              <span
                key={day.date}
                style={{
                  left: pct(day.at),
                  transform: `translateX(-${pct(day.at)})`
                }}
              >
                {day.year
                  ? fullDate(day.date)
                  : formatDate(DateTime.fromISO(day.date), i18n.language, {
                      month: "short",
                      day: "numeric"
                    })}
              </span>
            ))}
          </FewDays>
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
                        data-day={row.start === row.end || undefined}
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
              {drawn.map(({ tie, date, from, to, nth }) => (
                <Tie
                  key={`${tie.from}-${tie.to}`}
                  data-head={
                    tie.directed ? (to > from ? "down" : "up") : undefined
                  }
                  style={{
                    left: `calc(${pct(place(date))} - ${nth * 8 + 1}px)`,
                    top: `calc(${
                      (Math.min(from, to) + 0.5) * ROW
                    }rem + ${HALF_BAR})`,
                    height: `calc(${
                      Math.abs(to - from) * ROW
                    }rem - 2 * ${HALF_BAR})`
                  }}
                />
              ))}
            </Over>
          </Rows>
        </Plot>
      </Slide>
      <figcaption>
        <Why>
          <summary>{t("thread.picture.how")}</summary>
          <p>
            {t("thread.picture.caption")}
            {hearingDay && ` ${t("thread.picture.caption_hearing")}`}{" "}
            {t("thread.picture.caption_scale")}
            {slides && ` ${t("thread.picture.caption_slide")}`}
          </p>
        </Why>
      </figcaption>
    </Figure>
  )
}
