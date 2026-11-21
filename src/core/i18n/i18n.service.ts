import { Injectable } from '@nestjs/common'

import en from '@/core/i18n/message/en.json'
import tr from '@/core/i18n/message/tr.json'

export type MessageKey = keyof typeof en

type Language = 'en' | 'tr'

const messages: Record<Language, Record<MessageKey, string>> = { en, tr }

@Injectable()
export class I18nService {
  translate(key: string, acceptLanguage?: string | string[]): string {
    const language = this.languageFromHeader(acceptLanguage)

    if (!Object.hasOwn(messages.en, key)) {
      return messages[language]['error.internal_server_error']
    }

    return messages[language][key as MessageKey]
  }

  private languageFromHeader(acceptLanguage?: string | string[]): Language {
    const raw = Array.isArray(acceptLanguage) ? acceptLanguage.join(',') : acceptLanguage

    const preferences = (raw ?? '')
      .split(',')
      .map((entry) => {
        const [tag, ...parameters] = entry.trim().toLowerCase().split(';')

        const quality = parameters.find((parameter) => parameter.trim().startsWith('q='))

        return {
          tag: tag.trim(),
          weight: quality === undefined ? 1 : Number(quality.trim().slice(2))
        }
      })
      .filter(({ weight }) => Number.isFinite(weight) && weight > 0 && weight <= 1)
      .sort((a, b) => b.weight - a.weight)

    for (const { tag } of preferences) {
      const language = tag.split('-')[0]

      if (language === 'en' || language === 'tr') {
        return language
      }

      if (tag === '*') {
        return 'en'
      }
    }

    return 'en'
  }
}
