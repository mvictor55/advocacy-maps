import { createSlice, PayloadAction } from "@reduxjs/toolkit"
import { User } from "firebase/auth"
import { Maybe } from "../db/common"
import { useAppSelector } from "../hooks"
import { Claim } from "./types"

export type AuthFlowStep =
  | "start"
  | "signIn"
  | "userSignUp"
  | "orgSignUp"
  | "legislatorSignUp"
  | "forgotPassword"
  | "verifyEmail"
  | "chooseProfileType"
  | null

export interface State {
  /** null if the user is signed out, undefined if the auth state hasn't been
   * initialized */
  user: Maybe<User>
  /** Only set if authenticated */
  claims?: Claim
  /** True iff user is signed in */
  authenticated: boolean
  authFlowStep: AuthFlowStep
  /** The legislator to start the legislator sign-up on, when it was opened
   * from that legislator's page: the member code. */
  legislatorSignUpMemberId?: string
  loading: boolean
}

const initialState: State = {
  authenticated: false,
  user: undefined,
  authFlowStep: null,
  loading: true
}

export const {
  reducer,
  actions: { authChanged, authStepChanged, legislatorSignUpRequested }
} = createSlice({
  name: "auth",
  initialState,
  reducers: {
    authChanged(
      state,
      { payload }: PayloadAction<{ user: User | null; claims?: Claim }>
    ) {
      state.user = payload.user
      state.claims = payload.claims
      state.authenticated = Boolean(payload.user)
      state.loading = false
    },
    authStepChanged(state, action: PayloadAction<AuthFlowStep>) {
      state.authFlowStep = action.payload
      if (action.payload !== "legislatorSignUp")
        state.legislatorSignUpMemberId = undefined
    },
    /** Opens the legislator sign-up with a legislator already chosen. */
    legislatorSignUpRequested(state, action: PayloadAction<string>) {
      state.authFlowStep = "legislatorSignUp"
      state.legislatorSignUpMemberId = action.payload
    }
  }
})

export const useAuth = () => useAppSelector(state => state.auth)
