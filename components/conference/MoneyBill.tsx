import { useState } from "react"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { formatBillId } from "../formatting"
import { brand, ink, line, wash } from "./input/tokens"
import { CardTitle, CommitteeCard, MOBILE_LAYOUT } from "./styles"
import type {
  MoneyBillLineItem,
  MoneyBillPolicyRow,
  MoneyBillStatus,
  MoneyBillView
} from "./types"

/** What Weigh In was pressed on: a line item, or a change in law. */
export type WeighInTarget =
  | { kind: "money"; item: MoneyBillLineItem }
  | { kind: "policy"; row: MoneyBillPolicyRow }

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`

/** Where a line item stands between the two versions. */
export const lineItemStatus = ({
  house,
  senate
}: Pick<MoneyBillLineItem, "house" | "senate">): MoneyBillStatus =>
  house === null
    ? "senateOnly"
    : senate === null
    ? "houseOnly"
    : house === senate
    ? "same"
    : "differs"

const Frame = styled(CommitteeCard)`
  min-width: 0;
  padding: 24px 32px 32px;

  @media ${MOBILE_LAYOUT} {
    && {
      padding: 20px 16px 24px;
    }
  }
`

const Intro = styled.p`
  margin: -0.5rem 0 1rem;
  color: ${ink.midheavy};
`

/** Wide enough for its table from md up, scrolling sideways in a narrow
 * column; on a phone the table stacks instead (Table). */
const Scroll = styled.div`
  max-width: calc(100% + 16px);
  overflow-x: auto;
  margin: 0 -8px 1.5rem;
  &:last-child {
    margin-bottom: 0;
  }

  @media ${MOBILE_LAYOUT} {
    max-width: none;
    overflow-x: visible;
    margin: 0 0 1.5rem;
  }
`

const Table = styled.table`
  width: 100%;
  min-width: 640px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.875rem;

  th,
  td {
    padding: 10px 8px;
    border-bottom: 1px solid ${line.default};
    text-align: left;
    vertical-align: top;
  }
  thead th {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${ink.mid};
  }
  tbody th {
    font-weight: 400;
    white-space: nowrap;
  }
  tfoot th,
  tfoot td {
    border-bottom: none;
    font-weight: 700;
    color: ${ink.strong};
  }

  /* On a phone each row is a card: its cells one under another, the House
     and Senate cells (data-label) side by side, each under its name. */
  @media ${MOBILE_LAYOUT} {
    min-width: 0;

    thead {
      display: none;
    }
    tbody,
    tfoot {
      display: block;
    }
    tr {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
      padding: 14px 0;
      border-bottom: 1px solid ${line.default};
    }
    tfoot tr {
      border-bottom: none;
    }
    th,
    td {
      display: block;
      grid-column: 1 / -1;
      padding: 0;
      border-bottom: none;
    }
    td[data-label] {
      grid-column: auto;
    }
    td[data-label]::before {
      content: attr(data-label);
      display: block;
      font-size: 0.6875rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: ${ink.mid};
    }
    td:empty {
      display: none;
    }
  }
`

const Num = styled.td`
  && {
    text-align: right;
  }
  @media ${MOBILE_LAYOUT} {
    && {
      text-align: left;
    }
  }
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`

const Absent = styled(Num)`
  color: ${ink.muted};
`

const RowNote = styled.div`
  margin-top: 2px;
  font-size: 0.75rem;
  color: ${ink.mid};
`

const Cite = styled.span`
  color: ${ink.mid};
`

const Status = styled.span<{ $s: MoneyBillStatus }>`
  display: inline-block;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  white-space: nowrap;
  background: ${({ $s }) =>
    $s === "same" ? "#e8f6ea" : $s === "differs" ? "#e8efff" : "#f1f5f9"};
  color: ${({ $s }) =>
    $s === "same" ? "#1d5d2d" : $s === "differs" ? "#1d3f8a" : "#475569"};
`

const Gap = styled.span`
  color: #1d3f8a;
  white-space: nowrap;
`

const WeighInButton = styled.button`
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 700;
  white-space: nowrap;
  color: ${brand.fill};
  background: #fff;
  border: 1px solid ${brand.fill};
  border-radius: 8px;
  padding: 4px 10px;
  &:hover {
    background: ${wash.default};
  }
`

const Muted = styled.span`
  font-size: 0.8125rem;
  color: ${ink.mid};
`

const Callout = styled.div`
  margin-bottom: 1.5rem;
  padding: 16px 20px;
  border-radius: 12px;
  background: #dfe3f5;
  color: ${ink.strong};
