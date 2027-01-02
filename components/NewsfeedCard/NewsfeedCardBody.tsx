import { useTranslation } from "next-i18next"
import CardBootstrap from "react-bootstrap/Card"
import { useMediaQuery } from "usehooks-ts"
import { Col, Row } from "../bootstrap"
import { External, Internal, maple } from "components/links"
import { formatBillId, truncateText } from "components/formatting"
import { issueHref } from "components/issues/catalog"
import { shortTitle } from "components/issues/shortTitle"
import { ConferencePosition } from "components/db"
import { Cosigned, PositionChip } from "components/conference/input/Entry"
import { FEEDBACK_URL, isCurrentCourt, throughOne } from "functions/src/shared"
import type { MovedOn, TakenOut } from "functions/src/notifications/types"
import {
  BillChangeNews,
  CosignedEditNews,
  CosignOf,
  CarriedNews,
  MovedOnNews,
  SubIssueNews
} from "../Newsfeed/NotificationProps"

export const NewsfeedBallotQuestionCardBody = ({
  ballotQuestionId,
  ballotStatus,
  header,
  timestamp
}: {
  ballotQuestionId?: string
  ballotStatus?: string
  header?: string
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  return (
    <CardBootstrap.Body className="p-2">
      {ballotStatus && (
        <CardBootstrap.Text className="text-body-secondary small mb-2">
          Status updated to: <strong>{ballotStatus}</strong>
        </CardBootstrap.Text>
      )}
      <CardBootstrap.Text className="text-body-secondary small mb-0">
        {t("newsfeed.actionTaken")}
        {timestamp}
      </CardBootstrap.Text>
      {ballotQuestionId && (
        <Internal
          href={`/ballotQuestions/${ballotQuestionId}`}
          className="small"
        >
          View ballot question
        </Internal>
      )}
    </CardBootstrap.Body>
  )
}

/** News of a sub-issue the reader follows: a new session, new bills, or that
 * MAPLE closed it. Its name is the card's title. */
export const NewsfeedSubIssueCardBody = ({
  court,
  news,
  timestamp
}: {
  court: number
  news: SubIssueNews
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  const { change, issueId, bills, billCount } = news
  const more = billCount - bills.length
  return (
    <CardBootstrap.Body className="p-2">
      <CardBootstrap.Text className="mb-2">
        {change === "closed"
          ? t(
              billCount === 0
                ? "newsfeed.sub_issue.closed_empty"
                : "newsfeed.sub_issue.closed"
            )
          : change === "carried"
          ? t("newsfeed.sub_issue.carried")
          : t("newsfeed.sub_issue.added", { count: billCount })}
      </CardBootstrap.Text>
      {change !== "closed" && bills.length > 0 && (
        <ul className="list-unstyled mb-2">
          {bills.map(({ id, title }) => (
            <li key={id}>
              <Internal href={`/bills/${court}/${id}`}>
                {formatBillId(id)}
              </Internal>{" "}
              {shortTitle(title)}
            </li>
          ))}
          {more > 0 && <li>{t("newsfeed.sub_issue.more", { count: more })}</li>}
        </ul>
      )}
      <div className="d-flex flex-wrap justify-content-between column-gap-3">
        <span className="text-body-secondary small">{timestamp}</span>
        {change === "closed" && (
          <Internal href={issueHref(court, issueId)}>
            {t("newsfeed.sub_issue.issue")}
          </Internal>
        )}
      </div>
    </CardBootstrap.Body>
  )
}

/** One move: the bills that went, and the one they went into, with the
 * Legislature's own line. */
const Moved = ({ court, move }: { court: number; move: MovedOn }) => {
  const { t, i18n } = useTranslation("common")
  const { from, to, title, how, drafted, action } = move
  const bills = new Intl.ListFormat(i18n?.language || "en").format(
    from.map(formatBillId)
  )
  const [before, after] = t(
    `newsfeed.moved_on.${drafted ? "draft" : how}`,
    // The number is a link, in the middle of the sentence.
    { bills, to: "|", count: from.length }
  ).split("|")
  return (
    <li className="mb-2">
      {before}
      <Internal href={`/bills/${court}/${to}`}>{formatBillId(to)}</Internal>
      {after} {shortTitle(title)}
      <div className="text-body-secondary">
        {t("newsfeed.bill_change.record", { action })}
      </div>
    </li>
  )
}

/** News of followed bills that were replaced by others or attached to them,
 * which the reader now follows too. The name of what they are followed through
 * is the card's title. The email says the same
 * (functions/src/notifications/moves.ts). */
export const NewsfeedMovedOnCardBody = ({
  court,
  news: { group, path, moves, moveCount },
  timestamp
}: {
  court: number
  news: MovedOnNews
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  const more = moveCount - moves.length
  return (
    <CardBootstrap.Body className="p-2">
      <ul className="list-unstyled mb-0">
        {moves.map(move => (
          <Moved key={`${move.to}-${move.from}`} court={court} move={move} />
        ))}
        {more > 0 && (
          <li className="mb-2">
            {t("newsfeed.moved_on.more", { count: more })}
          </li>
        )}
      </ul>
      <CardBootstrap.Text className="mb-2">
        {t(`newsfeed.moved_on.now.${group}`, {
          count: new Set(moves.map(({ to }) => to)).size
        })}{" "}
        {/* A plain link: a proposal's page may have moved since, and only the
            browser keeps the place on the page when it is sent on. */}
        <a href={path}>{t("newsfeed.moved_on.unfollow")}</a>
      </CardBootstrap.Text>
      <span className="text-body-secondary small">{timestamp}</span>
    </CardBootstrap.Body>
  )
}

/** News of bills taken out of a proposal the reader follows, which they go on
 * following beside it. Its name is the card's title. The email says the same
 * (functions/src/notifications/moves.ts). */
export const NewsfeedTakenOutCardBody = ({
  takenOut,
  timestamp
}: {
  takenOut: TakenOut[]
  timestamp?: string
}) => {
  const { t, i18n } = useTranslation("common")
  const list = new Intl.ListFormat(i18n?.language || "en")
  const count = takenOut.length
  // Plain links: a proposal's page may have moved since, and only the browser
  // keeps the place on the page when it is sent on.
  return (
    <CardBootstrap.Body className="p-2">
      {takenOut.map(({ bills, title, path, by, checked, why }) => {
        const [before, after] = t("newsfeed.taken_out.says", {
          bills: list.format(bills.map(formatBillId)),
          to: "|",
          count: bills.length
        }).split("|")
        return (
          <CardBootstrap.Text key={path} className="mb-2">
            {before}
            <a href={path}>{shortTitle(title)}</a>
            {after}{" "}
            {t(
              `newsfeed.taken_out.by_${
                by === "ai" && checked ? "ai_checked" : by
              }`
            )}{" "}
            {t("newsfeed.taken_out.why", { why })}
          </CardBootstrap.Text>
        )
      })}
      <CardBootstrap.Text className="mb-2">
        {t("newsfeed.taken_out.now", { count })}{" "}
        {takenOut.map(({ path, title }) => (
          <a key={path} href={path} className="me-2">
            {count > 1
              ? t("newsfeed.taken_out.unfollow_one_of", {
                  name: shortTitle(title)
                })
              : t("newsfeed.taken_out.unfollow")}
          </a>
        ))}
      </CardBootstrap.Text>
      <span className="text-body-secondary small">{timestamp}</span>
    </CardBootstrap.Body>
  )
}

/** News of a bill that carries proposals the reader follows, or that are
 * associated with a sub-issue they follow: what happened to it, and how much of
 * each is there. The sentences are written when the notice is
 * (functions/src/subIssues/carriedNews.ts), and the email has the same. */
export const NewsfeedCarriedCardBody = ({
  court,
  news: { change, bodyText, billId, items, itemCount, morePath, who },
  timestamp
}: {
  court: number
  news: CarriedNews
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  const isWrong = change === "wrong"
  const more = itemCount - items.length
  const through = throughOne(items)
  const someChecked = items.some(({ checked }) => !checked)
  return (
    <CardBootstrap.Body className="p-2">
      <CardBootstrap.Text className="mb-2">
        {bodyText}{" "}
        {!isWrong && (
          <Internal href={`/bills/${court}/${billId}`}>
            {t("newsfeed.carried.read", { bill: formatBillId(billId) })}
          </Internal>
        )}
      </CardBootstrap.Text>
      {through && (
        <CardBootstrap.Text className="mb-2">
          {t("newsfeed.carried.through_all", { name: through })}
        </CardBootstrap.Text>
      )}
      {items.length > 0 && (
        <ul className="list-unstyled mb-2">
          {items.map(item => (
            <li key={item.path} className="mb-2">
              {/* The title has the name of the only one. */}
              {itemCount > 1 && (
                <>
                  <Internal href={item.path}>{shortTitle(item.name)}</Internal>
                  {". "}
                </>
              )}
              {item.through &&
                !through &&
                `${t("newsfeed.carried.through", { name: item.through })} `}
              {item.says}
              {item.differs &&
                ` ${t("newsfeed.carried.differs", { says: item.differs })}`}
              {item.about && ` ${item.about}`}
              {item.checked &&
                someChecked &&
                ` ${t("newsfeed.carried.checked")}`}
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <CardBootstrap.Text className="mb-2">
          {t("newsfeed.carried.more", { count: more })}{" "}
          <Internal href={morePath}>{t("newsfeed.carried.all")}</Internal>
        </CardBootstrap.Text>
      )}
      {who && (
        <CardBootstrap.Text className="mb-2 small">
          {who}{" "}
          <External href={FEEDBACK_URL}>
            {t("newsfeed.carried.report")}
          </External>
        </CardBootstrap.Text>
      )}
      <span className="text-body-secondary small">{timestamp}</span>
    </CardBootstrap.Body>
  )
}

/** What happened to the bill, in the words the issue pages use for it. */
const BILL_CHANGE_SAYS = {
  newNumber: "newsfeed.bill_change.new_number",
  favorable: "newsfeed.bill_change.favorable",
  adverse: "newsfeed.bill_change.adverse",
  study: "newsfeed.bill_change.study"
} as const

/** News of a bill the reader follows: what a committee did with it, in a
 * sentence, with the Legislature's own line and the way to the number that
 * carries it on. */
export const NewsfeedBillChangeCardBody = ({
  billId,
  billText,
  court,
  news,
  text,
  timestamp
}: {
  billId: string
  billText: string
  court: number
  news: BillChangeNews
  text: string
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  const { kind, newBillId, newBillTitle, aliveAs } = news
  const [before, after] = t("newsfeed.bill_change.alive", {
    bill: "|"
  }).split("|")
  const newBill = newBillId ? formatBillId(newBillId) : ""
  return (
    <CardBootstrap.Body className="p-2">
      <CardBootstrap.Text className="text-secondary mb-2">
        <strong>{billText}</strong>
      </CardBootstrap.Text>
      <CardBootstrap.Text className="mb-2">
        {t(BILL_CHANGE_SAYS[kind], { newBill })}
      </CardBootstrap.Text>
      {aliveAs && (
        <CardBootstrap.Text className="mb-2">
          {before}
          <Internal href={`/bills/${court}/${aliveAs}`}>
            {formatBillId(aliveAs)}
          </Internal>
          {after}
        </CardBootstrap.Text>
      )}
      {newBillId && (
        <>
          <CardBootstrap.Text className="mb-2">
            <Internal href={`/bills/${court}/${newBillId}`}>{newBill}</Internal>
            {newBillTitle ? ` ${shortTitle(newBillTitle)}` : ""}
          </CardBootstrap.Text>
          <CardBootstrap.Text className="mb-2">
            {t(
              isCurrentCourt(court)
                ? "newsfeed.bill_change.next_open"
                : "newsfeed.bill_change.next",
              { bill: formatBillId(billId), newBill }
            )}
          </CardBootstrap.Text>
        </>
      )}
      <CardBootstrap.Text className="mb-2 text-body-secondary">
        {t("newsfeed.bill_change.record", { action: text })}
      </CardBootstrap.Text>
      <span className="text-body-secondary small">{timestamp}</span>
    </CardBootstrap.Body>
  )
}

/** News of testimony the reader cosigned: its author has edited it. Says
 * whether their cosign still counts, and leads to the version they signed and
 * the one there is now. */
export const NewsfeedCosignedEditCardBody = ({
  billText,
  news,
  testimonyId,
  timestamp
}: {
  billText: string
  news: CosignedEditNews
  testimonyId: string
  timestamp?: string
}) => {
  const { t } = useTranslation("common")
  const { carriesOver, position, signedPosition, signedVersion } = news
  const returned = !carriesOver && position === signedPosition
  return (
    <CardBootstrap.Body className="p-2">
      <CardBootstrap.Text className="text-secondary mb-2">
        <strong>{billText}</strong>
      </CardBootstrap.Text>
      {carriesOver ? (
        <CardBootstrap.Text className="mb-2">
          {t(`newsfeed.cosigned_edit.kept.${position}`)}
        </CardBootstrap.Text>
      ) : (
        <>
          <CardBootstrap.Text className="mb-2">
            {returned
              ? t("newsfeed.cosigned_edit.returned")
              : `${t(`newsfeed.cosigned_edit.was.${signedPosition}`)} ${t(
                  `newsfeed.cosigned_edit.now.${position}`
                )}`}
          </CardBootstrap.Text>
          <CardBootstrap.Text className="mb-2">
            {t("newsfeed.cosigned_edit.not_carried")}
          </CardBootstrap.Text>
        </>
      )}
      <div className="d-flex flex-wrap column-gap-3 mb-2">
        <Internal href={maple.testimony({ publishedId: testimonyId })}>
          {t("newsfeed.cosigned_edit.read_now")}
        </Internal>
        {signedVersion && (
          <Internal
            href={maple.testimony({
              publishedId: testimonyId,
              version: signedVersion
            })}
          >
            {t("newsfeed.cosigned_edit.read_signed")}
          </Internal>
        )}
      </div>
      <span className="text-body-secondary small">{timestamp}</span>
    </CardBootstrap.Body>
  )
}

interface NewsfeedCardBodyProps {
  billText?: string
  /** Set on a cosign of bill testimony: whose testimony, and its words. */
  cosignOf?: CosignOf | null
  position?: string
  text?: string
  timestamp?: string
  testimonyId?: string
  type?: string
}

export const NewsfeedBillCardBody = (props: NewsfeedCardBodyProps) => {
  const { position, text, timestamp } = props
  const { t } = useTranslation("common")
  const isMobile = useMediaQuery("(max-width: 550px)")
  return (
    <CardBootstrap.Body className={`p-0`}>
      <div
        className={`align-items-center bg-info d-flex mx-2 mt-1 mb-2 p-2 rounded`}
      >
        {isMobile ? (
          <>
            <Col className={`d-flex align-items-center flex-column m-2`}>
              <img
                src="\images\clock.svg"
                height="105.6"
                width="105.6"
                alt={position}
                className={`m-3`}
              />
              <CardBootstrap.Text className={`mb-0 mt-2`}>
                <strong>{truncateText(text, 600)}</strong>
              </CardBootstrap.Text>
              <>
                {t("newsfeed.actionTaken")}
                {timestamp}
              </>
            </Col>
          </>
        ) : (
          <>
            <img
              src="\images\clock.svg"
              height="105.6"
              width="105.6"
              alt={position}
              className={`m-3`}
            />
            <Col className={`m-2`}>
              <CardBootstrap.Text className={`mb-0`}>
                <strong>{truncateText(text, 600)}</strong>
              </CardBootstrap.Text>
              <>
                {t("newsfeed.actionTaken")}
                {timestamp}
              </>
            </Col>
          </>
        )}
      </div>
    </CardBootstrap.Body>
  )
}

/**
 * The words on a bill testimony card. A cosign is tagged, with the cosigner's
 * note first when they wrote one and the testimony they cosigned quoted under
 * it, so a cosign with no note never shows as an empty quote.
 */
const TestimonyQuote = ({
  text,
  cosignOf,
  className
}: {
  text?: string
  cosignOf?: CosignOf | null
  className: string
}) => {
  const { t } = useTranslation("common")
  if (!cosignOf)
    return (
      <strong className={className}>{`"${truncateText(text, 600)}"`}</strong>
    )
  return (
    <div className={className}>
      <Cosigned>{t("newsfeed.billCosigned")}</Cosigned>
      {text && (
        <strong className={`d-block mt-2`}>{`"${truncateText(
          text,
          600
        )}"`}</strong>
      )}
      <div className={`mt-2`}>
        {t("newsfeed.cosignedTestimony", { name: cosignOf.authorName })}
      </div>
      <blockquote className={`border-start border-3 ps-3 mt-1 mb-0`}>
        {cosignOf.content}
      </blockquote>
    </div>
  )
}

export const NewsfeedTestimonyCardBody = (props: NewsfeedCardBodyProps) => {
  const { billText, cosignOf, position, text, testimonyId, timestamp } = props
  const isMobile = useMediaQuery("(max-width: 576px)")

  function capitalizeFirstLetter(x: String | undefined) {
    return String(x).charAt(0).toUpperCase() + String(x).slice(1)
  }

  let endorsementColor = ""

  switch (position) {
    case "endorse":
      endorsementColor = `text-success`
      break
    case "oppose":
      endorsementColor = `text-warning`
      break
    default:
      endorsementColor = `text-secondary`
      break
  }

  return (
    <div>
      <CardBootstrap.Body className={`p-2`}>
        <CardBootstrap.Text className={`text-secondary mb-2`}>
          <strong>{billText}</strong>
        </CardBootstrap.Text>
        <Row className={`bg-body mx-0 mt-1 rounded`}>
          {isMobile ? (
            <Col className={`d-flex flex-column m-2 w-100`} xs="2">
              <div className={`align-self-center justify-content-center my-3`}>
                {position && (
                  <>
                    <img
                      src={`/thumbs-${position}.svg`}
                      height="108"
                      width="106.5"
                      alt={position}
                    />
                    <div className={`${endorsementColor} fs-5`}>
                      {capitalizeFirstLetter(props.position)}
                    </div>
                  </>
                )}
              </div>
              <TestimonyQuote
                text={text}
                cosignOf={cosignOf}
                className={`mb-4`}
              />
            </Col>
          ) : (
            <>
              {position && (
                <Col
                  className={`d-flex align-self-center flex-column m-2`}
                  xs="2"
                >
                  <>
                    <img
                      src={`/thumbs-${position}.svg`}
                      height="72"
                      width="72"
                      alt={position}
                    />

                    <div className={`${endorsementColor}`}>
                      {capitalizeFirstLetter(props.position)}
                    </div>
                  </>
                </Col>
              )}
              <Col
                className={`d-flex align-self-center justify-content-center`}
              >
                <TestimonyQuote
                  text={text}
                  cosignOf={cosignOf}
                  className={`m-4`}
                />
              </Col>
            </>
          )}
        </Row>
        <NewsfeedTestimonyCardTail
          testimonyId={testimonyId}
          timestamp={timestamp}
        />
      </CardBootstrap.Body>
    </div>
  )
}

/**
 * Testimony on a committee of conference: the stance is the conference page's
 * chip, and the card leads to the conference, not the bill. A cosign is
 * tagged, with the cosigner's own line first when they wrote one and the
 * input they cosigned quoted under it, as the email to their legislators sets
 * it out. That quote arrives already trimmed.
 */
export const NewsfeedConferenceTestimonyCardBody = (props: {
  billText?: string
  conferenceHref: string
  cosignOf?: CosignOf | null
  position?: string
  text?: string
  timestamp?: string
}) => {
  const { billText, conferenceHref, cosignOf, text, timestamp } = props
  const { t } = useTranslation("common")

  return (
    <div>
      <CardBootstrap.Body className={`p-2`}>
        <CardBootstrap.Text className={`text-secondary mb-2`}>
          <strong>{billText}</strong>
        </CardBootstrap.Text>
        <div className={`bg-body mx-0 mt-1 p-3 rounded`}>
          <div className={`d-flex flex-wrap align-items-center gap-2`}>
            {ConferencePosition.guard(props.position) && (
              <PositionChip position={props.position} long />
            )}
            {cosignOf && <Cosigned>{t("newsfeed.cosigned")}</Cosigned>}
          </div>
          {(text || !cosignOf) && (
            <strong className={`d-block mt-2`}>{`"${truncateText(
              text,
              600
            )}"`}</strong>
          )}
          {cosignOf && (
            <>
              <div className={`mt-2`}>
                {t("newsfeed.cosignedInput", { name: cosignOf.authorName })}
              </div>
              <blockquote className={`border-start border-3 ps-3 mt-1 mb-0`}>
                {cosignOf.content}
              </blockquote>
            </>
          )}
        </div>
        <div className={`d-flex flex-wrap justify-content-between mt-2 mb-2`}>
          <div>
            {t("newsfeed.conferenceInputPost")}
            {timestamp}
          </div>
          <Internal href={`${conferenceHref}#input`}>
            <div>{t("newsfeed.viewConferenceInput")}</div>
          </Internal>
        </div>
      </CardBootstrap.Body>
    </div>
  )
}

const NewsfeedTestimonyCardTail = (props: NewsfeedCardBodyProps) => {
  const { testimonyId, timestamp } = props
  const { t } = useTranslation("common")
  const isMobile = useMediaQuery("(max-width: 576px)")
  return (
    <>
      {isMobile ? (
        <Col className={`d-flex flex-wrap mt-2 mb-2`}>
          <Row className={`w-100`}>
            <div>
              {t("newsfeed.testimonyPost")}
              {timestamp}
            </div>
          </Row>
          <Row className={`w-100`}>
            <Internal href={`/testimony/${testimonyId}`}>
              <div>{t("newsfeed.viewFullTestimony")}</div>
            </Internal>
          </Row>
        </Col>
      ) : (
        <div className={`d-flex justify-content-between mt-2 mb-2`}>
          <div>
            {t("newsfeed.testimonyPost")}
            {timestamp}
          </div>
          <Internal href={`/testimony/${testimonyId}`}>
            <div>{t("newsfeed.viewFullTestimony")}</div>
          </Internal>
        </div>
      )}
    </>
  )
}
