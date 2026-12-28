import { Position, Testimony } from "components/db"
import { ViewAttachment } from "components/ViewAttachment"
import { FC, ImgHTMLAttributes } from "react"
import styled from "styled-components"
import { useCurrentTestimonyDetails } from "./testimonyDetailSlice"
import { TestimonyContent } from "../TestimonyContent"
import { useFlags } from "components/featureFlags"
import { useTranslation } from "next-i18next"
import { useAuth } from "components/auth"
import { CosignActions } from "../cosign/CosignActions"
import { CosignLabel } from "../cosign/CosignLabel"
import { isWordlessCosign } from "../cosign/helpers"

const Container = styled.div`
  background-color: white;
  border: 1px solid var(--maple-card-edge);
  border-radius: 0.75rem;
  padding: 1rem;
`

const Says = styled(props => {
  const { revision, authorTitle } = useCurrentTestimonyDetails()
  const { testimonyDiffing } = useFlags()
  const previous = testimonyDiffing ? revision.previous?.content : undefined

  const { t } = useTranslation("testimony")

  return (
    <div {...props}>
      <div className="fs-4">
        {t("testimonyDetail.what")} {authorTitle} {t("testimonyDetail.says")}
      </div>
      <CosignLabel testimony={revision} className="mt-2 mb-2" />
      {isWordlessCosign(revision) ? (
        <p className="mb-0">{t("cosign.noNote")}</p>
      ) : (
        <TestimonyContent testimony={revision.content} previous={previous} />
      )}
    </div>
  )
})``

export const positionInfo = {
  neutral: {
    action: "is neutral on",
    src: "/thumbs-neutral.svg",
    alt: "Neutral"
  },
  endorse: { action: "endorses", src: "/thumbs-endorse.svg", alt: "Endorse" },
  oppose: { action: "opposes", src: "/thumbs-oppose.svg", alt: "Oppose" }
}

const PositionIcon: FC<
  React.PropsWithChildren<
    ImgHTMLAttributes<HTMLImageElement> & { position: Position }
  >
> = ({ position, ...props }) => {
  const { action, ...positionProps } = positionInfo[position]
  return <img aria-label={action} {...props} {...positionProps} />
}

const Header = styled(props => {
  const { revision, authorLink, authorTitle, isEdited } =
      useCurrentTestimonyDetails(),
    position = revision.position

  const authorInfo = authorLink ? (
    <a href={authorLink}>{authorTitle}</a>
  ) : (
    authorTitle
  )

  const { t } = useTranslation("testimony")

  return (
    <div {...props}>
      <PositionIcon className="positionIcon" position={position} />
      <div className="author ms-2 me-auto">
        <div className="fs-4">
          {authorInfo} {positionInfo[position].action}{" "}
          {t("testimonyDetail.thisPolicy")}
        </div>
        <div>{revision.publishedAt.toDate().toLocaleDateString()}</div>
      </div>
      {isEdited && <div className="edited">{t("testimonyDetail.edited")}</div>}
    </div>
  )
})`
  display: flex;
  align-items: center;

  .positionIcon {
    width: 2rem;
    height: 2rem;
  }

  .edited {
    background: var(--bs-blue);
    border-radius: 1rem;
    padding: 0 0.5rem;
    color: white;
    align-self: flex-end;
  }
`

const Separator = styled.div`
  margin-top: 1rem;
  margin-bottom: 1rem;
  background: black;
  height: 1px;
`

type OwnTestimony = {
  /** The reader's own testimony on the bill (useOwnTestimony). */
  own?: Testimony | null
  onCosigned?: () => void
}

/** The cosigns of testimony on a bill: on its latest version, how many and the
 * offer to add one; on an earlier version that took the other side, how many
 * people signed it then. */
const Cosigns = ({ own, onCosigned }: OwnTestimony) => {
  const { revision, testimony, isCurrentVersion, authorUid } =
    useCurrentTestimonyDetails()
  const uid = useAuth().user?.uid
  const { t } = useTranslation("testimony")
  if (testimony.ballotQuestionId || testimony.conferenceId) return null
  if (isCurrentVersion)
    return (
      <div className="d-flex flex-wrap column-gap-3 row-gap-1 mt-3">
        <CosignActions
          testimony={testimony}
          isOwn={uid === authorUid}
          own={own}
          onPosted={onCosigned}
        />
      </div>
    )
  const earlier =
    revision.version < (testimony.cosignsFromVersion ?? 0) &&
    testimony.earlierCosigns?.find(c => c.position === revision.position)
  return earlier ? (
    <p className="mt-3 mb-0 text-body-secondary">
      {t(`cosign.tallyThen.${earlier.position}`, { count: earlier.count })}
    </p>
  ) : null
}

export const TestimonyDetail: FC<OwnTestimony> = props => {
  const { revision } = useCurrentTestimonyDetails()

  return (
    <Container>
      <Header />
      <Separator />
      <Says />
      <div className="mt-2">
        <ViewAttachment testimony={revision} />
      </div>
      <Cosigns {...props} />
    </Container>
  )
}
