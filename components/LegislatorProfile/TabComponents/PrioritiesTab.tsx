import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import styled from "styled-components"

import { Button, Col, Form, Row } from "../../bootstrap"
import { useProfile } from "../../db"
import { TabBlock } from "../LegislatorComponents"
import {
  ENFORCE_MIN_PRIORITIES,
  isFilled,
  MAX_OWN_WORDS,
  MAX_PRIORITIES,
  MAX_PRIORITY_NAME,
  MAX_PRIORITY_TEXT,
  MIN_PRIORITIES,
  Priority,
  readOwnWords,
  readPriorities
} from "../priorities"
import { tapTarget } from "../ProfileUi"

import { useAuth } from "components/auth"
import { isIssue, issueOf, issuesOn } from "components/getStarted/issues"
import { topics } from "components/homepage/TopicChips"
import { Internal } from "components/links"

import CommerceIcon from "public/SmartTagIcons/blue-variants/Commerce"
import CrimeAndLawEnforcementIcon from "public/SmartTagIcons/blue-variants/Crime-and-Law-Enforcement"
import EconomicsAndPublicFinanceIcon from "public/SmartTagIcons/blue-variants/Economics-and-Public-Finance"
import EducationIcon from "public/SmartTagIcons/blue-variants/Education"
import EmergencyManagementIcon from "public/SmartTagIcons/blue-variants/Emergency-Management"
import EnergyIcon from "public/SmartTagIcons/blue-variants/Energy"
import EnvironmentalProtectionIcon from "public/SmartTagIcons/blue-variants/Environmental-Protection"
import FamiliesIcon from "public/SmartTagIcons/blue-variants/Families"
import FoodDrugsAndAlcoholIcon from "public/SmartTagIcons/blue-variants/Food-Drugs-and-Alcohol"
import GovernmentOperationsAndElectionsIcon from "public/SmartTagIcons/blue-variants/Government-Operations-and-Elections"
import HealthcareIcon from "public/SmartTagIcons/blue-variants/Healthcare"
import HousingAndCommunityDevelopmentIcon from "public/SmartTagIcons/blue-variants/Housing-and-Community-Development"
import ImmigrantsAndForeignNationalsIcon from "public/SmartTagIcons/blue-variants/Immigrants-and-Foreign-Nationals"
import LaborAndEmploymentIcon from "public/SmartTagIcons/blue-variants/Labor-and-Employment"
import LawAndJudiciaryIcon from "public/SmartTagIcons/blue-variants/Law-and-Judiciary"
import PublicAndNaturalResourcesIcon from "public/SmartTagIcons/blue-variants/Public-and-Natural-Resources"
import SocialServicesIcon from "public/SmartTagIcons/blue-variants/Social-Services"
import SportsAndRecreationIcon from "public/SmartTagIcons/blue-variants/Sports-and-Recreation"
import TaxationIcon from "public/SmartTagIcons/blue-variants/Taxation"
import TechnologyAndCommunicationsIcon from "public/SmartTagIcons/blue-variants/Technology-and-Communications"
import TransportationAndPublicWorksIcon from "public/SmartTagIcons/blue-variants/Transportation-and-Public-Works"

const SVG_MAP = {
  commerce: <CommerceIcon width="24" height="24" />,
  crime: <CrimeAndLawEnforcementIcon width="24" height="24" />,
  economics: <EconomicsAndPublicFinanceIcon width="24" height="24" />,
  education: <EducationIcon width="24" height="24" />,
  emergency: <EmergencyManagementIcon width="24" height="24" />,
  energy: <EnergyIcon width="24" height="24" />,
  environment: <EnvironmentalProtectionIcon width="24" height="24" />,
  families: <FamiliesIcon width="24" height="24" />,
  fda: <FoodDrugsAndAlcoholIcon width="24" height="24" />,
  government: <GovernmentOperationsAndElectionsIcon width="24" height="24" />,
  healthcare: <HealthcareIcon width="24" height="24" />,
  housing: <HousingAndCommunityDevelopmentIcon width="24" height="24" />,
  immigrants: <ImmigrantsAndForeignNationalsIcon width="24" height="24" />,
  labor: <LaborAndEmploymentIcon width="24" height="24" />,
  law: <LawAndJudiciaryIcon width="24" height="24" />,
  publicResources: <PublicAndNaturalResourcesIcon width="24" height="24" />,
  social: <SocialServicesIcon width="24" height="24" />,
  sports: <SportsAndRecreationIcon width="24" height="24" />,
  taxation: <TaxationIcon width="24" height="24" />,
  technology: <TechnologyAndCommunicationsIcon width="24" height="24" />,
  transportation: <TransportationAndPublicWorksIcon width="24" height="24" />
}

