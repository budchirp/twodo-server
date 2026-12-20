import { HttpStatus, type ValidationError } from '@nestjs/common'

import type { MessageKey } from '@/core/i18n/i18n.service'
import { ApiException } from '@/core/exception/api.exception'

const validationKeys: Readonly<Record<string, MessageKey>> = {
  isBoolean: 'validation.is_boolean',
  isString: 'validation.is_string',
  isNotEmpty: 'validation.is_not_empty',
  isEnum: 'validation.is_enum',
  isArray: 'validation.is_array',
  isDateString: 'validation.is_date_string',
  matches: 'validation.matches',
  maxLength: 'validation.max_length',
  nestedValidation: 'validation.nested',
  whitelistValidation: 'validation.whitelist',
  unknownValue: 'validation.invalid'
}

function details(errors: ValidationError[], parent = '') {
  const result: { field: string; messages: MessageKey[] }[] = []

  for (const error of errors) {
    const field = parent ? `${parent}.${error.property}` : error.property

    const messages = Object.keys(error.constraints ?? {}).map(
      (key) => validationKeys[key] ?? 'validation.invalid'
    )

    if (messages.length) {
      result.push({ field, messages })
    }

    result.push(...details(error.children ?? [], field))
  }

  return result
}

export class ApiValidationException extends ApiException {
  constructor(errors: ValidationError[]) {
    super('error.validation_failed', HttpStatus.BAD_REQUEST, details(errors))
  }

  declare readonly data: { field: string; messages: MessageKey[] }[]
}
