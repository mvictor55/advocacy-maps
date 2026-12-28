const PRODUCTION_PROJECT = "digital-testimony-prod"

export const isProduction = () =>
  process.env.GCLOUD_PROJECT === PRODUCTION_PROJECT

/**
 * Whether a person may cosign testimony on a bill, as they already can on a
 * committee of conference. The website's feature flags do not reach Cloud
 * Functions, so this is set per project in `functions/.env.<project>` as
 * `BILL_COSIGNS`. Anything but "on" keeps cosigning to conferences only.
 */
export const billCosignsEnabled = () => process.env.BILL_COSIGNS === "on"
