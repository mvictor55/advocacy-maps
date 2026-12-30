import { useTranslation } from "next-i18next"
import { FormEvent, useEffect, useId, useRef, useState } from "react"
import { Alert, Button, Form, Modal, Spinner } from "react-bootstrap"
import { useAuth } from "components/auth"
import { usePost } from "components/conference/input/usePost"
import {
  maxTestimonyLength,
  Position,
  useEditTestimony,
  WorkingDraft
} from "components/db"
import { formatBillId } from "components/formatting"
import { FollowOnTestify } from "components/publish/FollowOnTestify"
import {
  FollowOnTestify as FollowState,
  useFollowOnTestify
} from "components/publish/useFollowOnTestify"
import {
  EmailReview,
  TestimonyEmails,
  useTestimonyEmails
} from "components/testimonyEmails"
import { CosignProblem, problemOf } from "./helpers"

/** The testimony being cosigned, or already cosigned when editing a note. */
export type CosignTarget = {
  id: string
  authorUid: string
  /** Its author's name, when known. */
  name?: string
  position: Position
  /** The version of it the reader has in front of them, which is the one
   * they sign. */
  version: number
  court: number
  billId: string
}

type Props = {
  target: CosignTarget
  /** The reader asked to change the note on the cosign they filed. Without
   * it, someone whose cosign is of an earlier version signs this one. */
  note?: boolean
  onHide: () => void
  /** The cosign, or the change to its note, is on the record. */
  onPosted?: () => void
}

/**
 * Cosigns someone's testimony on a bill, or edits the note on a cosign the
 * reader already filed, or signs testimony again that was edited since they
 * cosigned it. Shown only to a signed-in reader. It files through
 * the same draft and `publishTestimony` call as any testimony.
 */
export function CosignModal(props: Props) {
  const { user } = useAuth()
  const titleId = useId()
  if (!user) return null
  return user.emailVerified ? (
    <CosignPanel {...props} uid={user.uid} titleId={titleId} />
  ) : (
    <Modal show onHide={props.onHide} aria-labelledby={titleId} centered>
      <Unverified onHide={props.onHide} titleId={titleId} />
    </Modal>
  )
}

function Unverified({
  onHide,
  titleId
}: {
  onHide: () => void
  titleId: string
}) {
  const { t } = useTranslation("testimony")
  return (
    <>
      <Modal.Header closeButton>
        <Modal.Title id={titleId} as="h2" className="fs-5">
          {t("cosign.modal.title")}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="mb-0" role="alert">
          {t("cosign.modal.errors.unverified")}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          {t("cosign.modal.close")}
        </Button>
      </Modal.Footer>
    </>
  )
}

type Fields = { content: string; reason: string }

/** What the form is for: a first cosign, a change to its note, or signing the
 * testimony again as it now reads. */
type Purpose = "new" | "edit" | "again"
const purposes: readonly string[] = ["new", "edit", "again"]
const isPurpose = (mode?: Purpose | CosignProblem): mode is Purpose =>
  !!mode && purposes.includes(mode)

