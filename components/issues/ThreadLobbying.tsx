import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import { DottedInternal } from "../conference/styles"
import type { LobbyingFiling } from "functions/src/lobbying/types"
import { fetchFilingsForBill } from "../db/lobbying"
import { formatBillId } from "../formatting"
import { normalizePosition } from "../lobbying/activity"
import { Line, Section, SectionTitle } from "./IssueDetails"
import { Method } from "./parts"

/** What the filings on one bill number add up to. */
export type LobbyingTally = {
  bill: string
  filings: number
  /** Distinct clients the filings were made for. */
  clients: number
  support: number
  oppose: number
  neutral: number
  /** Filings that gave no position. */
  none: number
}

export function tallyOf(
  bill: string,
  filings: LobbyingFiling[]
): LobbyingTally {
  const tally = { support: 0, oppose: 0, neutral: 0, none: 0 }
  for (const filing of filings) tally[normalizePosition(filing.position)] += 1
  return {
    bill,
    filings: filings.length,
    clients: new Set(filings.map(f => f.clientNameNorm || f.clientName)).size,
    ...tally
  }
}

/**
 * Lobbying on a thread: the disclosures that name any of its bill numbers,
 * counted for each number (the Lobbying Explorer has the filings
 * themselves). A lobbyist reports work on a bill by its number, so a
 * proposal's lobbying is spread over the numbers it has had; here they are
 * side by side.
 *
 * Read in the browser, as the bill page's lobbying card reads its own.
 */
export function ThreadLobbying({
  court,
  ids
}: {
  court: number
  ids: string[]
}) {
  const { t } = useTranslation("issues")
  const [tallies, setTallies] = useState<LobbyingTally[] | "unread" | null>(
    null
  )
  const key = ids.join(",")
  useEffect(() => {
    let current = true
    setTallies(null)
    Promise.all(
      key
        .split(",")
        .filter(Boolean)
        .map(async id => tallyOf(id, await fetchFilingsForBill(court, id)))
    )
      .then(read => current && setTallies(read))
      .catch(() => current && setTallies("unread"))
    return () => {
      current = false
    }
  }, [court, key])

  const named = Array.isArray(tallies) ? tallies.filter(x => x.filings > 0) : []
  return (
    <Section id="lobbying" aria-labelledby="lobbying-title">
      <SectionTitle id="lobbying-title">
        {t("thread.lobbying.title")}
      </SectionTitle>
      {tallies === null ? (
        <Line>{t("thread.lobbying.reading")}</Line>
      ) : tallies === "unread" ? (
        <Line>{t("thread.lobbying.unread")}</Line>
      ) : named.length === 0 ? (
        <Line>{t("thread.lobbying.none")}</Line>
      ) : (
        <>
          <ul className="list-unstyled mt-3 mb-0">
            {named.map(tally => (
              <li key={tally.bill} className="mb-3">
                <strong>
                  {t("thread.lobbying.count", {
                    bill: formatBillId(tally.bill),
                    count: tally.filings,
                    clients: tally.clients
                  })}
                </strong>
                <Line>
                  {t("thread.lobbying.positions", {
                    support: tally.support,
                    oppose: tally.oppose,
                    neutral: tally.neutral,
                    none: tally.none
                  })}{" "}
                  <DottedInternal
                    href={`/lobbying/bills/${court}/${tally.bill}`}
                  >
                    {t("thread.lobbying.open", {
                      bill: formatBillId(tally.bill)
                    })}
                  </DottedInternal>
                </Line>
              </li>
            ))}
          </ul>
          <Method>{t("thread.lobbying.lead")}</Method>
        </>
      )}
    </Section>
  )
}
