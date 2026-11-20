import en from '@/core/i18n/message/en.json'
import tr from '@/core/i18n/message/tr.json'
import { Injectable } from '@nestjs/common'

export type MessageKey = keyof typeof en
const messages = { en, tr: tr satisfies Record<MessageKey, string> }
type Language = keyof typeof messages

@Injectable()
export class I18nService {
  translate(key: string, acceptLanguage?: string | string[]): string {
    const lang = this.languageFromHeader(acceptLanguage)
    if (!Object.hasOwn(messages.en, key)) return messages[lang]['error.internal_server_error']
    return messages[lang][key] ?? messages.en[key]
  }

  private languageFromHeader(acceptLanguage?: string | string[]): Language {
    const raw = Array.isArray(acceptLanguage) ? acceptLanguage.join(',') : acceptLanguage
    const preferences = (raw ?? '')
      .split(',')
      .map((entry) => {
        const [tag, ...parameters] = entry.trim().toLowerCase().split(';')
        const quality = parameters.find((parameter) => parameter.trim().startsWith('q='))
        const weight = quality === undefined ? 1 : Number(quality.trim().slice(2))
        return { tag: tag.trim(), weight }
      })
      .filter(({ weight }) => Number.isFinite(weight) && weight > 0 && weight <= 1)
      .sort((a, b) => b.weight - a.weight)

    for (const { tag } of preferences) {
      const language = tag.split('-')[0]
      if (language === 'en' || language === 'tr') return language
      if (tag === '*') return 'en'
    }
    return 'en'
  }
}
