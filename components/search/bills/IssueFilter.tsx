import { faMinus, faPlus } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useTranslation } from "next-i18next"
import { useEffect, useId, useRef, useState } from "react"
import styled from "styled-components"
import { NO_ISSUE } from "functions/src/shared"
import { sessionYears } from "../../issues/session"
import { MultiselectHierarchicalMenu } from "../HierarchicalMenuWidget"
import { FilterLabel, FilterSection } from "../useRefinements"
import {
  useFiltersShown,
  useIssueNames,
  useIssueValues
} from "./IssueFilterContext"
import { Choice, chosenUnder, issueTree, press } from "./issueTree"

/** Which sessions a filter covers, where the search has some that it does
 * not. */
const Covers = styled.p`
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--maple-text-muted);
  margin-bottom: var(--maple-space-sm);
`

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  & & {
    padding-left: 0.625rem;
  }
`

const Tree = styled.div`
  /* Beside the results the list scrolls in place, as the filters under it
     do. In a phone's panel the panel scrolls. */
  @media (min-width: 992px) {
    max-height: 26rem;
    overflow-y: auto;
    padding-right: var(--maple-space-sm);
  }
`

const Row = styled.div`
  display: flex;
  align-items: center;
  min-height: 2.25rem;
  font-size: 0.9rem;
  line-height: 1.25;
  border-bottom: dashed 1px var(--maple-surface-border);

  @media (max-width: 991.98px) {
    min-height: 2.75rem;
  }

  label {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--maple-space-sm);
    min-width: 0;
    padding-block: 0.25rem;
    cursor: pointer;
  }
  input {
    flex: none;
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: var(--bs-blue);
    cursor: pointer;
  }
  input:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  input:checked + .name {
    font-weight: bold;
  }
`

/** As wide as the button, where there is none. */
const Spacer = styled.span`
  flex: none;
  width: 1.75rem;
`

const Toggle = styled.button`
  flex: none;
  align-self: stretch;
  width: 1.75rem;
  padding: 0;
  font-size: 0.875rem;
  text-align: left;
  color: var(--bs-blue);
  background: none;
  border: 0;

  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
`

const Box = ({
  name,
  count,
  checked,
  some = false,
  onChange
}: {
  name: string
  count: number
  checked: boolean
  /** Something under it is chosen. */
  some?: boolean
  onChange: () => void
}) => {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some && !checked
  }, [some, checked])
  return (
    <label>
      <input ref={ref} type="checkbox" checked={checked} onChange={onChange} />
      <span className="name">{name}</span>
      <span className="ais-RefinementList-count">{count.toLocaleString()}</span>
    </label>
  )
}

const Branch = ({
  choice,
  nameOf,
  onPress
}: {
  choice: Choice
  nameOf: ReturnType<typeof useIssueNames>
  onPress: (value: string) => void
}) => {
  const { t } = useTranslation("search")
  const some = chosenUnder(choice)
  const [open, setOpen] = useState(some)
  const id = useId()
  // One chosen from outside the list (the address, a tag) is shown too.
  useEffect(() => {
    if (some) setOpen(true)
  }, [some])
  const name = nameOf(choice.names)
  return (
    <li>
      <Row>
        {choice.under.length > 0 ? (
          <Toggle
            type="button"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            aria-label={t("issue_filter.under", { name })}
            onClick={() => setOpen(!open)}
          >
            <FontAwesomeIcon icon={open ? faMinus : faPlus} />
          </Toggle>
        ) : (
          <Spacer />
        )}
        <Box
          name={name}
          count={choice.count}
          checked={choice.chosen}
          some={some}
          onChange={() => onPress(choice.value)}
        />
      </Row>
      {open && choice.under.length > 0 && (
        <List id={id}>
          {choice.under.map(c => (
            <Branch
              key={c.value}
              choice={c}
              nameOf={nameOf}
              onPress={onPress}
            />
          ))}
        </List>
      )}
    </li>
  )
}

/** The Issues filter: the topics, the issues under each, and the parts of
 * each issue. Any of them can be chosen, and more than one at a time. */
const Issues = ({ covers }: { covers: string | null }) => {
  const { t } = useTranslation("search")
  const { items, chosen, choose } = useIssueValues()
  const nameOf = useIssueNames()
  const { topics, none } = issueTree(items)
  const onPress = (value: string) => choose(press(chosen, value))
  return (
    <FilterSection>
      <FilterLabel>{t("issue_filter.title")}</FilterLabel>
      {covers && <Covers>{covers}</Covers>}
      <Tree>
        <List>
          {topics.map(topic => (
            <Branch
              key={topic.value}
              choice={topic}
              nameOf={nameOf}
              onPress={onPress}
            />
          ))}
          {none && (
            <li>
              <Row>
                <Spacer />
                <Box
                  name={t("issue_filter.none")}
                  count={none.count}
                  checked={none.chosen}
                  onChange={() => onPress(NO_ISSUE)}
                />
              </Row>
            </li>
          )}
        </List>
      </Tree>
    </FilterSection>
  )
}

/** The filters by subject for the sessions chosen (filtersFor). */
export const SubjectFilters = ({
  topics
}: {
  topics: { attributes: string[] }
}) => {
  const { t } = useTranslation("search")
  const shown = useFiltersShown()
  const both = shown.covered.length > 0 && shown.topics
  return (
    <>
      {shown.covered.length > 0 && (
        <Issues
          covers={
            both
              ? t("issue_filter.covers", {
                  sessions: shown.covered.map(sessionYears).join(", ")
                })
              : null
          }
        />
      )}
      {shown.topics && (
        <FilterSection>
          <FilterLabel>{t("issue_filter.topics")}</FilterLabel>
          {both && <Covers>{t("issue_filter.topics_cover")}</Covers>}
          <MultiselectHierarchicalMenu {...topics} />
        </FilterSection>
      )}
    </>
  )
}