`

const CalloutTitle = styled.h3`
  margin: 0 0 0.375rem;
  font-size: 1rem;
  font-weight: 700;
`

const SubTitle = styled.h3`
  margin: 0 0 0.5rem;
  font-size: 1.0625rem;
  font-weight: 700;
  color: ${ink.strong};
`

const GroupNote = styled.p`
  margin: -0.25rem 0 0.75rem;
  font-size: 0.8125rem;
  color: ${ink.mid};
`

function StatusChip({ status }: { status: MoneyBillStatus }) {
  const { t } = useTranslation("conferences")
  return <Status $s={status}>{t(`money_bill.status.${status}`)}</Status>
}

/** Every line item side by side, the earmarks under them, and how an earlier
 * conference settled its line items. */
export function MoneyBillMoney({
  bill,
  onWeighIn
}: {
  bill: MoneyBillView
  onWeighIn: (target: WeighInTarget) => void
}) {
  const { t } = useTranslation("conferences")
  const total = (side: "house" | "senate") =>
    bill.lineItems.reduce((sum, i) => sum + (i[side] ?? 0), 0)
  const house = total("house")
  const senate = total("senate")
  const example = bill.settledExample
  return (
    <Frame>
      <CardTitle>{t("money_bill.money_title")}</CardTitle>
      <Intro>{t("money_bill.money_intro")}</Intro>
      {example && (
        <Callout>
          <CalloutTitle>{t("money_bill.settled_title")}</CalloutTitle>
          {t("money_bill.settled_body", {
            report: formatBillId(example.report),
            date: new Date(`${example.filed}T12:00:00`).toLocaleDateString(
              "en-US",
              { month: "long", day: "numeric", year: "numeric" }
            ),
            neither: example.neitherAmount,
            disputed: example.disputed,
            combined: example.earmarkAccountsCombined,
            accounts: example.earmarkAccounts,
            changed: example.sameAmountChanged,
            same: example.sameAmount
          })}
        </Callout>
      )}
      <Scroll>
        <Table>
          <thead>
            <tr>
              <th scope="col" style={{ width: "12%" }}>
                {t("money_bill.col_line_item")}
              </th>
              <th scope="col" style={{ width: "36%" }}>
                {t("money_bill.col_funds")}
              </th>
              <th scope="col" style={{ width: "14%", textAlign: "right" }}>
                {t("house")}
              </th>
              <th scope="col" style={{ width: "14%", textAlign: "right" }}>
                {t("senate")}
              </th>
              <th scope="col" style={{ width: "14%" }}>
                {t("money_bill.col_difference")}
              </th>
              <th scope="col" style={{ width: "10%" }}>
                <span className="visually-hidden">
                  {t("money_bill.weigh_in")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {bill.lineItems.map(item => {
              const status = lineItemStatus(item)
              return (
                <tr key={item.id}>
                  <th scope="row">{item.id}</th>
                  <td>
                    {item.title}
                    {item.note && <RowNote>{item.note}</RowNote>}
                  </td>
                  {item.house === null ? (
                    <Absent data-label={t("house")}>
                      {t("money_bill.none")}
                    </Absent>
                  ) : (
                    <Num data-label={t("house")}>{dollars(item.house)}</Num>
                  )}
                  {item.senate === null ? (
                    <Absent data-label={t("senate")}>
                      {t("money_bill.none")}
                    </Absent>
                  ) : (
                    <Num data-label={t("senate")}>{dollars(item.senate)}</Num>
                  )}
                  <td>
                    {status === "differs" &&
                    item.house !== null &&
                    item.senate !== null ? (
                      <Gap>
                        {t("money_bill.more_in", {
                          chamber: t(
                            item.senate > item.house ? "senate" : "house"
                          ),
                          amount: dollars(Math.abs(item.senate - item.house))
                        })}
                      </Gap>
                    ) : (
                      <StatusChip status={status} />
                    )}
                  </td>
                  <td>
                    <WeighInButton
                      type="button"
                      onClick={() => onWeighIn({ kind: "money", item })}
                      aria-label={t("money_bill.weigh_in_on", {
                        name: item.id
                      })}
                    >
                      {t("money_bill.weigh_in")}
                    </WeighInButton>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t("money_bill.total")}</th>
              <td>
                {t("money_bill.total_items", { count: bill.lineItems.length })}
              </td>
              <Num data-label={t("house")}>{dollars(house)}</Num>
              <Num data-label={t("senate")}>{dollars(senate)}</Num>
              <td>
                {house !== senate &&
                  t("money_bill.more_in", {
                    chamber: t(senate > house ? "senate" : "house"),
                    amount: dollars(Math.abs(senate - house))
                  })}
              </td>
              <td />
            </tr>
          </tfoot>
        </Table>
      </Scroll>
      {bill.earmarks && (
        <>
          <SubTitle>
            {t("money_bill.earmarks_title", {
              lineItem: bill.earmarks.lineItem
            })}
          </SubTitle>
          <GroupNote>
            {t("money_bill.earmarks_intro", {
              count: bill.earmarks.rows.length
            })}
          </GroupNote>
          <Scroll>
            <Table>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "24%" }}>
                    {t("money_bill.col_recipient")}
                  </th>
                  <th scope="col" style={{ width: "36%" }}>
                    {t("money_bill.col_project")}
                  </th>
                  <th scope="col" style={{ width: "14%", textAlign: "right" }}>
                    {t("house")}
                  </th>
                  <th scope="col" style={{ width: "14%", textAlign: "right" }}>
                    {t("senate")}
                  </th>
                  <th scope="col" style={{ width: "12%" }}>
                    {t("money_bill.col_status")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {bill.earmarks.rows.map(e => (
                  <tr key={`${e.recipient} ${e.project}`}>
                    <th scope="row" style={{ whiteSpace: "normal" }}>
                      {e.recipient}
                    </th>
                    <td>{e.project}</td>
                    {e.house === null ? (
                      <Absent data-label={t("house")}>
                        {t("money_bill.none")}
                      </Absent>
                    ) : (
                      <Num data-label={t("house")}>{dollars(e.house)}</Num>
                    )}
                    {e.senate === null ? (
                      <Absent data-label={t("senate")}>
                        {t("money_bill.none")}
                      </Absent>
                    ) : (
                      <Num data-label={t("senate")}>{dollars(e.senate)}</Num>
                    )}
                    <td>
                      <StatusChip status={lineItemStatus(e)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Scroll>
        </>
      )}
    </Frame>
  )
}

/** Every change in law, grouped by the chapter it amends. */
export function MoneyBillPolicy({
  bill,
  onWeighIn
}: {
  bill: MoneyBillView
  onWeighIn: (target: WeighInTarget) => void
}) {
  const { t } = useTranslation("conferences")
  const rows = bill.policyGroups.reduce((n, g) => n + g.rows.length, 0)
  return (
    <Frame>
      <CardTitle>{t("money_bill.policy_title")}</CardTitle>
      <Intro>
        {t("money_bill.policy_intro")}{" "}
        {bill.sample && t("money_bill.policy_sample", { count: rows })}
      </Intro>
      {bill.policyGroups.map(group => (
        <div key={group.heading}>
          <SubTitle>{group.heading}</SubTitle>
          {group.note && <GroupNote>{group.note}</GroupNote>}
          <Scroll>
            <Table>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "50%" }}>
                    {t("money_bill.col_change")}
                  </th>
                  <th scope="col" style={{ width: "12%" }}>
                    {t("house")}
                  </th>
                  <th scope="col" style={{ width: "13%" }}>
                    {t("senate")}
                  </th>
                  <th scope="col" style={{ width: "13%" }}>
                    {t("money_bill.col_status")}
                  </th>
                  <th scope="col" style={{ width: "12%" }}>
                    <span className="visually-hidden">
                      {t("money_bill.weigh_in")}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map(row => (
                  <tr key={row.id}>
                    <td>
                      {row.title} <Cite>({row.cite})</Cite>
                    </td>
                    <td data-label={t("house")}>
                      {row.house ?? t("money_bill.none")}
                    </td>
                    <td data-label={t("senate")}>
                      {row.senate ?? t("money_bill.none")}
                    </td>
                    <td>
                      <StatusChip status={row.status} />
                    </td>
                    <td>
                      {row.status === "same" ? (
                        <Muted>{t("money_bill.agreed")}</Muted>
                      ) : (
                        <WeighInButton
                          type="button"
                          onClick={() => onWeighIn({ kind: "policy", row })}
                          aria-label={t("money_bill.weigh_in_on", {
                            name: row.title
                          })}
                        >
                          {t("money_bill.weigh_in")}
                        </WeighInButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Scroll>
        </div>
      ))}
    </Frame>
  )
}

/** Inset as the panel's header is, since the panel leaves its form to inset
 * itself. */
const Form = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 12px 18px 24px;
  font-family: var(--maple-font-body);
`

