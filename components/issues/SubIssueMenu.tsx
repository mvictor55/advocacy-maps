import { useTranslation } from "next-i18next"
import { useState } from "react"
import { Internal } from "../links"
import { issueHref, PartId, partHref } from "./address"
import { Items, Label, Nav, Toggle } from "./HearingMenu"
import { listParts, SubIssueMenuRead } from "./subIssues"
import { usePartName } from "./usePartName"

/**
 * An issue's sub-issues, beside the proposals of one of them: the way to
 * the others and back to the whole issue. On a phone it is folded over the
 * list, since the reader has picked a sub-issue by then. The issue's own page
 * has them open (IssueParts.tsx).
 */
export function SubIssueMenu({
  court,
  issueKey,
  menu,
  current
}: {
  court: number
  issueKey: string
  menu: SubIssueMenuRead
  /** The sub-issue whose page this is. */
  current: PartId
}) {
  const { t } = useTranslation("issues")
  const [open, setOpen] = useState(false)
  const partName = usePartName()
  const parts = listParts(menu)
  return (
    <Nav aria-label={t("sub_issue.menu.title")}>
      <Toggle
        type="button"
        aria-expanded={open}
        aria-controls="sub-issue-menu"
        onClick={() => setOpen(!open)}
      >
        {t("sub_issue.menu.toggle", {
          count: parts.filter(({ part }) => part !== null).length
        })}
      </Toggle>
      <Items id="sub-issue-menu" data-open={open}>
        <ul>
          <li>
            <Internal href={issueHref(court, issueKey)}>
              {t("menu.all")}
            </Internal>
          </li>
        </ul>
        <Label>{t("sub_issue.menu.title")}</Label>
        <ul>
          {parts.map(({ part, name, count }) => (
            <li key={String(part)}>
              <Internal
                href={partHref(court, issueKey, part)}
                aria-current={part === current ? "page" : undefined}
              >
                <b>{partName(issueKey, part, name)}</b>
                <span>
                  {count > 0
                    ? t("sub_issue.count", { count })
                    : t("sub_issue.none")}
                </span>
              </Internal>
            </li>
          ))}
        </ul>
        {menu.related.length > 0 && (
          <>
            <Label>{t("sub_issue.menu.related")}</Label>
            <ul>
              {menu.related.map(({ id, issue, name }) => (
                <li key={id}>
                  <Internal href={partHref(court, issue, id)}>
                    <b>{name}</b>
                    <span>{t(`catalog.issues.${issue}`)}</span>
                  </Internal>
                </li>
              ))}
            </ul>
          </>
        )}
      </Items>
    </Nav>
  )
}
