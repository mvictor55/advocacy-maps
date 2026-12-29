/**
 * A legislator's priorities, as stored on their profile.
 *
 * Each priority is kept in its own fields on `/profiles/{uid}`:
 * `priorityOneIcon`, `priorityOneIssue`, `priorityOneName`,
 * `priorityOneText`, and the same for Two to Five. The icon is one of the
 * older topic tags; the issue is one of MAPLE's issues
 * (components/getStarted/issues.ts). A priority may have either, both or
 * neither, and choosing an issue leaves a stored topic tag as it was. This file reads those fields into a list and writes a list
 * back to them, so the page and the form can work with "the priorities"
 * without naming each field.
 */

import { issueNow } from "../getStarted/issues"

export const PRIORITY_SLOTS = ["One", "Two", "Three", "Four", "Five"] as const
export type PrioritySlot = (typeof PRIORITY_SLOTS)[number]

/** The page asks for three to five priorities. */
export const MIN_PRIORITIES = 3
export const MAX_PRIORITIES = PRIORITY_SLOTS.length

/**
 * Whether saving fewer than three priorities is refused. Off: the form asks
 * for three to five and saves what it is given, so an office can publish its
 * first priority and add the rest later.
 */
export const ENFORCE_MIN_PRIORITIES = false

export const MAX_OWN_WORDS = 1000
export const MAX_PRIORITY_NAME = 60
export const MAX_PRIORITY_TEXT = 250

export type Priority = {
  /** The key of a topic icon, or "" for the generic one. */
  icon: string
  /** The key of one of MAPLE's issues, or "" for none. Shown in place of
   * the topic icon where it is set. */
  issue?: string
  /** The name the legislator gave it; "" means show the topic's name. */
  name: string
  text: string
}

type StoredPriorities = { inTheirOwnWords?: unknown } & Record<string, unknown>

/** An earlier version of the form saved this stand-in text as the answer. */
const LEGACY_PLACEHOLDER = "Add your own words"

function clean(value: unknown): string {
  if (typeof value !== "string") return ""
  const text = value.trim()
  return text === LEGACY_PLACEHOLDER ? "" : text
}

/** The legislator's statement, or "" when there is none. */
export function readOwnWords(profile: StoredPriorities | undefined): string {
  return clean(profile?.inTheirOwnWords)
}

/**
 * The priorities that have something to show, in order, five at most. A slot
 * with neither a name nor text is skipped, whatever icon it holds.
 */
export function readPriorities(
  profile: StoredPriorities | undefined
): Priority[] {
  if (!profile) return []
  const priorities: Priority[] = []
  for (const slot of PRIORITY_SLOTS) {
    const name = clean(profile[`priority${slot}Name`])
    const text = clean(profile[`priority${slot}Text`])
    if (!name && !text) continue
    const saved = clean(profile[`priority${slot}Issue`])
    // One saved under an issue closed since is under the one that took it in.
    const issue = issueNow(saved) ?? saved
    priorities.push({
      icon: clean(profile[`priority${slot}Icon`]),
      ...(issue ? { issue } : {}),
      name,
      text
    })
  }
  return priorities
}

/** Whether a priority in the form has been filled in. */
export function isFilled(p: Partial<Priority> | undefined): boolean {
  return Boolean(p && (p.name?.trim() || p.text?.trim()))
}

/**
 * The profile fields for a statement and a list of priorities. Filled
 * priorities move up to the first slots; every other slot, and an empty
 * statement, is set to `cleared` so a removed priority doesn't linger.
 */
export function priorityFields<T>(
  inTheirOwnWords: string,
  priorities: Partial<Priority>[],
  cleared: T
): Record<string, string | T> {
  const filled = priorities.filter(isFilled).slice(0, MAX_PRIORITIES)
  const fields: Record<string, string | T> = {
    inTheirOwnWords: inTheirOwnWords.trim() || cleared
  }
  PRIORITY_SLOTS.forEach((slot, i) => {
    const p = filled[i]
    fields[`priority${slot}Icon`] = p?.icon?.trim() || cleared
    fields[`priority${slot}Issue`] = p?.issue?.trim() || cleared
    fields[`priority${slot}Name`] = p?.name?.trim() || cleared
    fields[`priority${slot}Text`] = p?.text?.trim() || cleared
  })
  return fields
}