const Meta = styled.div`
  font-size: 0.8125rem;
  color: ${ink.mid};
`

const RowTitle = styled.h3`
  margin: 2px 0 0;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.35;
  color: ${ink.strong};
`

const Options = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: none;

  legend {
    margin-bottom: 8px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${ink.mid};
  }
`

const Option = styled.label<{ $on: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid ${line.default};
  border-radius: 8px;
  cursor: pointer;
  background: ${({ $on }) => ($on ? wash.default : "#fff")};

  input {
    width: 18px;
    height: 18px;
    margin: 0;
    flex: none;
    accent-color: ${brand.fill};
  }
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${ink.mid};
  }
  input,
  textarea {
    font: inherit;
    padding: 10px 12px;
    border: 1px solid ${line.strong};
    border-radius: 8px;
  }
`

const Help = styled.div`
  font-size: 0.8125rem;
  color: ${ink.mid};
`

const PreviewNote = styled.p`
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #e8efff;
  color: #1d3f8a;
  font-size: 0.875rem;
`

/** What the reader could say about one row, for the side panel. Row-level
 * input isn't saved yet: the form shows how it would work. */
export function WeighInForm({ target }: { target: WeighInTarget }) {
  const { t } = useTranslation("conferences")
  const [picked, setPicked] = useState<number>()
  const none = t("money_bill.none")

  let heading: string
  let meta: string
  let legend: string
  let options: string[]
  let otherAmount = -1
  if (target.kind === "money") {
    const { item } = target
    heading = item.title
    meta = t("money_bill.panel_versions", {
      house: item.house === null ? none : dollars(item.house),
      senate: item.senate === null ? none : dollars(item.senate)
    })
    legend = t("money_bill.ask_amount")
    const status = lineItemStatus(item)
    const other = t("money_bill.opt_other_amount")
    if (status === "same" && item.house !== null) {
      options = [
        t("money_bill.opt_keep", { amount: dollars(item.house) }),
        other
      ]
    } else if (
      status === "differs" &&
      item.house !== null &&
      item.senate !== null
    ) {
      options = [
        t("money_bill.opt_chamber_amount", {
          chamber: t("house"),
          amount: dollars(item.house)
        }),
        t("money_bill.opt_chamber_amount", {
          chamber: t("senate"),
          amount: dollars(item.senate)
        }),
        other
      ]
    } else {
      const amount = item.house ?? item.senate ?? 0
      options = [
        t("money_bill.opt_chamber_amount", {
          chamber: t(item.house !== null ? "house" : "senate"),
          amount: dollars(amount)
        }),
        other,
        t("money_bill.opt_leave_out")
      ]
    }
    otherAmount = options.indexOf(other)
  } else {
    const { row } = target
    heading = row.title
    meta = t("money_bill.panel_versions", {
      house: row.house ?? none,
      senate: row.senate ?? none
    })
    legend = t("money_bill.ask_position")
    options =
      row.status === "differs"
        ? [
            t("money_bill.opt_favor", { chamber: t("house") }),
            t("money_bill.opt_favor", { chamber: t("senate") }),
            t("money_bill.opt_something_else")
          ]
        : [t("money_bill.opt_include"), t("money_bill.opt_leave_out")]
  }

  return (
    <Form>
      <PreviewNote>{t("money_bill.preview")}</PreviewNote>
      <div>
        {target.kind === "money" && (
          <Meta>{t("money_bill.panel_line_item", { id: target.item.id })}</Meta>
        )}
        <RowTitle>{heading}</RowTitle>
        <Meta>{meta}</Meta>
      </div>
      <Options>
        <legend>{legend}</legend>
        {options.map((label, i) => (
          <Option key={label} $on={picked === i}>
            <input
              type="radio"
              name="weigh-in"
              checked={picked === i}
              onChange={() => setPicked(i)}
            />
            <span>{label}</span>
          </Option>
        ))}
      </Options>
      {picked !== undefined && picked === otherAmount && (
        <Field>
          <label htmlFor="weigh-in-amount">{t("money_bill.your_amount")}</label>
          <input id="weigh-in-amount" type="text" inputMode="numeric" />
          <Help>{t("money_bill.your_amount_help")}</Help>
        </Field>
      )}
      <Field>
        <label htmlFor="weigh-in-why">{t("money_bill.why")}</label>
        <textarea id="weigh-in-why" rows={4} />
      </Field>
    </Form>
  )
}
