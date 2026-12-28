import type { SSRConfig } from "next-i18next"

type Words = Record<string, unknown>

/** The words at one place in a file of them, still where they were. */
const at = (words: Words, path: string[]): Words => {
  const [key, ...rest] = path
  if (!(key in words)) return {}
  return {
    [key]: rest.length === 0 ? words[key] : at(words[key] as Words, rest)
  }
}

/**
 * A page's translations with only the named part of some files: a
 * committee's page says a few words the issue pages and the bill page have
 * already, and their files are longer than all it says itself.
 */
export function onlyWords(
  translations: SSRConfig,
  parts: Record<string, string>
): SSRConfig {
  const i18n = translations._nextI18Next
  if (!i18n) return translations
  const store = Object.fromEntries(
    Object.entries(i18n.initialI18nStore as Record<string, Words>).map(
      ([locale, files]) => [
        locale,
        Object.fromEntries(
          Object.entries(files).map(([file, words]) => [
            file,
            parts[file] ? at(words as Words, parts[file].split(".")) : words
          ])
        )
      ]
    )
  )
  return {
    ...translations,
    _nextI18Next: { ...i18n, initialI18nStore: store as any }
  }
}
