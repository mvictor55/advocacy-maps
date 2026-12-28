import { useAuth } from "components/auth"
import { Button, Form, Image } from "components/bootstrap"
import { Bill, Position } from "components/db"
import { useFlags } from "components/featureFlags"
import {
  countSenders,
  groupFormLetters
} from "components/testimony/formLetters"
import { LetterSummary } from "components/testimony/SentBy"
import { isCosign, listedOnBill } from "components/testimony/cosign/helpers"
import { isCurrentCourt } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import { useEffect, useMemo, useRef, useState } from "react"
import styled from "styled-components"
import { BillTestimonyCard } from "./BillTestimonyCard"
import { DraftNote } from "./DraftNote"
import { DraftOrigin } from "./newDraft"
import { Muted, PanelSection, SourceNote } from "./SourceNote"
import { STANCE_ICONS } from "./StanceBar"
import { BillCounts, tallyWords } from "./testimonyCounts"
import {
  applyTestimonyFilters,
  isFiltered,
  POSITIONS,
  RoleFilter,
  SortKey
} from "./testimonyFilters"
import { BillTestimony, MAX_TESTIMONY } from "./useAllBillTestimony"
import { useBillUrlState } from "./useBillUrlState"

const FIRST = 25
const MORE = 25

const Controls = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--maple-space-sm);
  margin: var(--maple-space-sm) 0 var(--maple-space-md);

  > [role="group"] {
    grid-column: 1 / -1;
  }

  @media (max-width: 575.98px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

/** The position filter: MAPLE's thumbs beside each stance, never color
 * alone. The pressed one is the filter in the URL. */
const PositionToggles = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--maple-space-sm);

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    border-radius: var(--maple-radius-md);
  }

  img {
    height: 16px;
    width: auto;
  }

  .btn-secondary img {
    filter: brightness(0) invert(1);
  }
`

const Banner = styled.p`
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  color: var(--maple-color-blue-subtle-text);
  border-radius: var(--maple-radius-md);
  padding: var(--maple-space-sm) var(--maple-space-md);
  font-size: 0.9rem;
  margin: 0 0 var(--maple-space-md);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;

  .btn {
    padding: 0;
    font-size: inherit;
    vertical-align: baseline;
  }
`

const List = styled.div`
  display: flex;
  flex-direction: column;
`

const CosignsTitle = styled.h3`
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
  margin: var(--maple-space-xl) 0 var(--maple-space-xs);
