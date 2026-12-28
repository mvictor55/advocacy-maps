import { Testimony } from "components/db"
import { Author } from "components/TestimonyCard/Author"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { TestimonyActions } from "./TestimonyActions"

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--maple-space-md);
  align-items: baseline;

  h6 {
    margin: 0;
  }
  .btn,
  a {
    padding: 0;
    font-size: inherit;
    text-decoration: none;
  }
`

/**
 * One of the people who sent a form letter: their name as the list shows it,
 * when they sent it, and what a card of their own would offer.
 */
export function LetterSender({
  testimony,
  isOwn
}: {
  testimony: Testimony
  isOwn: boolean
}) {
  const { t } = useTranslation("testimony")
  return (
    <Row>
      <Author uid={testimony.authorUid} name={testimony.fullName} />
      <span className="text-body-secondary">
        {[
          testimony.publishedAt?.toDate().toLocaleDateString(),
          testimony.version > 1 && t("userInfoHeader.edited")
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <TestimonyActions testimony={testimony} isOwn={isOwn} />
    </Row>
  )
}
