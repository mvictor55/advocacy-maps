import { createContext, ReactNode, useContext } from "react"
import type { HearingSummary, MemberCommittee } from "./committees"
import type { MemberVote } from "./memberVotes"
import type { Async } from "./useProfileData"

/**
 * The public record that more than one part of a legislator's page shows:
 * their committees, those committees' hearings and their floor votes. It is
 * read once for the page and shared, so the tabs and the sidebar don't each
 * read it again.
 */
export type ProfileRecord = {
  committees: Async<MemberCommittee[]>
  hearings: Async<{ upcoming: HearingSummary[]; past: HearingSummary[] }>
  votes: Async<MemberVote[]>
}

const ProfileRecordContext = createContext<ProfileRecord | undefined>(undefined)

export function ProfileRecordProvider({
  record,
  children
}: {
  record: ProfileRecord
  children: ReactNode
}) {
  return (
    <ProfileRecordContext.Provider value={record}>
      {children}
    </ProfileRecordContext.Provider>
  )
}

/** The page's shared record, or `undefined` outside a legislator's page. */
export function useProfileRecord(): ProfileRecord | undefined {
  return useContext(ProfileRecordContext)
}
