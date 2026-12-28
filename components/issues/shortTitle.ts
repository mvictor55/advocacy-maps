/** A bill's title without the stock words most titles open with ("An Act",
 * then "relative to", "concerning" and the like, or "to"), for a proposal's
 * name where room is short: "An Act to protect ponds" is "Protect ponds".
 * The words left are the bill's own, and a proposal's page gives the title in
 * full under its name. */
export const shortTitle = (title: string) => {
  const rest = title
    .trim()
    .replace(/^an act\s+/i, "")
    .replace(
      /^(relative to|relating to|related to|concerning|regarding|to)\s+/i,
      ""
    )
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title.trim()
}