function CosignPanel({
  target,
  note: noteOnly,
  onHide,
  onPosted,
  uid,
  titleId
}: Props & { uid: string; titleId: string }) {
  const { t } = useTranslation("testimony")
  const edit = useEditTestimony(uid, target.court, target.billId)
  const { saveDraft, publishTestimony, discardDraft, draft, publication } = edit

  const [note, setNote] = useState("")
  const [reason, setReason] = useState("")
  const [done, setDone] = useState(false)
  // Decided once, when the reader's testimony on the bill has loaded: filing
  // a cosign makes it their publication, which must not turn this into an
  // edit halfway through.
  const [mode, setMode] = useState<Purpose | CosignProblem>()
  const posted = useRef("")
  useEffect(() => {
    if (edit.loading || mode) return
    if (!publication) return setMode("new")
    if (publication.cosignOfId !== target.id)
      return setMode(
        publication.cosignOfId ? "alreadyCosigned" : "alreadyTestified"
      )
    posted.current = publication.content ?? ""
    setNote(posted.current)
    const signed = publication.cosignOfVersion ?? target.version
    setMode(!noteOnly && signed < target.version ? "again" : "edit")
  }, [edit.loading, mode, noteOnly, publication, target.id, target.version])

  const editing = mode === "edit"
  // A change to the note keeps the position the cosign was filed with, and
  // the version it signed.
  const position = (editing && publication?.position) || target.position
  const version = editing
    ? publication?.cosignOfVersion ?? undefined
    : target.version
  const content = note.trim() ? note : ""
  // Only a first cosign offers to follow the proposal. Unset until the mode
  // is known, and where the form can't be used.
  const follow = useFollowOnTestify(
    isPurpose(mode) ? { court: target.court, id: target.billId } : undefined,
    { editing: mode !== "new" }
  )

  // A note is emailed to its writer's own legislators, once they have read
  // the email. A co-sign without one is only counted.
  const emails = useTestimonyEmails(
    isPurpose(mode)
      ? {
          court: target.court,
          billId: target.billId,
          position,
          content,
          cosigns: { id: target.id, authorUid: target.authorUid },
          publication: mode === "new" ? undefined : publication
        }
      : undefined
  )
  const approveEmails = useRef(emails.approve)
  if (!done) approveEmails.current = emails.approve

  const { posting, post } = usePost<Fields, WorkingDraft>({
    edit,
    fields: {
      content,
      reason:
        mode === "again"
          ? t("cosign.modal.again.reason", { version: target.version })
          : reason.trim()
    },
    matches: (d, f) =>
      d?.cosignOfId === target.id &&
      d?.cosignOfAuthorUid === target.authorUid &&
      (d?.content ?? "") === f.content &&
      (d?.editReason ?? "") === f.reason &&
      d?.position === position &&
      (d?.cosignOfVersion ?? undefined) === version &&
      !d?.attachmentId,
    write: f =>
      saveDraft.execute({
        position,
        content: f.content,
        cosignOfId: target.id,
        cosignOfAuthorUid: target.authorUid,
        cosignOfVersion: version,
        editReason: f.reason || undefined
      }),
    onPosted: () => {
      setDone(true)
      void follow.follow()
      void approveEmails.current()
      onPosted?.()
    }
  })

  const busy = posting || saveDraft.loading || publishTestimony.loading
  const failed = edit.error || saveDraft.error || publishTestimony.error
  const problem: CosignProblem | undefined =
    mode && !isPurpose(mode)
      ? mode
      : failed
      ? problemOf(publishTestimony.error)
      : undefined
  const blocked = !!mode && !isPurpose(mode)
  const unchanged = editing && content === posted.current
  const ready =
    !!mode && !blocked && !busy && (!editing || (!unchanged && !!reason.trim()))
  // The reader's own unfinished testimony, which the cosign's draft replaces.
  const replacesDraft =
    mode === "new" && !!draft && !draft.cosignOfId && !!draft.content?.trim()

  const close = () => {
    // A cosign that was never filed leaves no draft behind to trip over.
    if (!done && mode === "new" && draft?.cosignOfId && !publication)
      discardDraft.execute().catch(() => {})
    onHide()
  }

  return (
    <CosignModalView
      titleId={titleId}
      target={target}
      mode={mode}
      position={position}
      note={note}
      onNote={setNote}
      reason={reason}
      onReason={setReason}
      busy={busy}
      ready={ready}
      done={done}
      problem={problem}
      replacesDraft={replacesDraft}
      follow={follow}
      emails={emails}
      onSubmit={() => ready && post()}
      onClose={close}
      onDone={onHide}
    />
  )
}

type ViewProps = {
  titleId: string
  target: CosignTarget
  /** Unset while the reader's testimony on the bill loads. */
  mode?: Purpose | CosignProblem
  position: Position
  note: string
  onNote: (note: string) => void
  reason: string
  onReason: (reason: string) => void
  /** The cosign is on its way to the server. */
  busy: boolean
  /** The form can be submitted. */
  ready: boolean
  /** The cosign is filed: only the confirmation shows. */
  done: boolean
  problem?: CosignProblem
  replacesDraft: boolean
  /** The box that follows the proposal, or what is said in its place. */
  follow?: FollowState
  /** The email of the note, where MAPLE sends them. */
  emails?: TestimonyEmails
  onSubmit: () => void
  /** Cancel, or close before filing. */
  onClose: () => void
  /** Close after filing. */
  onDone: () => void
}

