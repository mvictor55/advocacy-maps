import { useCallback, useState } from "react"
import {
  Button,
  Datagrid,
  List,
  RaRecord,
  TextField,
  Toolbar,
  WithRecord,
  useListContext,
  useListController,
  useNotify,
  useRefresh
} from "react-admin"

import {
  rejectOrganizationRequest,
  acceptOrganizationRequest
} from "components/api/upgrade-org"
import {
  acceptLegislatorRequest,
  removeLegislatorAccount
} from "components/api/upgrade-legislator"
import { Profile } from "components/db"
import { Internal } from "components/links"

import { ButtonGroup } from "@mui/material"
import { Role } from "components/auth"
import { createFakeOrg } from "components/moderation"
import { loremIpsum } from "lorem-ipsum"
import { currentGeneralCourt } from "functions/src/shared"
import { nanoid } from "nanoid"

const UserRoleToolBar = () => {
  const { data, refetch, filterValues, setFilters } = useListContext<
    Profile[] & RaRecord
  >()

  const refresh = useRefresh()

  const filterClick = (role?: Role) => {
    const newFilter = filterValues["role"] === role ? { role: "" } : { role }
    setFilters(newFilter, undefined, true)
    refresh()
  }

  const pendingCount =
    data?.filter(
      d => d.role === "pendingUpgrade" || d.role === "pendingLegislator"
    ).length ?? 0

  const fakeOrgRequest = useCallback(async () => {
    const uid = nanoid(8)
    const fullName = loremIpsum({ count: 2, units: "words" })
    const email = `${uid}@example.com`

    await createFakeOrg({ uid, fullName, email })

    if (filterValues["role"] === "organization")
      setFilters({ role: "pendingUpgrade" }, [])

    refetch()
  }, [filterValues, refetch, setFilters])

  return (
    <Toolbar sx={{ width: "100%", justifyContent: "space-between" }}>
      <div>Upgrade Requests: {pendingCount} pending upgrades</div>
      <ButtonGroup title="Show only: ">
        {[
          "pendingUpgrade",
          "organization",
          "pendingLegislator",
          "legislator"
        ].map(role => {
          return (
            <Button
              key={role}
              label={`${role}s`}
              value={role}
              variant="outlined"
              sx={{
                backgroundColor:
                  filterValues["role"] === role ? "lightblue" : ""
              }}
              onClick={() => filterClick(role as Role)}
            />
          )
        })}
        <Button
          key={"all"}
          label={"clear filter"}
          value={"all"}
          variant="outlined"
          onClick={() => filterClick()}
        />{" "}
      </ButtonGroup>

      {process.env.NEXT_PUBLIC_USE_EMULATOR && (
        <Button
          label="add fake org request"
          variant="outlined"
          onClick={fakeOrgRequest}
        />
      )}
    </Toolbar>
  )
}

export const useTrackUpdatingRow = () => {
  const [updating, setUpdating] = useState<string>()
  const [justUpdated, setJustUpdated] = useState<string>()

  const getUpdating = () => updating

  const setIsUpdating = (id: string) => {
    setUpdating(id)
  }
  const clearUpdating = () => setUpdating(undefined)

  const getJustUpdated = () => justUpdated
  const setIsJustUpdated = (id: string) => setJustUpdated(id)
  const clearJustUpdated = () => {
    setJustUpdated(undefined)
  }

  return {
    getUpdating,
    setIsUpdating,
    clearUpdating,
    getJustUpdated,
    setIsJustUpdated,
    clearJustUpdated
  }
}

