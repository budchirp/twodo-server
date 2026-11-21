import { HttpStatus, type ValidationError } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import type { MessageKey } from '@/core/i18n/i18n.service'

export const validationMessageKeys: Readonly<Record<string, MessageKey>> = {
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
} as const

function validationDetails(errors: ValidationError[], parent = '') {
  const details: { field: string; messages: string[] }[] = []

  for (const error of errors) {
    const field = parent ? `${parent}.${error.property}` : error.property

    const messages = Object.keys(error.constraints ?? {}).map(
      (constraint) => validationMessageKeys[constraint] ?? 'validation.invalid'
    )

    if (messages.length) {
      details.push({ field, messages })
    }

    details.push(...validationDetails(error.children ?? [], field))
  }

  return details
}

export class ApiValidationException extends ApiException {
  constructor(errors: ValidationError[]) {
    super('error.validation_failed', HttpStatus.BAD_REQUEST, validationDetails(errors))
  }
}