/** What the cosign modal shows, apart from where its state comes from. */
export function CosignModalView({
  titleId,
  target,
  mode,
  position,
  note,
  onNote,
  reason,
  onReason,
  busy,
  ready,
  done,
  problem,
  replacesDraft,
  follow,
  emails,
  onSubmit,
  onClose,
  onDone
}: ViewProps) {
  const { t } = useTranslation("testimony")
  const editing = mode === "edit"
  const again = mode === "again"
  const blocked = !!mode && !isPurpose(mode)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }
  const name = target.name
  const bill = formatBillId(target.billId)
  const title = t(
    editing
      ? "cosign.modal.editTitle"
      : again
      ? "cosign.modal.again.title"
      : "cosign.modal.title"
  )

  if (done)
    return (
      <Modal show onHide={onDone} aria-labelledby={titleId} centered>
        <Modal.Header closeButton>
          <Modal.Title id={titleId} as="h2" className="fs-5">
            {title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-0" role="status">
            {editing
              ? t("cosign.modal.saved")
              : name
              ? t("cosign.modal.posted", { name })
              : t("cosign.modal.postedUnknown")}
          </p>
          {/* Not the box itself, for the moment before it is followed. */}
          {follow && follow.shows !== "box" && (
            <FollowOnTestify state={follow} className="mt-3 mb-0" />
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={onDone}>
            {t("cosign.modal.done")}
          </Button>
        </Modal.Footer>
      </Modal>
    )

  return (
    <Modal
      show
      // Not while the cosign is on its way: closing would leave it half filed.
      onHide={busy ? () => {} : onClose}
      backdrop={busy ? "static" : true}
      aria-labelledby={titleId}
      centered
    >
      <Form onSubmit={submit}>
        <Modal.Header closeButton={!busy}>
          <Modal.Title id={titleId} as="h2" className="fs-5">
            {title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {!mode ? (
            <div className="d-flex align-items-center gap-2">
              <Spinner animation="border" size="sm" />
              <span>{t("cosign.modal.loading")}</span>
            </div>
          ) : blocked ? null : (
            <>
              <p className="mb-2">
                {name
                  ? t(
                      editing
                        ? "cosign.modal.whoseEdit"
                        : again
                        ? "cosign.modal.again.whose"
                        : "cosign.modal.whose",
                      { name, bill }
                    )
                  : t(
                      editing
                        ? "cosign.modal.whoseEditUnknown"
                        : again
                        ? "cosign.modal.again.whoseUnknown"
                        : "cosign.modal.whoseUnknown",
                      { bill }
                    )}
              </p>
              <p className="mb-2">{t(`cosign.modal.position.${position}`)}</p>
              <p className="mb-3 text-body-secondary">
                {t(
                  editing
                    ? "cosign.modal.editRule"
                    : again
                    ? "cosign.modal.again.rule"
                    : "cosign.modal.rule"
                )}
              </p>
              {replacesDraft && (
                <Alert variant="warning" className="py-2">
                  {t("cosign.modal.replacesDraft")}
                </Alert>
              )}
              <Form.Group controlId={`${titleId}-note`} className="mb-3">
                <Form.Label className="fw-semibold mb-1">
                  {t("cosign.modal.noteLabel")}{" "}
                  <span className="fw-normal text-body-secondary">
                    {t("cosign.modal.optional")}
                  </span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  value={note}
                  maxLength={maxTestimonyLength - 1}
                  disabled={busy}
                  aria-describedby={`${titleId}-note-help`}
                  onChange={e => onNote(e.target.value)}
                />
                <Form.Text id={`${titleId}-note-help`}>
                  {t("cosign.modal.notePrompt")}
                </Form.Text>
              </Form.Group>
              {editing && (
                <Form.Group controlId={`${titleId}-reason`} className="mb-3">
                  <Form.Label className="fw-semibold mb-1">
                    {t("cosign.modal.reasonLabel")}
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={reason}
                    maxLength={200}
                    disabled={busy}
                    onChange={e => onReason(e.target.value)}
                  />
                </Form.Group>
              )}
              {emails && (
                <EmailReview
                  emails={emails}
                  testimony={note}
                  kinds={["legislators"]}
                  cosign
                  disabled={busy}
                  className="mb-3"
                />
              )}
              {follow && (
                <FollowOnTestify
                  state={follow}
                  disabled={busy}
                  className="mb-3"
                />
              )}
            </>
          )}
          {problem && (
            <Alert variant="danger" className="mb-0 py-2" role="alert">
              {t(`cosign.modal.errors.${problem}`)}
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={busy}>
            {t(blocked ? "cosign.modal.close" : "cosign.modal.cancel")}
          </Button>
          {!blocked && (
            <Button type="submit" variant="primary" disabled={!ready}>
              {busy
                ? t("cosign.modal.posting")
                : t(editing ? "cosign.modal.save" : "cosign.modal.submit")}
            </Button>
          )}
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
