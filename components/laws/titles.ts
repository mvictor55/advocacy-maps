/** A title's words alone, to compare two that differ in capitals, spaces or
 * punctuation: the Legislature prints an act's title in capitals. */
export const onlyWords = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
