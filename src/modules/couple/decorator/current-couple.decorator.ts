import { createParamDecorator, type ExecutionContext, HttpStatus } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import type { CoupleRequest } from '@/modules/couple/couple.types'

export const CurrentCouple = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const scope = context.switchToHttp().getRequest<CoupleRequest>().coupleContext

  if (!scope) {
    throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
  }

  return scope
})
