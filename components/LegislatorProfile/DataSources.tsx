import { useTranslation } from "next-i18next"
import styled from "styled-components"

const Sources = styled.section`
  margin-top: 24px;
  border-top: 1px solid var(--maple-card-outline, #b8c0c9);
  padding-top: 16px;

  h2 {
    font-size: 14px;
    font-weight: 700;
    color: #0b0a3e;
    margin: 0 0 10px;
  }

  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    margin: 0;
    font-size: 12px;
  }

  dt {
    font-weight: 700;
    color: #212529;
  }

  dd {
    margin: 0;
    color: #495057;
    line-height: 1.5;
  }
`

/**
 * Who each kind of information on the page comes from: the public record,
 * MAPLE's users and, on a claimed page, the legislator's office.
 */
export function DataSources({
  claimed,
  title
}: {
  claimed: boolean
  /** "Rep. Lastname" */
  title: string
}) {
  const { t } = useTranslation("legislators")
  return (
    <Sources id="data-sources" aria-labelledby="data-sources-h">
      <h2 id="data-sources-h">{t("record.sources.link")}</h2>
      <dl>
        <div>
          <dt>{t("record.sources.recordTitle")}</dt>
          <dd>{t("record.sources.record")}</dd>
        </div>
        <div>
          <dt>{t("record.sources.usersTitle")}</dt>
          <dd>{t("record.sources.users")}</dd>
        </div>
        {claimed && (
          <div>
            <dt>{t("record.sources.legislatorTitle")}</dt>
            <dd>{t("record.sources.legislator", { title })}</dd>
          </div>
        )}
      </dl>
    </Sources>
  )
}
