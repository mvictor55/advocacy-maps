import { useTranslation } from "next-i18next"
import { useId, useMemo, useState } from "react"
import { useAsync } from "react-async-hook"
import { Button, Form } from "components/bootstrap"
import { namesOfHearing } from "components/issues/hearingNames"
import { Internal } from "components/links"
import { currentGeneralCourt } from "functions/src/shared"
import { BillChoice, ChoiceList } from "./BillChoice"
import { Seats, useYours } from "./closeToHome"
import {
  BillRecord,
  billIdsOf,
  countMentions,
  getHearing,
  hearingHref,
  listBills,
  loadTranscripts,
  TourHearing
} from "./hearings"
import type { IssueKey } from "./issues"
import { isPart, listIssueBills, loadParts } from "./parts"
import StepLoading from "./StepLoading"

/** How many bills to show at first, and to add at a time. */
const CHOICES = 5

/** What can put a bill first, and how each scores one. */
const ORDERS = ["cosponsored", "named", "talked"] as const
type Order = (typeof ORDERS)[number]

/** Bills in their numbers' order: H.94 before H.100, House before Senate. */
const byNumber = (a: BillRecord, b: BillRecord) =>
  a.number.localeCompare(b.number, undefined, { numeric: true })

/**
 * The bills of one sub-issue: those a committee heard together at
 * one hearing, those on one subject whenever they were heard (./parts.ts), or
 * every bill the issue's committees heard this session.
 *
 * The bills come from the bill search, by the numbers on the hearings' agendas.
 * For a single hearing the tour also reads the transcript of its video and
 * counts how often each bill was named, which is a measure of what the room
 * talked about that does not depend on anyone having used MAPLE.
 */
