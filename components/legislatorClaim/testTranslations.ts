import translations from "../../public/locales/en/legislatorClaim.json"

/* The real wording, filled in, for these components' tests. A key from another
   file comes back as the key. */

const at = (key: string): string =>
  key.split(".").reduce<any>((node, part) => node?.[part], translations) ?? key

const t = (key: string, values: { [name: string]: string } = {}) =>
  at(key).replace(/{{(\w+)}}/g, (_, name) => values[name])

export const mockTranslations = {
  useTranslation: () => ({ t }),
  Trans: ({
    i18nKey,
    values
  }: {
    i18nKey: string
    values?: { [name: string]: string }
  }) => t(i18nKey, values).replace(/<\/?\w+>/g, "")
}
