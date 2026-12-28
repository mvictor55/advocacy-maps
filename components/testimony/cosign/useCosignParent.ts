import { useAsync } from "react-async-hook"
import { loadCosignParent } from "./loadCosignParent"

const load = (authorUid?: string | null, id?: string | null) =>
  authorUid && id ? loadCosignParent(authorUid, id) : Promise.resolve(undefined)

/**
 * The testimony a cosign signs, read once. `gone` is true when it was read
 * and is no longer there.
 */
export function useCosignParent(cosign: {
  cosignOfId?: string | null
  cosignOfAuthorUid?: string | null
}) {
  const { result, loading, error } = useAsync(load, [
    cosign.cosignOfAuthorUid,
    cosign.cosignOfId
  ])
  return {
    parent: result,
    loading,
    gone: !!cosign.cosignOfId && !loading && !error && !result
  }
}