export type IconType = keyof typeof SVG_MAP

/** Each topic icon's name, as a key in the `common` wording file. */
const ICON_LABELS: Record<IconType, string> = {
  commerce: "bill.icon.commerce",
  crime: "bill.icon.crime_and_law_enforcement",
  economics: "bill.icon.economics_and_public_finance",
  education: "bill.icon.education",
  emergency: "bill.icon.emergency_management",
  energy: "bill.icon.energy",
  environment: "bill.icon.environmental_protection",
  families: "bill.icon.families",
  fda: "bill.icon.food_drugs_and_alcohol",
  government: "bill.icon.government_operations_and_elections",
  healthcare: "bill.icon.healthcare",
  housing: "bill.icon.housing_and_community_development",
  immigrants: "bill.icon.immigrants_and_foreign_nationals",
  labor: "bill.icon.labor_and_employment",
  law: "bill.icon.law_and_judiciary",
  publicResources: "bill.icon.public_and_natural_resources",
  social: "bill.icon.social_services",
  sports: "bill.icon.sports_and_recreation",
  taxation: "bill.icon.taxation",
  technology: "bill.icon.technology_and_communications",
  transportation: "bill.icon.transportation_and_public_works"
}

function isIcon(key: string): key is IconType {
  return key in SVG_MAP
}

/** Shown for a priority that has a name but no topic icon. */
function GenericIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 21V4h11l-2 4 2 4H6"
        stroke="#1a3185"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** An issue is drawn with the icon of the homepage topic it is under. */
function IssueIcon({ issue }: { issue: string }) {
  const topic = isIssue(issue)
    ? topics.find(t => t.key === issueOf(issue).topic)
    : undefined
  return topic ? (
    <FontAwesomeIcon icon={topic.icon} color="#1a3185" fixedWidth />
  ) : (
    <GenericIcon />
  )
}

/** A priority's issue where it has one, and otherwise its topic tag. */
function PriorityIcon({ icon, issue }: { icon: string; issue?: string }) {
  if (issue && isIssue(issue)) return <IssueIcon issue={issue} />
  return isIcon(icon) ? SVG_MAP[icon] : <GenericIcon />
}

/** Where an issue's page is, for a session. */
const issuePageHref = (court: number, issue: string) =>
  `/issues/${court}/${issue}`

const IconBlock = styled.div`
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: #d1d6e7;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  flex: none;
`

const PriorityBlock = styled(TabBlock)`
  border-left: 4px solid #1a3185;
  margin-bottom: 10px;
  padding: 14px 16px;
`

const PriorityBlockAlt = styled(TabBlock)`
  background: #fff;
  border-radius: 8px;
  padding: 14px;
  border-top: 3px solid #1a3185;
  height: 100%;
  margin-bottom: 0;
`

const PriorityDesc = styled.div`
  font-size: 12px;
  color: #6c757d;
  line-height: 1.5;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`

const PriorityTitle = styled.div`
  font-size: 10px;
  font-weight: 700;
  color: #0b0a3e;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 6px;
`

const PriorityTitleAlt = styled.div`
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #6c757d;
  margin: 16px 0 8px;
`

const PriorityTitleAlt2 = styled.div`
  font-size: 13px;
  font-weight: 700;
  color: #0b0a3e;
  margin-bottom: 3px;
  overflow-wrap: anywhere;

  &::first-letter {
    text-transform: uppercase;
  }
`

const PriorityWords = styled.div`
  font-size: 14px;
  color: #212529;
  line-height: 1.75;
  font-style: italic;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`

const PriorityIssueLink = styled(Internal)`
  display: inline-block;
  font-size: 12px;
  margin-top: 8px;
  ${tapTarget}
`

const PriorityNote = styled.p`
  font-size: 12px;
  color: #6c757d;
  margin: 10px 0 0;
`

const EmptyBlock = styled(TabBlock)`
  padding: 24px 16px;
  text-align: center;

  h3 {
    font-size: 16px;
    font-weight: 700;
    color: #0b0a3e;
    margin: 0 0 6px;
  }

  p {
    font-size: 14px;
    color: #495057;
    margin: 0 auto;
    max-width: 46ch;
  }
`

