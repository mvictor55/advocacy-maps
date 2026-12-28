import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { OTHER_PART } from "../../functions/src/shared"
import { timeZone } from "../db/events"
import { Internal } from "../links"
import { issueHref, PartId, partHref } from "./address"
import {
  Hint,
  Items,
  Label,
  MenuOpen,
  Nav,
  Toggle,
  useMenuOpen
} from "./HearingMenu"
import { formatDate } from "./IssueDetails"
import { sessionOver } from "./session"
import type { SubIssueMenuRead } from "./subIssues"
import { usePartName } from "./usePartName"

/**
 * The parts of an issue that goes by sub-issues, beside its list of
 * proposals: what the hearings are beside it in one that goes by those
 * (HearingMenu.tsx). They are in the order of their own list, whatever each
 * holds. One with no bills yet is listed all the same, since it can be
 * followed.
 *
 * Last come the bills that fit none, and those not sorted yet, where there
 * are any. Neither can be followed.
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
  /** The part whose page this is; none on the issue's own page. */
  current?: PartId
  /** Given where the page opens the menu from outside it too. */
  opened?: MenuOpen
}) {
  const { t, i18n } = useTranslation("issues")
  const own = useMenuOpen()
  const { open, setOpen, toggle } = opened ?? own
  const partName = usePartName()
  const { entries, other, unsorted, related } = menu
  if (entries.length === 0 && related.length === 0) return null
  const parts: { part: PartId; name: string; count: number }[] = [
    ...entries.map(({ id, name, count }) => ({ part: id, name, count })),
    ...(other > 0
      ? [
          {
            part: OTHER_PART,
            name: partName(issueKey, OTHER_PART),
            count: other
          }
        ]
      : []),
    ...(unsorted
      ? [{ part: null, name: partName(issueKey, null), count: unsorted }]
      : [])
  ]
  return (
    <Nav aria-label={t("sub_issue.menu.title")}>
      <Toggle
        ref={toggle}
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
            <Internal
              href={issueHref(court, issueKey)}
              aria-current={current === undefined ? "page" : undefined}
            >
              {t("menu.all")}
            </Internal>
          </li>
        </ul>
        {parts.length > 0 && (
          <>
            <Label>{t("sub_issue.menu.title")}</Label>
            {current === undefined &&
              entries.length > 0 &&
              !sessionOver(court) && <Hint>{t("sub_issue.menu.follow")}</Hint>}
            <ul>
              {parts.map(({ part, name, count }) => (
                <li key={String(part)}>
                  <Internal
                    href={partHref(court, issueKey, part)}
                    aria-current={part === current ? "page" : undefined}
                  >
                    <b>{name}</b>
                    <span>
                      {count > 0
                        ? t("sub_issue.count", { count })
                        : t("sub_issue.none")}
                    </span>
                  </Internal>
                </li>
              ))}
            </ul>
          </>
        )}
        {related.length > 0 && (
          <>
            <Label>{t("sub_issue.menu.related")}</Label>
            <ul>
              {related.map(({ href, issue, name, startsAt }) => (
                <li key={href}>
                  <Internal href={href}>
                    <b>{name}</b>
                    <span>
                      {[
                        t(`catalog.issues.${issue}`),
                        startsAt &&
                          formatDate(
                            DateTime.fromMillis(startsAt, { zone: timeZone }),
                            i18n.language,
                            DateTime.DATE_MED
                          )
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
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
