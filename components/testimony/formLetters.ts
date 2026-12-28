/**
 * Form letters: the same text sent by several people, as organizations ask
 * their supporters to. A list shows such a letter once, with how many sent it
 * and who (SentBy.tsx). Totals are never taken from here: every person still
 * counts in them.
 *
 * Two pieces are the same letter where they take the same position in the
 * same words, in the same order. Capitals, spacing, punctuation and markup
 * are ignored, and so is the sender's own name at the very end, which is all
 * that differs between signed copies. A copy someone changed a word of, or
 * added a line to, is their own, and is listed on its own.
 *
 * Never part of a letter: a cosign, which is a different thing and says whose
 * words it signs; and a text too short to be one (`FORM_LETTER_MIN_LENGTH`),
 * which takes in testimony that is only an attachment.
 */

/**
 * The least a letter has to say, in letters, digits and the single spaces
 * between words: about twenty words of English. Two people can each write "I
 * support this bill and hope it passes" with no letter between them; nobody
 * arrives at the same twenty words by chance. It counts characters rather
 * than words so it works in languages written without spaces.
 */
export const FORM_LETTER_MIN_LENGTH = 120

/** How many people have to have sent a text for it to be shown once. Two is
 * enough where the words are the same: the second copy says nothing new, and
 * "Sent by 2 people" is true. */
export const FORM_LETTER_MIN_SENDERS = 2

/** What is read of a piece of testimony to tell which letter it is. */
type Piece = {
  authorUid: string
  position: string
  content?: string | null
  fullName?: string
  cosignOfId?: string | null
}

export type FormLetter<T> = {
  /** The one shown: the first of `members` in the list they came from. */
  representative: T
  /** Everyone's copies, the one shown included. One alone where nobody else
   * sent the same. */
  members: T[]
}

/** A text's words, in any script, one space between them. */
const wordsOf = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()

/** Which letter a piece of testimony is a copy of; undefined where it can't
 * be one. */
export function letterOf(piece: Piece): string | undefined {
  if (piece.cosignOfId) return
  let words = wordsOf(piece.content ?? "")
  const signature = ` ${wordsOf(piece.fullName ?? "")}`
  if (signature !== " " && words.endsWith(signature))
    words = words.slice(0, -signature.length)
  return words.length < FORM_LETTER_MIN_LENGTH
    ? undefined
    : `${piece.position}: ${words}`
}

/** A list with each form letter in it once, where its first copy was. */
export function groupFormLetters<T extends Piece>(items: T[]): FormLetter<T>[] {
  const read = items.map(item => ({ item, letter: letterOf(item) }))
  const senders = new Map<string, Set<string>>()
  for (const { item, letter } of read)
    if (letter)
      senders.set(
        letter,
        (senders.get(letter) ?? new Set()).add(item.authorUid)
      )

  const groups: FormLetter<T>[] = []
  const started = new Map<string, FormLetter<T>>()
  for (const { item, letter } of read) {
    const shared =
      letter && senders.get(letter)!.size >= FORM_LETTER_MIN_SENDERS
    const group = shared ? started.get(letter) : undefined
    if (group) {
      group.members.push(item)
      continue
    }
    const first = { representative: item, members: [item] }
    groups.push(first)
    if (shared) started.set(letter, first)
  }
  return groups
}

export type Sender = { authorUid: string; authorRole?: string }
export type SenderCount = { people: number; organizations: number }

/** How many sent some testimony: each author once, organizations apart from
 * people. */
export function countSenders(senders: Sender[]): SenderCount {
  const roles = new Map(senders.map(s => [s.authorUid, s.authorRole]))
  const organizations = [...roles.values()].filter(
    role => role === "organization"
  ).length
  return { people: roles.size - organizations, organizations }
}
