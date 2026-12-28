import { useTranslation } from "next-i18next"
import { useState, useEffect } from "react"
import styled from "styled-components"
import {
  StyledBadge,
  StyledSubSectionHeaders,
  StyledSubsectionTable,
  StyledSubsectionTableColumnData,
  StyledSubsectionTableColumnHeader
} from "../StyledComponents/BillStyledComponents"
import { TabBlock } from "components/LegislatorProfile/LegislatorComponents"
import { MemberContent } from "functions/src/members/types"
import { getFirestore, doc, getDoc } from "firebase/firestore"
import { CSSProperties } from "react"
import { supportedGeneralCourts } from "functions/src/shared/constants"
import { formatHearingDate } from "components/bill/v2/dates"
import { Internal, maple } from "components/links"
import {
  committeeHasBills,
  committeeRole,
  CommitteeRole
} from "components/LegislatorProfile/data/committeeRole"
import { useProfileRecord } from "components/LegislatorProfile/data/ProfileRecord"
import { CommitteeName } from "components/LegislatorProfile/CommitteeName"
import { tapTarget } from "components/LegislatorProfile/ProfileUi"

const HearingLink = styled(Internal)`
  ${tapTarget}
`

interface CommitteeRow {
  court: number
  code: string
  name: string
  role: CommitteeRole
  since: string
  hasBills: boolean
}

const getRoleBadgeStyle = (role: CommitteeRole): CSSProperties =>
  role !== "member"
    ? { backgroundColor: "#dcfce7", color: "#15803d" }
    : { backgroundColor: "#e2e8f0", color: "#1e293b" }

export const CommitteePositions = ({
  member
}: {
  member: MemberContent | undefined
}) => {
  const { t } = useTranslation("legislators")
  const [committees, setCommittees] = useState<CommitteeRow[]>([])
  const [loading, setLoading] = useState<boolean>(false)

  // Each committee's next hearing, where the page has read the hearings.
  const hearings = useProfileRecord()?.hearings
  const upcoming = hearings?.status === "ready" ? hearings.value.upcoming : null
  const columns = upcoming ? 4 : 3

  useEffect(() => {
    const fetchCommittees = async () => {
      if (!member?.Committees || !member?.MemberCode) {
        setCommittees([])

        return
      }

      setLoading(true)

      const db = getFirestore()

      const memberCode = member.MemberCode

      try {
        const promises = member.Committees.map(async (item: any) => {
          const courtNum = item.GeneralCourtNumber

          const code = item.CommitteeCode

          const committeeRef = doc(
            db,
            `generalCourts/${courtNum}/committees/${code}`
          )

          const committeeSnap = await getDoc(committeeRef)

          let shortName = code // Fallback

          let role: CommitteeRole = "member"

          let hasBills = false

          let courtDate = "Unknown"

          if (committeeSnap.exists()) {
            const data = committeeSnap.data()

            // The full name ("Joint Committee on Revenue") reads more
            // clearly than the short one ("Revenue (J)").
            shortName =
              data.content?.FullName || data.content?.ShortName || code

            role = committeeRole(data, memberCode)

            hasBills = committeeHasBills(data)
          }

          let sinceCourtNum = member.GeneralCourtNumber
          let historyKnown = true

          const previousCourts = supportedGeneralCourts.filter(
            courtNum => courtNum < member.GeneralCourtNumber
          )

          for (const previousCourtNum of previousCourts) {
            const historicalMemberSnap = await getDoc(
              doc(db, `generalCourts/${previousCourtNum}/members/${memberCode}`)
            )

            // A missing record is unknown history, not proof of committee absence.
            if (!historicalMemberSnap.exists()) {
              historyKnown = false
              break
            }

            const historicalCommittees =
              historicalMemberSnap.data().content?.Committees ?? []
            const wasOnCommittee = historicalCommittees.some(
              (committee: { CommitteeCode: string }) =>
                committee.CommitteeCode === code
            )

            if (!wasOnCommittee) break

            sinceCourtNum = previousCourtNum
          }

          if (!historyKnown) {
            courtDate = "Unknown"
          } else {
            const sinceCourtSnap = await getDoc(
              doc(db, `generalCourts/${sinceCourtNum}`)
            )

            if (sinceCourtSnap.exists()) {
              const courtData = sinceCourtSnap.data()
              courtDate =
                courtData.years || courtData.startDate || `${sinceCourtNum}th`
            } else {
              const startYear = sinceCourtNum * 2 + 1637
              courtDate = `${startYear}`
            }
          }

          return {
            court: courtNum,
            code,
            name: shortName,
            role,
            since: courtDate,
            hasBills
          }
        })

        const results = await Promise.all(promises)

        setCommittees(results)
      } catch (error) {
        console.error("Error loading committee positions:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchCommittees()
  }, [member?.MemberCode, member?.Committees, member?.GeneralCourtNumber])

  return (
    <div>
      <StyledSubSectionHeaders>
        {t("profiles.committeePositions.header")}
      </StyledSubSectionHeaders>
      <TabBlock>
        <StyledSubsectionTable>
          <thead>
            <tr>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.committeePositions.committee")}
              </StyledSubsectionTableColumnHeader>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.committeePositions.role")}
              </StyledSubsectionTableColumnHeader>
              <StyledSubsectionTableColumnHeader>
                {t("profiles.committeePositions.since")}
              </StyledSubsectionTableColumnHeader>
              {upcoming && (
                <StyledSubsectionTableColumnHeader>
                  {t("profiles.committeePositions.nextHearing")}
                </StyledSubsectionTableColumnHeader>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <StyledSubsectionTableColumnData colSpan={columns}>
                  {t("profiles.committeePositions.loading")}
                </StyledSubsectionTableColumnData>
              </tr>
            ) : committees.length === 0 ? (
              <tr>
                <StyledSubsectionTableColumnData colSpan={columns}>
                  {t("profiles.committeePositions.empty")}
                </StyledSubsectionTableColumnData>
              </tr>
            ) : (
              committees.map(committee => {
                const next = upcoming?.find(
                  h => h.committeeCode === committee.code
                )
                return (
                  <tr key={committee.code}>
                    <StyledSubsectionTableColumnData>
                      <CommitteeName
                        court={committee.court}
                        code={committee.code}
                        hasBills={committee.hasBills}
                      >
                        {committee.name}
                      </CommitteeName>
                    </StyledSubsectionTableColumnData>

                    <StyledSubsectionTableColumnData
                      data-label={t("profiles.committeePositions.role")}
                    >
                      <StyledBadge style={getRoleBadgeStyle(committee.role)}>
                        {t(`committeeRole.${committee.role}`)}
                      </StyledBadge>
                    </StyledSubsectionTableColumnData>

                    <StyledSubsectionTableColumnData
                      data-label={t("profiles.committeePositions.since")}
                    >
                      {committee.since}
                    </StyledSubsectionTableColumnData>

                    {upcoming && (
                      <StyledSubsectionTableColumnData
                        data-label={t(
                          "profiles.committeePositions.nextHearing"
                        )}
                      >
                        {next ? (
                          <HearingLink
                            href={maple.hearing({ eventId: next.eventId })}
                          >
                            {formatHearingDate(next.date)}
                          </HearingLink>
                        ) : (
                          t("profiles.committeePositions.noHearing")
                        )}
                      </StyledSubsectionTableColumnData>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </StyledSubsectionTable>
      </TabBlock>
    </div>
  )
}
