import { useTranslation } from "next-i18next"
import Link from "next/link"
import { useRouter } from "next/router"
import { FormEvent, useState } from "react"
import styled from "styled-components"

import { Button, Form } from "../bootstrap"
import { byNumberDesc } from "./data/byNumberDesc"

import { formatBillId } from "components/formatting"
import { BetaTag } from "components/shared/CommonComponents"

const Panel = styled.section`
  background: #f0f4ff;
  border: 1px solid #b8c0c9;
  border-radius: 5px;
  margin-top: 10px;
  padding: 14px 16px;

  h2 {
    font-size: 14px;
    font-weight: 700;
    color: #0b0a3e;
    margin: 0;
  }

  .only-you {
    font-size: 12px;
    color: #495057;
    margin: 2px 0 12px;
  }
`

const Tools = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 10px;
`

const Tool = styled.div`
  background: #fff;
  border: 1px solid var(--maple-card-outline, #b8c0c9);
  border-radius: 5px;
  padding: 12px 14px;

  h3 {
    font-size: 14px;
    font-weight: 700;
    color: #0b0a3e;
    margin: 0 0 4px;
  }

  p {
    font-size: 13px;
    color: #495057;
    margin: 0 0 10px;
  }

  .recent {
    font-size: 13px;
    margin: 10px 0 0;
  }
`

/** "h.1234" or "S 56" as the bill's id, or `undefined` if it isn't one. */
export function parseBillNumber(input: string): string | undefined {
  const id = input.replace(/[\s.]/g, "").toUpperCase()
  return /^[HS]D?\d+$/.test(id) ? id : undefined
}

/**
 * The legislator's way in to Ask MAPLE and the research brief, shown on
 * their own claimed page and to nobody else. It links to the two tools; who
 * may use them is decided where they live.
 */
export function LegislatorTools({
  court,
  sponsoredBills = [],
  askMaple,
  brief
}: {
  court: number
  sponsoredBills?: string[]
  /** Whether Ask MAPLE is switched on (the `askMaple` flag). */
  askMaple: boolean
  /** Whether the research brief is switched on (`legislatorBrief`). */
  brief: boolean
}) {
  const { t } = useTranslation("legislators")
  const router = useRouter()
  const [billNumber, setBillNumber] = useState("")
  const [invalid, setInvalid] = useState(false)

  if (!askMaple && !brief) return null

  const recent = [...sponsoredBills].sort(byNumberDesc).slice(0, 3)
  const openBrief = (event: FormEvent) => {
    event.preventDefault()
    const id = parseBillNumber(billNumber)
    setInvalid(!id)
    if (id) void router.push(`/brief/${court}/${id}`)
  }

  return (
    <Panel aria-labelledby="legislator-tools">
      <h2 id="legislator-tools">{t("tools.title")}</h2>
      <p className="only-you">{t("tools.onlyYou")}</p>
      <Tools>
        {askMaple && (
          <Tool>
            <h3>
              {t("tools.askMaple.title")}
              <BetaTag>{t("tools.beta")}</BetaTag>
            </h3>
            <p>{t("tools.askMaple.body")}</p>
            <Link href="/chat" className="btn btn-sm btn-primary">
              {t("tools.askMaple.open")}
            </Link>
          </Tool>
        )}
        {brief && (
          <Tool>
            <h3>
              {t("tools.brief.title")}
              <BetaTag>{t("tools.beta")}</BetaTag>
            </h3>
            <p>{t("tools.brief.body")}</p>
            <Form onSubmit={openBrief} noValidate className="d-flex gap-2">
              <Form.Group
                controlId="legislator-tools-bill"
                className="flex-grow-1"
              >
                <Form.Label visuallyHidden>
                  {t("tools.brief.billNumber")}
                </Form.Label>
                <Form.Control
                  size="sm"
                  value={billNumber}
                  onChange={e => setBillNumber(e.target.value)}
                  placeholder={t("tools.brief.placeholder")}
                  isInvalid={invalid}
                />
                <Form.Control.Feedback type="invalid">
                  {t("tools.brief.invalid")}
                </Form.Control.Feedback>
              </Form.Group>
              <div>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  className="text-nowrap"
                >
                  {t("tools.brief.open")}
                </Button>
              </div>
            </Form>
            {recent.length > 0 && (
              <p className="recent">
                {t("tools.brief.yourBills")}{" "}
                {recent.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ", "}
                    <Link href={`/brief/${court}/${id}`}>
                      {formatBillId(id)}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </Tool>
        )}
      </Tools>
    </Panel>
  )
}

/** The way in to My office (components/myOffice), on the page it is for. */
export function MyOfficeLink() {
  const { t } = useTranslation("legislators")
  return (
    <Panel
      aria-labelledby="my-office"
      className="d-flex flex-wrap align-items-center gap-2"
    >
      <div className="flex-grow-1">
        <h2 id="my-office">{t("office.title")}</h2>
        <p className="only-you mb-0">{t("office.body")}</p>
      </div>
      <Link href="/my-office" className="btn btn-sm btn-primary">
        {t("office.open")}
      </Link>
    </Panel>
  )
}
