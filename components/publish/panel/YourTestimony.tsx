import { hasDraftChanged } from "components/db"
import { useState } from "react"
import styled from "styled-components"
import { Button, Stack } from "../../bootstrap"
import { External, twitterShareLink, Wrap } from "../../links"
import { formUrl, usePublishService, usePublishState } from "../hooks"
import { TestimonyPreview } from "../TestimonyPreview"
import { EditTestimonyButton } from "./EditTestimonyButton"
import { ArchiveTestimonyButton } from "./ArchiveTestimonyButton"
import { ArchiveTestimonyConfirmation } from "./ArchiveTestimonyConfirmation"
import { useTranslation } from "next-i18next"
import { EditCosignButton } from "components/testimony/cosign/CosignButton"
import { CosignLabel } from "components/testimony/cosign/CosignLabel"
import { RequestRemovalButton } from "components/testimony/cosign/RequestRemovalButton"
import { MyEmailStatuses } from "components/testimonyEmails"

export const YourTestimony = ({
  variant = "default"
}: {
  variant?: "default" | "ballotQuestion"
}) => {
  const { ballotQuestionId, sync, publication } = usePublishState()
  const synced = sync === "synced"
  return synced ? (
    <Stack gap={4}>
      <MainPanel variant={variant} />
      {/* A cosign is someone else's words: not the reader's to post or email. */}
      {!ballotQuestionId && !publication?.cosignOfId && (
        <>
          <TwitterButton className="mx-2" />
          <EmailButton className="mx-2" />
        </>
      )}
    </Stack>
  ) : null
}

const MainPanel = styled(
  ({
    variant = "default",
    ...rest
  }: {
    variant?: "default" | "ballotQuestion"
    className?: string
  }) => {
    const { t } = useTranslation("testimony")
    const { draft, deleteTestimony, publication } = usePublishService() ?? {}
    const unpublishedDraft = hasDraftChanged(draft, publication)
    const [showConfirm, setShowConfirm] = useState(false)
    const { bill, ballotQuestionId } = usePublishState()
    const showHeader = variant !== "ballotQuestion"
    if (!bill) return null
    if (publication?.cosignOfId)
      return (
        <div {...rest}>
          <div className="d-flex align-items-center">
            <span className="title">{t("cosign.panel.title")}</span>
            <EditCosignButton cosign={publication} />
          </div>
          <div className="divider mt-3 mb-3" />
          <CosignLabel testimony={publication} />
          <TestimonyPreview type="published" className="mb-2" />
          {!publication.content && (
            <p className="mb-0 text-body-secondary">
              {t("cosign.panel.noNote")}
            </p>
          )}
          <MyEmailStatuses testimony={publication} className="mt-3" />
          <RequestRemovalButton cosign={publication} />
        </div>
      )

    return (
      <div {...rest}>
        {showHeader ? (
          <>
            <div className="d-flex">
              <span className="title">{t("yourTestimony.title")}</span>
              <EditTestimonyButton
                className="me-1"
                billId={bill.id}
                court={bill.court}
                ballotQuestionId={ballotQuestionId}
              />
              {/*Delete testimony removed until ready */}
              {/* <ArchiveTestimonyButton onClick={() => setShowConfirm(s => !s)} /> */}
            </div>
            {/*Delete testimony confirmation-dropdown removed until ready */}
            {/* <ArchiveTestimonyConfirmation
            className="mt-2"
            show={showConfirm}
            onHide={() => setShowConfirm(false)}
            archiveTestimony={deleteTestimony}
          /> */}
            <div className="divider mt-3 mb-3" />
          </>
        ) : null}
        <TestimonyPreview type="draft" className="mb-2" />
        {!ballotQuestionId && (
          <MyEmailStatuses
            testimony={publication}
            approveUrl={
              unpublishedDraft
                ? undefined
                : formUrl(bill.id, bill.court, "publish")
            }
            className="mt-3"
          />
        )}
        {unpublishedDraft && (
          <div className="draft-badge">{t("yourTestimony.draft")}</div>
        )}
      </div>
    )
  }
)`
  --previewPadding: 1rem;
  background-color: white;
  border: 1px solid var(--maple-card-edge);
  border-radius: 1rem;
  padding: var(--previewPadding);
  .divider {
    height: 1px;
    background-color: var(--bs-gray-500);
  }
  .draft-badge {
    background-color: var(--bs-orange);
    text-align: center;
    margin: calc(-1 * var(--previewPadding));
    margin-top: 0;
    overflow: hidden;
    color: white;
    font-weight: bold;
    border-radius: 0 0 4px 4px;
    line-height: 2.5rem;
  }
  .title {
    flex-grow: 1;
    font-size: 1.25rem;
    font-weight: bold;
  }
  .endorse-position {
    color: var(--bs-green);
  }
  .oppose-position {
    color: var(--bs-orange);
  }
  .neutral-position {
    color: var(--bs-blue);
  }
  .position-section {
    text-align: center;
  }
  .testimony-button {
    width: 2rem;
    height: 2rem;
  }
`

type ClsProps = { className?: string }

const Cta = styled(Button).attrs({ variant: "light" })`
  min-height: 3rem;
  border-radius: 0.5rem;
  padding: 0.5rem;
  display: inline-flex;
  gap: 5px;
  flex-direction: row;
  justify-content: center;
  align-items: center;
`

const TwitterButton = (props: ClsProps) => {
  const { t } = useTranslation("testimony")
  const { publication } = usePublishState()
  return publication ? (
    <External
      as={Cta as any}
      href={twitterShareLink(publication, t)}
      {...props}
    >
      {t("link.twitter")}
    </External>
  ) : null
}

const EmailButton = (props: ClsProps) => {
  const { t } = useTranslation("testimony")
  const {
    publication,
    ballotQuestionId,
    bill: { id: billId, court } = {}
  } = usePublishState()
  return publication ? (
    <Wrap href={formUrl(billId!, court!, "share", ballotQuestionId)}>
      <Cta {...props}>{t("yourTestimony.emailCta")} </Cta>
    </Wrap>
  ) : null
}
