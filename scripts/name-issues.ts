import { ISSUES } from "../functions/src/shared/issues"
import { SUB_ISSUES } from "../functions/src/shared/subIssues"
import words from "../public/locales/en/issues.json"

/** The text of mcp-server/issueNames.ts. The MCP server and the chat service
 * are built apart from the site, so they have a copy of the names. */
export const issueNamesFile = () => {
  const issues = ISSUES.map(
    ({ key }) => [key, words.catalog.issues[key]] as const
  )
  const parts = SUB_ISSUES.map(({ id, name }) => [id, name] as const)
  // As Prettier has it: quotes round a key only where it needs them.
  const entries = (of: readonly (readonly [string | number, string])[]) =>
    of.map(
      ([key, name]) =>
        `  ${/^\w+$/.test(String(key)) ? key : `"${key}"`}: ${JSON.stringify(
          name
        )}`
    )
  return `// Made by \`yarn index-sorted-bills\` from the site's own names. Don't edit it.

/** The issues' names, by key. */
export const ISSUE_NAMES: Record<string, string> = {
${entries(issues).join(",\n")}
}

/** The sub-issues' names, by number. */
export const SUB_ISSUE_NAMES: Record<string, string> = {
${entries(parts).join(",\n")}
}
`
}
