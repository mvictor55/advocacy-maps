/** A stretch of an answer, naming the bill it cites where it is a citation. */
export type AnswerPart = { text: string; bill?: string }

/**
 * An answer cut at its citations. The model cites a bill by the tag its
 * record carries, such as [S.867]; each becomes a part naming the bill's id
 * (S867) so the page can link it. Anything else in brackets stays text.
 */
export function splitCitations(answer: string): AnswerPart[] {
  return answer
    .split(/(\[[HS]\.\d+\])/g)
    .filter(Boolean)
    .map(part => {
      const m = /^\[([HS])\.(\d+)\]$/.exec(part)
      return m
        ? { text: `${m[1]}.${m[2]}`, bill: `${m[1]}${m[2]}` }
        : { text: part }
    })
}