export const ListProfiles = () => {
  const tracking = useTrackUpdatingRow()
  return (
    <List actions={<UserRoleToolBar />}>
      <InnerListProfiles tracking={tracking} />
    </List>
  )
}
export function InnerListProfiles({
  tracking
}: {
  tracking: ReturnType<typeof useTrackUpdatingRow>
}) {
  const { clearUpdating, getJustUpdated, setIsJustUpdated } = tracking
  const { filterValues, setFilters } = useListController()
  const refresh = useRefresh()
  const notify = useNotify()
  const { data: listed } = useListContext()

  /** How many of the accounts listed are asking for this legislator's page. */
  const requestsFor = (memberId: string) =>
    listed?.filter(
      d => d.role === "pendingLegislator" && d.memberId === memberId
    ).length ?? 0

  const getBGHighlight = (record: RaRecord) => {
    if (record.role === "pendingUpgrade") return "lightyellow"
    if (record.role === "pendingLegislator") return "lavender"
    if (record.id === getJustUpdated()) return "lightblue"
    return ""
  }

  async function handleAccept(record: any) {
    setIsJustUpdated(record.id)
    await acceptOrganizationRequest(record.id)
    clearUpdating()
    filterValues["role"] === "pendingUpgrade" &&
      setFilters({ role: "organization" }, [])
    refresh()
  }

  async function handleReject(record: any) {
    setIsJustUpdated(record.id)
    await rejectOrganizationRequest(record.id)
    clearUpdating()
    filterValues["role"] === "pendingUpgrade" && setFilters({}, [])
    refresh()
  }

  async function changeLegislator(
    record: any,
    change: (userId: string) => Promise<void>
  ) {
    try {
      await change(record.id)
      setIsJustUpdated(record.id)
    } catch (err) {
      notify((err as Error).message, { type: "error" })
    }
    clearUpdating()
    refresh()
  }

  return (
    <Datagrid
      bulkActionButtons={false}
      rowStyle={record => ({
        backgroundColor: getBGHighlight(record),
        animationName: record.id === getJustUpdated() ? "fadeOut" : "",
        animationDelay: "2s",
        animationDuration: "2s",
        animationFillMode: "forwards"
      })}
    >
      <TextField source="fullName" label="Name" />
      <TextField source="contactInfo.publicEmail" label="email" />
      <TextField source="contactInfo.publicPhone" label="phone" />
      <TextField source="contactInfo.website" label="website" />
      <WithRecord
        label="legislator"
        render={(record: Profile & RaRecord) => {
          if (!record.memberId) return <></>
          const requests = requestsFor(record.memberId)
          return (
            <>
              <Internal
                href={`/legislators/${currentGeneralCourt}/${record.memberId}`}
              >
                {record.memberId}
              </Internal>
              {/* The address the account signed up with. */}
              <div>{record.email}</div>
              {record.role === "pendingLegislator" && requests > 1 && (
                <div>{requests} requests for this legislator</div>
              )}
            </>
          )
        }}
      />
      <WithRecord
        render={(record: Profile & RaRecord) => {
          return (
            <>
              <div>{record.about}</div>
              <Internal href={`/profile?id=${record.id}`}>
                view profile
              </Internal>
            </>
          )
        }}
      />
      <TextField source="role" />
      <WithRecord
        render={record => {
          if (record.role === "pendingUpgrade") {
            return (
              <div className="d-flex gap-2">
                <Button
                  label="upgrade"
                  variant="outlined"
                  onClick={async () => await handleAccept(record)}
                />
                <Button
                  label="reject"
                  variant="outlined"
                  onClick={async () => await handleReject(record)}
                />
              </div>
            )
          }
          if (record.role === "pendingLegislator") {
            return (
              <div className="d-flex gap-2">
                <Button
                  label="approve"
                  variant="outlined"
                  onClick={() =>
                    changeLegislator(record, acceptLegislatorRequest)
                  }
                />
                <Button
                  label="reject"
                  variant="outlined"
                  onClick={() =>
                    changeLegislator(record, removeLegislatorAccount)
                  }
                />
              </div>
            )
          }
          if (record.role === "legislator") {
            return (
              <Button
                label="take page back"
                variant="outlined"
                onClick={() =>
                  changeLegislator(record, removeLegislatorAccount)
                }
              />
            )
          }
          return <div></div>
        }}
      />
    </Datagrid>
  )
}
