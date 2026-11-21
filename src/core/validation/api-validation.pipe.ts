import { ValidationPipe } from '@nestjs/common'

import { ApiValidationException } from '@/core/validation/api-validation.exception'

export function createApiValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    forbidNonWhitelisted: true,
    transform: true,
    whitelist: true,
    exceptionFactory: (errors) => new ApiValidationException(errors)
  })
}