const PriorityFieldset = styled.fieldset`
  border: 1px var(--maple-card-outline, #b8c0c9) solid;
  border-top: 3px solid #1a3185;
  border-radius: 8px;
  background: #fff;
  padding: 14px;
  margin-bottom: 10px;

  legend {
    float: none;
    width: auto;
    font-size: 13px;
    font-weight: 700;
    color: #0b0a3e;
    margin: 0;
  }
`

/** How the page is being looked at: read while the claim loads, by a visitor
 * to an unclaimed or a claimed page, or by the legislator whose page it is. */
export type PrioritiesViewer = "loading" | "unclaimed" | "visitor" | "owner"

/**
 * The legislator's statement and priorities as visitors see them, with a
 * plain empty state for each viewer when there is nothing yet.
 */
export function PrioritiesView({
  words,
  priorities,
  viewer,
  title,
  onEdit,
  issuesCourt
}: {
  words: string
  priorities: Priority[]
  viewer: PrioritiesViewer
  /** "Rep. Lastname", for the empty states. */
  title: string
  onEdit?: () => void
  /** The session whose issue pages a priority's issue links to; without it
   * an issue is named but not linked. */
  issuesCourt?: number
}) {
  const { t } = useTranslation("legislators")
  const { t: tCommon } = useTranslation("common")
  const { t: tIssues } = useTranslation("issues")
  const empty = !words && priorities.length === 0
  /** The name the legislator gave, or else the issue's or the topic's. */
  const nameOf = (p: Priority) =>
    p.name ||
    (p.issue && isIssue(p.issue)
      ? tIssues(`catalog.issues.${p.issue}`)
      : isIcon(p.icon)
      ? tCommon(ICON_LABELS[p.icon])
      : "")

  if (viewer === "loading") {
    return (
      <EmptyBlock>
        <p>{t("priorities.loading")}</p>
      </EmptyBlock>
    )
  }

  if (viewer === "unclaimed") {
    return (
      <EmptyBlock>
        <h3>{t("priorities.unclaimed", { title })}</h3>
        <p>{t("priorities.unclaimedDetail")}</p>
      </EmptyBlock>
    )
  }

  if (empty && viewer === "owner") {
    return (
      <EmptyBlock>
        <h3>{t("priorities.ownerEmptyTitle")}</h3>
        <p>{t("priorities.ownerEmpty")}</p>
        <Button className="mt-3" onClick={onEdit}>
          {t("priorities.add")}
        </Button>
      </EmptyBlock>
    )
  }

  if (empty) {
    return (
      <EmptyBlock>
        <p>{t("priorities.empty", { title })}</p>
      </EmptyBlock>
    )
  }

  return (
    <>
      {viewer === "owner" && (
        <div className="d-flex justify-content-end mb-2">
          <Button variant="outline-secondary" size="sm" onClick={onEdit}>
            {t("priorities.edit")}
          </Button>
        </div>
      )}

      {words && (
        <PriorityBlock>
          <PriorityTitle className="my-1">{t("inTheirOwnWords")}</PriorityTitle>
          <PriorityWords>
            <span>&ldquo;</span>
            {words}
            <span>&rdquo;</span>
          </PriorityWords>
        </PriorityBlock>
      )}

      {priorities.length > 0 && (
        <>
          <PriorityTitleAlt>{t("keyPriorities")}</PriorityTitleAlt>
          <Row as="ul" className="g-2 list-unstyled mb-0">
            {priorities.map((p, i) => (
              <Col as="li" md="4" sm="6" key={i}>
                <PriorityBlockAlt>
                  <IconBlock>
                    <PriorityIcon icon={p.icon} issue={p.issue} />
                  </IconBlock>
                  <PriorityTitleAlt2>{nameOf(p)}</PriorityTitleAlt2>
                  <PriorityDesc>{p.text}</PriorityDesc>
                  {issuesCourt !== undefined && p.issue && isIssue(p.issue) && (
                    <PriorityIssueLink
                      href={issuePageHref(issuesCourt, p.issue)}
                    >
                      {t("priorities.issueLink", {
                        issue: tIssues(`catalog.issues.${p.issue}`)
                      })}
                    </PriorityIssueLink>
                  )}
                </PriorityBlockAlt>
              </Col>
            ))}
          </Row>
        </>
      )}

      <PriorityNote>{t("priorities.note", { title })}</PriorityNote>
    </>
  )
}

