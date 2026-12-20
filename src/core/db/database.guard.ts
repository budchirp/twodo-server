import { access } from 'node:fs/promises'

import { ConfigService } from '@nestjs/config'
import { HttpStatus, Injectable } from '@nestjs/common'
import type { CanActivate } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import { logError } from '@/core/util/error.util'

@Injectable()
export class DatabaseGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  async canActivate(): Promise<boolean> {
    const database = this.config.getOrThrow<string>('DB_PATH')

    if (database === ':memory:') {
      return true
    }

    try {
      await access(database)

      return true
    } catch (error) {
      logError(DatabaseGuard.name, error)

      throw new ApiException(
        'error.service_unavailable',
        HttpStatus.SERVICE_UNAVAILABLE,
        null,
        error
      )
    }
  }
}