export default function HearingBills({
  issue,
  hearing,
  seats,
  onChoose,
  onBack,
  onSearch
}: {
  issue: IssueKey | null
  /** The number of a hearing or, in an issue that goes by sub-issues, of one
   * of those; or "all" for every bill heard on the issue. */
  hearing: number | "all"
  /** The person's own legislators, where the tour knows them, to say which
   * bills they filed or signed on to. */
  seats?: Seats | null
  /** Called with the bill's id, as MAPLE writes it ("H1234"). */
  onChoose: (id: string) => void
  /** Goes back to the issue's parts. */
  onBack: () => void
  /** Leaves for the bill search, where an issue has no bills to list yet. */
  onSearch?: () => void
}) {
  const { t, i18n } = useTranslation("getStarted")
  const { t: tCommon } = useTranslation("common")
  const fieldId = useId()
  const [order, setOrder] = useState<Order>("cosponsored")
  const [shown, setShown] = useState(CHOICES)
  const { yoursFor } = useYours(currentGeneralCourt, seats)

  // The hearings in question, then their bills. A hearing from another
  // session is not one the tour can show bills for: it looks bills up in
  // the current one.
  const group = useAsync(async () => {
    if (
      issue &&
      typeof hearing === "number" &&
      isPart(currentGeneralCourt, issue, hearing)
    ) {
      const parts = await loadParts(issue, currentGeneralCourt)
      const part = parts.find(p => p.id === hearing)!
      const { bills } = await listBills(currentGeneralCourt, part.billIds)
      return { part, hearings: [], bills, about: [] }
    }
    if (hearing === "all") {
      const all = issue
        ? await listIssueBills(issue, currentGeneralCourt)
        : { billIds: [], hearings: [] }
      const { bills, about } = await listBills(currentGeneralCourt, all.billIds)
      return { part: null, hearings: all.hearings, bills, about }
    }
    const found = await getHearing(hearing)
    const hearings: TourHearing[] =
      found?.court === currentGeneralCourt ? [found] : []
    const { bills, about } = await listBills(
      currentGeneralCourt,
      billIdsOf(hearings)
    )
    return { part: null, hearings, bills, about }
  }, [issue, hearing])

  // One hearing: the one chosen, or all of an issue that has had only one.
  const single =
    group.result?.hearings.length === 1 ? group.result.hearings[0] : null
  // The transcript is long and not needed to list the bills, so it loads
  // beside them. Without one, or if it does not load, the bills are listed
  // without their counts.
  const transcripts = useAsync(
    async () => (single?.hasVideo ? loadTranscripts(single.id) : []),
    [single?.id, single?.hasVideo]
  )
  const bills = useMemo(() => group.result?.bills ?? [], [group.result])
  const named = useMemo(
    () =>
      countMentions(
        transcripts.result ?? [],
        bills.map(bill => bill.number)
      ),
    [transcripts.result, bills]
  )

  // An order is offered only where it tells bills apart.
  const orders = ORDERS.filter(
    key =>
      key === "cosponsored" ||
      (key === "named" && bills.some(bill => named[bill.number] > 0)) ||
      (key === "talked" && bills.some(bill => bill.testimonyCount > 0))
  )
  const sorted = useMemo(() => {
    const cosponsors = (bill: BillRecord) => bill.cosponsorCount ?? 0
    const score =
      order === "named"
        ? (bill: BillRecord) => named[bill.number] ?? 0
        : order === "talked"
        ? (bill: BillRecord) => bill.testimonyCount
        : cosponsors
    return [...bills].sort(
      (a, b) =>
        score(b) - score(a) || cosponsors(b) - cosponsors(a) || byNumber(a, b)
    )
  }, [bills, named, order])

  const back = (
    <p className="note">
      <Button variant="link" className="p-0" onClick={onBack}>
        {t("group.change")}
      </Button>
    </p>
  )

  if (group.loading) return <StepLoading label={t("group.loading")} />
  const part = group.result?.part
  if (
    group.error ||
    !group.result ||
    (part ? bills.length === 0 : group.result.hearings.length === 0)
  ) {
    // All of an issue whose committees have held no hearing yet this session
    // is nothing to list, which is not a failure: the search has its bills.
    // Nor is a sub-issue of it with none.
    const none = !group.error && (hearing === "all" || Boolean(part))
    return (
      <>
        {none ? (
          <p>{t("issue.none")}</p>
        ) : (
          <p role="alert">
            {t(group.error ? "group.failed" : "group.missing")}
          </p>
        )}
        {none && onSearch && (
          <p className="note">
            <Button variant="link" className="p-0" onClick={onSearch}>
              {t("issue.search")}
            </Button>
          </p>
        )}
        {back}
      </>
    )
  }

  const names = single && namesOfHearing(single)
  const list = new Intl.ListFormat(i18n.language, { type: "conjunction" })
  const lead = part
    ? t("group.leadSubIssue", {
        count: bills.length,
        issue: issue ? t(`issues.${issue}`) : ""
      })
    : single
    ? t(single.startsAt > Date.now() ? "group.leadUpcoming" : "group.lead", {
        count: bills.length,
        date: tCommon("date", { date: new Date(single.startsAt) }),
        committee: single.committee ?? t("group.committee")
      })
    : t("group.leadAll", {
        count: bills.length,
        hearings: group.result.hearings.length,
        issue: issue ? t(`issues.${issue}`) : ""
      })
  return (
    <div>
      {part && <h3 className="subheading mt-0">{part.name}</h3>}
      {part?.covers && <p className="note">{part.covers}</p>}
      {names?.name && <h3 className="subheading mt-0">{names.name}</h3>}
      {names?.title && <p className="note">{names.title}</p>}
      <p className="lead-text">
        {lead}
        {group.result.about.length > 0 &&
          ` ${t("group.about", { topics: list.format(group.result.about) })}`}
      </p>
      {single?.hasVideo && (
        <p>
          {/* A new tab, so the tour stays where it is. */}
          <Internal
            href={hearingHref(single.id)}
            target="_blank"
            rel="noreferrer"
          >
            {t("group.watch")}
          </Internal>
          {". "}
          {t("group.watchOpens")}
        </p>
      )}
      {orders.length > 1 && (
        <Form.Group as="fieldset" className="mb-3">
          <Form.Label as="legend" className="h6">
            {t("bill.search.order")}
          </Form.Label>
          {orders.map(key => (
            <Form.Check
              key={key}
              inline
              type="radio"
              name={`${fieldId}-order`}
              id={`${fieldId}-order-${key}`}
              label={t(`bill.search.${key}`)}
              checked={order === key}
              onChange={() => setOrder(key)}
            />
          ))}
        </Form.Group>
      )}
      {transcripts.loading && (
        <Form.Text as="p" role="status">
          {t("group.reading")}
        </Form.Text>
      )}
      <ChoiceList>
        {sorted.slice(0, shown).map(bill => (
          <li key={bill.number}>
            <BillChoice
              bill={bill}
              mentions={named[bill.number]}
              yours={yoursFor(bill.number)}
              onChoose={onChoose}
            />
          </li>
        ))}
      </ChoiceList>
      {sorted.length > shown && (
        <p className="note">
          <Button
            variant="link"
            className="p-0"
            onClick={() => setShown(shown + CHOICES)}
          >
            {t("group.more", { count: sorted.length - shown })}
          </Button>
        </p>
      )}
      <p className="note">{t("group.note")}</p>
      {back}
    </div>
  )
}
