import styled from "styled-components"
import { Button, Table } from "react-bootstrap"
import { TabBlock } from "components/LegislatorProfile/LegislatorComponents"
import { tapTarget } from "components/LegislatorProfile/ProfileUi"

export const StyledBillsTab = styled.div``

/* --- Subsection Headers For Containers ---*/
export const StyledSubSectionHeaders = styled.div`
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  /* 5.1 to 1 on the page's grey, where #64748b is 4.4. */
  color: #5b6b82;
  margin: 1.5rem 0 0.75rem 0;
`

/* --- Bills By Topic Card Container --- */
export const StyledBillsByTopic = styled(TabBlock)`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  margin-bottom: 1.5rem;
`

export const StyledBillsByTopicHeader = styled.div`
  padding: 1rem 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #f1f5f9;
`

export const StyledBillsByTopicHeaderTitle = styled.div`
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
`

export const StyledBillsByTopicHeaderSubtitle = styled.div`
  font-size: 0.8125rem;
  color: #64748b;
`

export const StyledTopicRow = styled.div`
  padding: 1.25rem;
  border-bottom: 1px solid #f1f5f9;
`

export const StyledTopicName = styled.div`
  font-size: 0.95rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 0.15rem;

  /* As a link (an issue's name). */
  &[href] {
    ${tapTarget}
  }
`

export const StyledTopicNameBox = styled.div`
  display: flex;
  flex-direction: column;
`

export const StyledNameBoxLink = styled.a`
  font-size: 0.75rem;
  font-weight: 500;
  color: #0f172a;
`

export const StyledTopicMeta = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
`

export const StyledTopicLink = styled.a`
  font-size: 0.8125rem;
  color: #1c39bb;
  text-decoration: none;
  font-weight: 500;
`
export const StyledCountLabel = styled.div`
  font-size: 0.875rem;
  font-weight: 700;
  color: #1c39bb;
  white-space: nowrap;
`
/* --- Subtopic Pill Tags --- */
export const StyledSubtopicContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;

  /* A long name wraps inside its pill, where it used to be cut off. */
  > a {
    max-width: 100%;
    ${tapTarget}
  }

  /* On a phone the pill fills its link's height. */
  @media (max-width: 767.98px) {
    > a > div {
      align-self: stretch;
      display: flex;
      align-items: center;
    }
  }
`
export const StyledSubtopicTag = styled.div`
  display: inline-block;
  background-color: #1c39bb;
  color: #ffffff;
  font-size: 0.8125rem;
  font-weight: 500;
  padding: 0.3rem 0.8rem;
  border-radius: 1rem;
  text-decoration: none;
  overflow-wrap: anywhere;
  &:hover {
    background-color: #152c97;
  }
`

/* --- Tables (Bills & Committee Positions) --- */
export const StyledSubsectionTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  background-color: white;

  /* On a phone each row becomes a short stack, so nothing is cut off. */
  @media (max-width: 575.98px) {
    display: block;

    thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }

    tbody,
    tr {
      display: block;
    }

    tr {
      padding: 0.75rem 0;
      border-bottom: 1px solid #f1f5f9;
    }

    td {
      display: block;
      padding: 0.15rem 0.25rem;
      border-bottom: 0;
    }

    td[data-label]::before {
      content: attr(data-label) ": ";
      font-size: 0.75rem;
      font-weight: 700;
      color: #64748b;
    }
  }
`

export const StyledSubsectionTableColumnHeader = styled.th`
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
`

export const StyledSubsectionTableColumnData = styled.td`
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.9rem;
  color: #334155;
  vertical-align: middle;
`

export const StyledBillId = styled.div`
  font-weight: 700;
  color: #1c39bb;

  a {
    ${tapTarget}
  }
`

export const StyledTitleCell = styled.div`
  color: #475569;
  max-width: 280px;
`

export const StyledBadge = styled.div`
  display: inline-block;
  padding: 0.25rem 0.75rem;
  font-size: 0.785rem;
  font-weight: 600;
  border-radius: 9999px;
  text-align: center;
`

export const StyledMemberPill = styled.div``

export const StyledChairPill = styled.div``

/* --- Navigation Pill Filter Buttons --- */

export const StyledButtonFilterGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
`

export const StyledButtonBase = styled(Button)<{ $selected?: boolean }>`
  display: flex;
  gap: 0.5rem;
  padding: 0.4rem 0.9rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid ${({ $selected }) => ($selected ? "#1c39bb" : "#cbd5e1")};
  background-color: ${({ $selected }) => ($selected ? "#1c39bb" : "#ffffff")};
  color: ${({ $selected }) => ($selected ? "#ffffff" : "#475569")};
  cursor: pointer;

  @media (max-width: 767.98px) {
    align-items: center;
    min-height: 44px;
  }
`

/* --- Footer Link Row --- */
/* A block around the footer's link; a link itself would nest two links. The
   link fills the block, so the whole row can be pressed. */
export const StyledRecentBillsFooter = styled.div`
  display: block;
  text-align: center;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1c39bb;
  border-top: 1px solid #f1f5f9;
  text-decoration: none;
  &:hover {
    background-color: #f8fafc;
    text-decoration: underline;
    cursor: pointer;
  }

  > a {
    display: block;
    padding: 0.9rem;
  }
`
