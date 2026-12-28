import { Button, Image } from "components/bootstrap"
import { Testimony } from "components/db"
import { Internal, maple } from "components/links"
import { formUrl } from "components/publish/hooks"
import { UserInfoHeader } from "components/TestimonyCard/UserInfoHeader"
import { TestimonyContent } from "components/testimony/TestimonyContent"
import { countSenders } from "components/testimony/formLetters"
import { SentBy } from "components/testimony/SentBy"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { LetterSender } from "./LetterSender"
import { TestimonyActions } from "./TestimonyActions"

/** Letters longer than this are clamped until "Read more". */
export const CLAMP_CHARS = 600

const Card = styled.article`
  padding: var(--maple-space-md) 0 var(--maple-space-lg);
  border-top: 1px solid var(--maple-surface-border);

  &:first-child {
    border-top: 0;
  }

  &.highlight {
    background: var(--maple-color-blue-subtle-bg);
    border-radius: var(--maple-radius-xl);
    padding-left: var(--maple-space-md);
    padding-right: var(--maple-space-md);
  }
`

const Body = styled.div<{ $clamped: boolean }>`
  position: relative;
  max-height: ${p => (p.$clamped ? "12rem" : "none")};
  overflow: hidden;

  @media (max-width: 575.98px) {
    max-height: ${p => (p.$clamped ? "8rem" : "none")};
  }

  ${p =>
    p.$clamped &&
    `&::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3rem;
      background: linear-gradient(transparent, var(--maple-surface-base));
    }`}
`

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--maple-space-xs) var(--maple-space-lg);
  align-items: center;
  margin-top: var(--maple-space-sm);
  font-size: 0.9rem;

  .btn,
  a {
    padding: 0;
    font-size: inherit;
    text-decoration: none;
  }
`

const Shared = styled.p`
  font-size: 0.85rem;
  color: var(--maple-text-muted);
  margin: 0 0 var(--maple-space-xs);
`

/**
 * One testimony on the bill page: author and position (the existing
 * header), the letter clamped until "Read more", and links to its own page,
 * the attachment, reporting and, for the reader's own, editing. A form letter
 * also says how many people sent it, and lists them.
 */
export function BillTestimonyCard({
  testimony,
  isOwn,
  shared = 1,
  letter,
  highlight = false
}: {
  testimony: Testimony
  isOwn: boolean
  /** How many testimonies share this text, this one included. */
  shared?: number
  /** Everyone who sent this text, this testimony's author included, where it
   * is a form letter (testimony/formLetters.ts). */
  letter?: { senders: Testimony[]; atLeast: boolean }
  highlight?: boolean
}) {
  const { t } = useTranslation(["billPage", "testimony"])
  const [open, setOpen] = useState(false)

  const name = testimony.fullName || testimony.authorDisplayName
  const content = testimony.content || t("billPage:card.emptyDraft")
  const canClamp = content.length > CLAMP_CHARS
  const clamped = canClamp && !open
  const publishedDate = testimony.publishedAt
    ? testimony.publishedAt.toDate().toLocaleDateString()
    : ""
  const billLink = maple.bill({ id: testimony.billId, court: testimony.court })

  return (
    <Card
      id={`testimony-${testimony.id}`}
      className={highlight ? "highlight" : undefined}
    >
      <UserInfoHeader
        testimony={testimony}
        billLink={billLink}
        publishedDate={publishedDate}
      />
      {shared > 1 && (
        <Shared>{t("billPage:card.shared", { count: shared })}</Shared>
      )}
      {letter && (
        <SentBy
          senders={letter.senders}
          sentBy={countSenders(letter.senders)}
          atLeast={letter.atLeast}
        >
          {sender => (
            <LetterSender
              testimony={sender}
              isOwn={isOwn && sender.id === testimony.id}
            />
          )}
        </SentBy>
      )}
      <Body $clamped={clamped}>
        <TestimonyContent testimony={content} />
      </Body>
      <Footer>
        {canClamp && (
          <Button
            variant="link"
            className="text-secondary"
            aria-expanded={open}
            aria-label={t(
              open ? "billPage:card.showLessOf" : "billPage:card.readMoreOf",
              {
                name
              }
            )}
            onClick={() => setOpen(v => !v)}
          >
            {t(open ? "billPage:card.showLess" : "billPage:card.readMore")}
          </Button>
        )}
        <TestimonyActions testimony={testimony} isOwn={isOwn} />
        {isOwn && !testimony.cosignOfId && (
          <Internal
            className="text-secondary d-inline-flex align-items-center"
            href={formUrl(testimony.billId, testimony.court, "position")}
          >
            {t("billPage:card.edit")}
            <Image
              className="ms-1"
              src="/edit-testimony.svg"
              alt=""
              aria-hidden="true"
              height={24}
              width={24}
            />
          </Internal>
        )}
      </Footer>
    </Card>
  )
}
