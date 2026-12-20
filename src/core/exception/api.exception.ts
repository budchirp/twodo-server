import { HttpException } from '@nestjs/common'

import type { MessageKey } from '@/core/i18n/i18n.service'

export class ApiException extends HttpException {
  constructor(
    readonly messageKey: MessageKey,
    status: number,
    readonly data: unknown = null,
    cause?: unknown
  ) {
    super({ messageKey, data }, status, { cause })
  }
}