`

/**
 * Every testimony on the bill, filtered by position and author, sorted, with
 * the reader's own first. Filters live in the URL so a filtered link opens
 * this tab showing the same list. With `formLetterGroups` on, a letter several
 * people sent is one card that says how many; the counts are of people still.
 * Cosigns are told apart: counted beside the testimony and never in it, and
 * the notes people added to theirs listed after it.
 */
export function TestimonyTab({
  bill,
  draft,
  filed,
  counts
}: {
  bill: Bill
  draft?: DraftOrigin
  /** The bill's testimony as the page has read it, and counted. */
  filed: BillTestimony
  counts?: BillCounts
}) {
  const { t } = useTranslation(["billPage", "common"])
  const { user } = useAuth()
  const { filters, setParams } = useBillUrlState()
  const { testimony, error } = filed
  const [shown, setShown] = useState(FIRST)
  const listRef = useRef<HTMLDivElement>(null)

  const [list, cosigns] = useMemo(() => {
    const kept = testimony
      ? applyTestimonyFilters(testimony, filters, user?.uid)
      : []
    return [kept.filter(t => !isCosign(t)), kept.filter(isCosign)]
  }, [testimony, filters, user?.uid])
  const noted = cosigns.filter(listedOnBill)
  const filtered = isFiltered(filters)
  // A letter's copies are folded after filtering, so its card counts the
  // people the filters keep. What the line above the list says is of them all.
  const { formLetterGroups } = useFlags()
  const letters = useMemo(
    () =>
      formLetterGroups
        ? groupFormLetters(list)
        : list.map(t => ({ representative: t, members: [t] })),
    [formLetterGroups, list]
  )
  const shared = useMemo(
    () =>
      groupFormLetters(
        ((formLetterGroups && testimony) || []).filter(t => !isCosign(t))
      ).filter(g => g.members.length > 1),
    [formLetterGroups, testimony]
  )
  // Past the most the page loads, a letter may have been sent by more.
  const capped = (testimony?.length ?? 0) >= MAX_TESTIMONY

  // A filtered link lands on the list itself.
  useEffect(() => {
    if (filtered && testimony && listRef.current)
      listRef.current.scrollIntoView?.({ block: "start", behavior: "instant" })
    // Only when the list first appears for a filtered link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testimony !== undefined])

  const positionLabel = (p: Position) => t(`billPage:stance.${p}`)
  const roleLabel = (r: RoleFilter) =>
    t(
      r === "individual"
        ? "billPage:testimony.roleIndividual"
        : r === "organization"
        ? "billPage:testimony.roleOrganization"
        : "billPage:testimony.roleAll"
    )
  const activeFilters = [
    filters.position && positionLabel(filters.position),
    filters.role !== "all" && roleLabel(filters.role)
  ].filter(Boolean) as string[]

  const visible = letters.slice(0, shown)
  // A position's count: "3", or "3, and 7 cosigns" where people cosigned.
  const countOf = (key: "total" | Position) => {
    const cosigned = counts?.cosigns[key] ?? 0
    const own = counts?.testimony[key] ?? 0
    return cosigned > 0
      ? t("billPage:testimony.withCosigns", {
          testimony: own,
          cosigns: t("common:bill.cosign_count", { count: cosigned })
        })
      : String(own)
  }

  return (
    <PanelSection title={t("billPage:testimony.title")} id="testimony">
      {!counts ? (
        <Muted>
          {t(
            error
              ? "billPage:testimony.loadError"
              : "billPage:testimony.loading"
          )}
        </Muted>
      ) : counts.testimony.total + counts.cosigns.total === 0 ? (
        draft ? (
          <DraftNote bill={bill} draft={draft} about="testimony" />
        ) : (
          <Muted>
            {t(
              isCurrentCourt(bill.court)
                ? "billPage:testimony.noneCurrent"
                : "billPage:testimony.nonePast"
            )}
          </Muted>
        )
      ) : (
        <>
          <Muted>
            {t("billPage:testimony.intro", {
              counts: tallyWords(t, {
                testimony: counts.testimony.total,
                cosigns: counts.cosigns.total
              })
            })}{" "}
            <LetterSummary
              letters={shared.length}
              sentBy={countSenders(shared.flatMap(g => g.members))}
              atLeast={capped}
            />
          </Muted>
          <Controls>
            <PositionToggles
              role="group"
              aria-label={t("billPage:testimony.positionFilter")}
            >
              <Button
                variant={filters.position ? "outline-secondary" : "secondary"}
                size="sm"
                aria-pressed={!filters.position}
                onClick={() => setParams({ position: null })}
              >
                {t("billPage:testimony.allPositions", {
                  counts: countOf("total")
                })}
              </Button>
              {POSITIONS.map(p => (
                <Button
                  key={p}
                  variant={
                    filters.position === p ? "secondary" : "outline-secondary"
                  }
                  size="sm"
                  aria-pressed={filters.position === p}
                  onClick={() =>
                    setParams({ position: filters.position === p ? null : p })
                  }
                >
                  <Image src={STANCE_ICONS[p]} alt="" aria-hidden="true" />
                  {t("billPage:testimony.positionOption", {
                    position: positionLabel(p),
                    counts: countOf(p)
                  })}
                </Button>
              ))}
            </PositionToggles>
            <Form.Select
              aria-label={t("billPage:testimony.roleFilter")}
              value={filters.role}
              onChange={e =>
                setParams({
                  role: e.target.value === "all" ? null : e.target.value
                })
              }
            >
              {(["all", "individual", "organization"] as RoleFilter[]).map(
                r => (
                  <option key={r} value={r}>
                    {roleLabel(r)}
                  </option>
                )
              )}
            </Form.Select>
            <Form.Select
              aria-label={t("billPage:testimony.sort")}
              value={filters.sort}
              onChange={e =>
                setParams({
                  sort:
                    (e.target.value as SortKey) === "newest"
                      ? null
                      : e.target.value
                })
              }
            >
              <option value="newest">
                {t("billPage:testimony.sortNewest")}
              </option>
              <option value="oldest">
                {t("billPage:testimony.sortOldest")}
              </option>
            </Form.Select>
          </Controls>

          {filtered && testimony && (
            <Banner role="status">
              {t("billPage:testimony.showing")}{" "}
              <b>{activeFilters.join(", ")}</b>{" "}
              {t("billPage:testimony.showingCount", {
                counts: tallyWords(t, {
                  testimony: list.length,
                  cosigns: cosigns.length
                })
              })}{" "}
              ·{" "}
              <Button
                variant="link"
                onClick={() => setParams({ position: null, role: null })}
              >
                {t("billPage:testimony.clearFilters")}
              </Button>
            </Banner>
          )}
          {capped && (
            <Muted className="small mb-2">
              {t("billPage:testimony.cap", { max: MAX_TESTIMONY })}
            </Muted>
          )}

          {/* Lands clear of the long page's strip of jump links. */}
          <div ref={listRef} style={{ scrollMarginTop: "3.5rem" }}>
            {list.length + cosigns.length === 0 && (
              <Muted>{t("billPage:testimony.noMatch")}</Muted>
            )}
            <List>
              {visible.map(({ representative: item, members }) => (
                <BillTestimonyCard
                  key={item.id}
                  testimony={item}
                  isOwn={item.authorUid === user?.uid}
                  letter={
                    members.length > 1
                      ? { senders: members, atLeast: capped }
                      : undefined
                  }
                />
              ))}
            </List>
            {letters.length > shown && (
              <Button
                variant="outline-secondary"
                className="w-100 mt-3"
                onClick={() => setShown(n => n + MORE)}
              >
                {t("billPage:testimony.showMore", {
                  count: Math.min(MORE, letters.length - shown)
                })}{" "}
                <span className="text-muted fw-normal">
                  {t("billPage:testimony.remaining", {
                    count: letters.length - shown
                  })}
                </span>
              </Button>
            )}
            {cosigns.length > 0 && (
              <>
                <CosignsTitle>
                  {t("billPage:testimony.cosignsTitle")}
                </CosignsTitle>
                <Muted className="small">
                  {t("billPage:testimony.cosignsIntro", {
                    count: cosigns.length
                  })}{" "}
                  {noted.length > 0
                    ? t("billPage:testimony.cosignsNoted", {
                        count: noted.length
                      })
                    : t("billPage:testimony.cosignsWordless")}
                </Muted>
                <List>
                  {noted.map(item => (
                    <BillTestimonyCard
                      key={item.id}
                      testimony={item}
                      isOwn={item.authorUid === user?.uid}
                    />
                  ))}
                </List>
              </>
            )}
          </div>
        </>
      )}
      <SourceNote>{t("billPage:source.testimony")}</SourceNote>
    </PanelSection>
  )
}
