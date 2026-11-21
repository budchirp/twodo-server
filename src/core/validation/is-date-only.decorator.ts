import { ValidateBy, type ValidationOptions } from 'class-validator'

import { parseDateString } from '@/core/util/date.util'

export function IsDateOnly(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isDateString',
      validator: {
        validate: (value: unknown) => typeof value === 'string' && parseDateString(value) !== null,
        defaultMessage: () => 'Value must be a valid date'
      }
    },
    options
  )
}
