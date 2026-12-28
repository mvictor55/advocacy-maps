import { useTranslation } from "next-i18next"
import { Internal } from "../links"
import { issueHref } from "./catalog"
import {
  Hint,
  Items,
  Label,
  MenuOpen,
  Nav,
  Toggle,
  useMenuOpen
} from "./HearingMenu"
import { sessionOver } from "./session"
import { SubIssueMenuRead, subIssueHref } from "./subIssues"

/**
 * The sub-issues under an issue, beside its list of proposals: what the
 * hearings are beside it in a session that goes by those (HearingMenu.tsx).
 * One with no bills yet is listed all the same, since it can be followed.
 */
export function SubIssueMenu({
  court,
  issueKey,
  menu,
  current,
  opened
}: {
  court: number
  issueKey: string
  menu: SubIssueMenuRead
  /** The sub-issue whose page this is; none on the issue's own page. */
  current?: number
  /** Given where the page opens the menu from outside it too. */
  opened?: MenuOpen
}) {
  const { t } = useTranslation("issues")
  const own = useMenuOpen()
  const { open, setOpen, toggle } = opened ?? own
  const { entries, related, unsorted } = menu
  if (entries.length === 0 && related.length === 0) return null
  return (
    <Nav aria-label={t("sub_issue.menu.label")}>
      <Toggle
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="sub-issue-menu"
        onClick={() => setOpen(!open)}
      >
        {t("sub_issue.menu.toggle", { count: entries.length })}
      </Toggle>
      <Items id="sub-issue-menu" data-open={open}>
        <ul>
          <li>
            <Internal
              href={issueHref(court, issueKey)}
              aria-current={current === undefined ? "page" : undefined}
            >
              {t("menu.all")}
            </Internal>
          </li>
        </ul>
        {entries.length > 0 && (
          <>
            <Label>{t("sub_issue.menu.title")}</Label>
            {current === undefined && !sessionOver(court) && (
              <Hint>{t("sub_issue.menu.follow")}</Hint>
            )}
            <ul>
              {entries.map(entry => (
                <li key={entry.id}>
                  <Internal
                    href={subIssueHref(court, entry)}
                    aria-current={entry.id === current ? "page" : undefined}
                  >
                    <b>{entry.name}</b>
                    <span>
                      {entry.count > 0
                        ? t("sub_issue.count", { count: entry.count })
                        : t("sub_issue.none")}
                    </span>
                  </Internal>
                </li>
              ))}
            </ul>
          </>
        )}
        {unsorted > 0 && (
          <Hint className="pt-2">
            {t("sub_issue.menu.unsorted", { count: unsorted })}
          </Hint>
        )}
        {related.length > 0 && (
          <>
            <Label>{t("sub_issue.menu.related")}</Label>
            <ul>
              {related.map(entry => (
                <li key={entry.id}>
                  <Internal href={subIssueHref(court, entry)}>
                    <b>{entry.name}</b>
                    <span>{t(`catalog.issues.${entry.issue}`)}</span>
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
