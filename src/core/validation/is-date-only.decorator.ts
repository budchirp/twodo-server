import { ValidateBy, type ValidationOptions } from 'class-validator'

import { parseDate } from '@/core/util/date.util'

export function IsDateOnly(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isDateString',
      validator: {
        validate: (value: unknown) => typeof value === 'string' && parseDate(value) !== null,
        defaultMessage: () => 'Value must be a valid date'
      }
    },
    options
  )
}
