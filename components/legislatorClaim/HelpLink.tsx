import { ReactNode } from "react"

/** For <Trans>, which passes the address in as the children. */
export const HelpLink = ({ children }: { children?: ReactNode }) => (
  <a href="mailto:info@mapletestimony.org">{children}</a>
)