type FormValues = { inTheirOwnWords: string; priorities: Priority[] }

const BLANK: Priority = { icon: "", name: "", text: "" }

/**
 * One form for the statement and all the priorities, saved together. It
 * starts with three priorities and can grow to five.
 */
export function PrioritiesForm({
  words,
  priorities,
  onSave,
  onCancel,
  byIssue = false
}: {
  words: string
  priorities: Priority[]
  onSave: (inTheirOwnWords: string, priorities: Priority[]) => Promise<void>
  onCancel: () => void
  /** Whether a priority is filed under one of MAPLE's issues, in place of
   * one of the older topic tags. */
  byIssue?: boolean
}) {
  const { t } = useTranslation("legislators")
  const { t: tCommon } = useTranslation("common")
  const { t: tIssues } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  const [failed, setFailed] = useState(false)
  const [tooFew, setTooFew] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    defaultValues: {
      inTheirOwnWords: words,
      priorities: [
        ...priorities,
        ...Array.from(
          { length: Math.max(0, MIN_PRIORITIES - priorities.length) },
          () => BLANK
        )
      ]
    }
  })
  const { fields, append, remove } = useFieldArray({
    control,
    name: "priorities"
  })
  const current = useWatch({ control, name: "priorities" })

  const onSubmit = handleSubmit(async values => {
    setFailed(false)
    setTooFew(false)
    let valid = true
    values.priorities.forEach((p, i) => {
      if (!isFilled(p)) return
      const named = byIssue
        ? Boolean(p.issue && isIssue(p.issue)) || isIcon(p.icon)
        : isIcon(p.icon)
      if (!p.name.trim() && !named) {
        setError(`priorities.${i}.name`, {
          message: t("priorities.form.nameRequired")
        })
        valid = false
      }
      if (!p.text.trim()) {
        setError(`priorities.${i}.text`, {
          message: t("priorities.form.textRequired")
        })
        valid = false
      }
    })
    if (
      ENFORCE_MIN_PRIORITIES &&
      values.priorities.filter(isFilled).length < MIN_PRIORITIES
    ) {
      setTooFew(true)
      valid = false
    }
    if (!valid) return
    try {
      await onSave(values.inTheirOwnWords, values.priorities)
    } catch {
      setFailed(true)
    }
  })

  return (
    <Form onSubmit={onSubmit} noValidate>
      <PriorityBlock>
        <Form.Group controlId="priorities-own-words">
          <Form.Label as={PriorityTitle}>
            {t("priorities.form.words")}
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={5}
            maxLength={MAX_OWN_WORDS}
            placeholder={t("priorities.form.wordsPlaceholder")}
            {...register("inTheirOwnWords")}
          />
          <Form.Text>
            {t("priorities.form.wordsHelp", { max: MAX_OWN_WORDS })}
          </Form.Text>
        </Form.Group>
      </PriorityBlock>

      <PriorityTitleAlt>{t("keyPriorities")}</PriorityTitleAlt>
      <p className="small text-body-secondary mb-2">
        {t("priorities.form.countHint")}
      </p>

      {fields.map((field, i) => {
        const nameError = errors.priorities?.[i]?.name?.message
        const textError = errors.priorities?.[i]?.text?.message
        return (
          <PriorityFieldset key={field.id}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <legend>
                {t("priorities.form.priority", { number: i + 1 })}
              </legend>
              {fields.length > MIN_PRIORITIES && (
                <Button
                  variant="link"
                  size="sm"
                  className="p-0"
                  onClick={() => remove(i)}
                >
                  {t("priorities.form.remove")}
                </Button>
              )}
            </div>

            <Row className="g-2">
              <Col md="5">
                {byIssue ? (
                  <Form.Group controlId={`priority-${i}-issue`}>
                    <Form.Label className="small mb-1">
                      {t("priorities.form.issue")}
                    </Form.Label>
                    <div className="d-flex align-items-center gap-2">
                      <IconBlock className="mb-0">
                        <PriorityIcon
                          icon={current?.[i]?.icon ?? ""}
                          issue={current?.[i]?.issue}
                        />
                      </IconBlock>
                      <Form.Select {...register(`priorities.${i}.issue`)}>
                        <option value="">{t("priorities.form.noIssue")}</option>
                        {topics.map(topic => (
                          <optgroup
                            key={topic.key}
                            label={tHome(`topics.${topic.key}`)}
                          >
                            {issuesOn(topic.key).map(issue => (
                              <option key={issue.key} value={issue.key}>
                                {tIssues(`catalog.issues.${issue.key}`)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </Form.Select>
                    </div>
                  </Form.Group>
                ) : (
                  <Form.Group controlId={`priority-${i}-icon`}>
                    <Form.Label className="small mb-1">
                      {t("priorities.form.topic")}
                    </Form.Label>
                    <div className="d-flex align-items-center gap-2">
                      <IconBlock className="mb-0">
                        <PriorityIcon icon={current?.[i]?.icon ?? ""} />
                      </IconBlock>
                      <Form.Select {...register(`priorities.${i}.icon`)}>
                        <option value="">{t("priorities.form.noTopic")}</option>
                        {Object.entries(ICON_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {tCommon(label)}
                          </option>
                        ))}
                      </Form.Select>
                    </div>
                  </Form.Group>
                )}
              </Col>
              <Col md="7">
                <Form.Group controlId={`priority-${i}-name`}>
                  <Form.Label className="small mb-1">
                    {t("priorities.form.name")}
                  </Form.Label>
                  <Form.Control
                    maxLength={MAX_PRIORITY_NAME}
                    placeholder={t("priorities.form.namePlaceholder")}
                    isInvalid={Boolean(nameError)}
                    {...register(`priorities.${i}.name`)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {nameError}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col xs="12">
                <Form.Group controlId={`priority-${i}-text`}>
                  <Form.Label className="small mb-1">
                    {t("priorities.form.text")}
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    maxLength={MAX_PRIORITY_TEXT}
                    placeholder={t("priorities.form.textPlaceholder")}
                    isInvalid={Boolean(textError)}
                    {...register(`priorities.${i}.text`)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {textError}
                  </Form.Control.Feedback>
                  <Form.Text>
                    {t("priorities.form.textHelp", { max: MAX_PRIORITY_TEXT })}
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </PriorityFieldset>
        )
      })}

      {fields.length < MAX_PRIORITIES && (
        <Button
          variant="outline-secondary"
          size="sm"
          className="mb-3"
          onClick={() => append(BLANK)}
        >
          {t("priorities.form.addAnother")}
        </Button>
      )}

      {tooFew && (
        <p className="text-danger small" role="alert">
          {t("priorities.form.tooFew")}
        </p>
      )}
      {failed && (
        <p className="text-danger small" role="alert">
          {t("priorities.form.failed")}
        </p>
      )}

      <div className="d-flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? t("priorities.form.saving")
            : t("priorities.form.save")}
        </Button>
        <Button variant="link" onClick={onCancel} disabled={isSubmitting}>
          {t("priorities.form.cancel")}
        </Button>
      </div>
    </Form>
  )
}

export function PrioritiesTab({
  claimed,
  legislatorData,
  legislatorId,
  title,
  issuesCourt
}: {
  /** Whether the page is claimed; `undefined` while that is being read. */
  claimed?: boolean
  legislatorData: any[]
  legislatorId: string
  /** "Rep. Lastname", for the empty states. */
  title: string
  /** Set where priorities are filed under MAPLE's issues: the session whose
   * issue pages they link to. */
  issuesCourt?: number
}) {
  const { user } = useAuth()
  const userResult = useProfile()
  const [editing, setEditing] = useState(false)

  // The legislator whose page this is can edit it. They see their own
  // profile as it is now, so a save shows without reloading the page.
  const pageOwner = Boolean(user?.uid && user.uid === legislatorId)
  const profile =
    pageOwner && userResult.profile ? userResult.profile : legislatorData[0]
  const words = readOwnWords(profile)
  const priorities = readPriorities(profile)

  if (pageOwner && editing) {
    return (
      <PrioritiesForm
        words={words}
        priorities={priorities}
        onSave={async (inTheirOwnWords, list) => {
          await userResult.updatePriorities(inTheirOwnWords, list)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
        byIssue={issuesCourt !== undefined}
      />
    )
  }

  return (
    <PrioritiesView
      words={words}
      priorities={priorities}
      viewer={
        pageOwner
          ? "owner"
          : claimed === undefined
          ? "loading"
          : claimed
          ? "visitor"
          : "unclaimed"
      }
      title={title}
      onEdit={() => setEditing(true)}
      issuesCourt={issuesCourt}
    />
  )
}
