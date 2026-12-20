import { Injectable } from '@nestjs/common'

import en from '@/core/i18n/message/en.json'
import tr from '@/core/i18n/message/tr.json'

export type MessageKey = keyof typeof en

type Language = 'en' | 'tr'

const messages: Record<Language, Record<MessageKey, string>> = { en, tr }

@Injectable()
export class I18nService {
  translate(key: string, header?: string | string[]): string {
    if (!Object.hasOwn(messages.en, key)) {
      return messages[this.language(header)]['error.internal_server_error']
    }

    return messages[this.language(header)][key as MessageKey]
  }

  private language(header?: string | string[]): Language {
    const value = Array.isArray(header) ? header.join(',') : (header ?? '')

    const preferences = value
      .split(',')
      .map((entry, index) => {
        const [rawTag, ...parameters] = entry.trim().toLowerCase().split(';')

        const quality = parameters.find((parameter) => parameter.trim().startsWith('q='))

        return {
          tag: rawTag.trim(),
          weight: quality === undefined ? 1 : Number(quality.trim().slice(2)),
          index
        }
      })
      .filter(({ weight }) => Number.isFinite(weight) && weight > 0 && weight <= 1)
      .sort((a, b) => b.weight - a.weight || a.index - b.index)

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
