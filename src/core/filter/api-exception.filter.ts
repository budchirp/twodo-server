import { Catch, HttpException, HttpStatus, Injectable } from '@nestjs/common'
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common'
import type { Request, Response } from 'express'

import { ApiValidationException } from '@/core/validation/api-validation.exception'
import { ApiException } from '@/core/exception/api.exception'
import type { MessageKey } from '@/core/i18n/i18n.service'
import { I18nService } from '@/core/i18n/i18n.service'
import { logError } from '@/core/util/error.util'
import { slugify } from '@/core/util/slugify'

const statuses: Partial<Record<HttpStatus, MessageKey>> = {
  [HttpStatus.BAD_REQUEST]: 'error.bad_request',
  [HttpStatus.UNAUTHORIZED]: 'error.unauthorized',
  [HttpStatus.FORBIDDEN]: 'error.forbidden',
  [HttpStatus.NOT_FOUND]: 'error.route_not_found',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'error.method_not_allowed',
  [HttpStatus.REQUEST_TIMEOUT]: 'error.request_timeout',
  [HttpStatus.CONFLICT]: 'error.conflict',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'error.payload_too_large',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'error.unsupported_media_type',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'error.unprocessable_entity',
  [HttpStatus.TOO_MANY_REQUESTS]: 'error.too_many_requests',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'error.service_unavailable',
  [HttpStatus.GATEWAY_TIMEOUT]: 'error.gateway_timeout'
}

@Catch()
@Injectable()
export class ApiExceptionFilter implements ExceptionFilter {
  constructor(private readonly i18n: I18nService) {}

  catch(error: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp()

    const request = context.getRequest<Request>()

    const response = context.getResponse<Response>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR

    let messageKey: MessageKey = 'error.internal_server_error'

    let data: unknown = null

    if (error instanceof ApiException) {
      status = error.getStatus()

      messageKey = error.messageKey

      data =
        error instanceof ApiValidationException
          ? error.data.map((detail) => ({
              field: detail.field,
              messages: detail.messages.map((key) =>
                this.i18n.translate(key, request.headers['accept-language'])
              )
            }))
          : error.data
    } else if (error instanceof HttpException) {
      status = error.getStatus()

      messageKey = statuses[status] ?? 'error.internal_server_error'
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      logError(ApiExceptionFilter.name, error)
    }

    response.status(status).json({
      error: true,
      code: slugify(messageKey),
      message: this.i18n.translate(messageKey, request.headers['accept-language']),
      data
    })
  }
}
