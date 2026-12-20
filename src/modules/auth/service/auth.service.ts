import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Repository } from 'typeorm'

import type { AuthContext, ExternalAuthUser } from '@/modules/auth/auth.types'
import { ApiException } from '@/core/exception/api.exception'
import { logError } from '@/core/util/error.util'
import { User } from '@/modules/user/entity/user.entity'

const upstream = {
  timeoutMilliseconds: 5000
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User)
    private readonly users: Repository<User>
  ) {}

  async authenticate(authorization?: string): Promise<AuthContext> {
    if (!authorization?.startsWith('Bearer ')) {
      throw new ApiException('error.unauthorized', HttpStatus.UNAUTHORIZED)
    }

    const externalUser = await this.fetchProfile(authorization)

    const user = await this.users.findOne({ where: { id: externalUser.id } })

    return { externalUser, user }
  }

  private async fetchProfile(authorization: string): Promise<ExternalAuthUser> {
    const controller = new AbortController()

    const timeout = setTimeout(() => controller.abort(), upstream.timeoutMilliseconds)

    let response: Response

    try {
      response = await fetch(`${this.config.getOrThrow<string>('UNIBYTE_API_URL')}/user`, {
        headers: { Authorization: authorization },
        signal: controller.signal
      })
    } catch (error) {
      clearTimeout(timeout)
      logError(AuthService.name, error)

      throw new ApiException(
        'error.auth_server_unavailable',
        HttpStatus.SERVICE_UNAVAILABLE,
        null,
        error
      )
    }

    try {
      if (!response.ok) {
        if (
          response.status === HttpStatus.UNAUTHORIZED ||
          response.status === HttpStatus.FORBIDDEN
        ) {
          throw new ApiException('error.unauthorized', HttpStatus.UNAUTHORIZED)
        }

        throw new ApiException(
          'error.auth_server_unavailable',
          HttpStatus.SERVICE_UNAVAILABLE,
          null,
          new Error(`Auth server responded with ${response.status}`)
        )
      }

      const body: unknown = await response.json()

      const data = isRecord(body) && isRecord(body.data) ? body.data : null

      if (
        typeof data?.id !== 'string' ||
        !data.id.trim() ||
        typeof data.username !== 'string' ||
        !data.username.trim()
      ) {
        throw new ApiException('error.auth_server_error', HttpStatus.INTERNAL_SERVER_ERROR)
      }

      const profile = isRecord(data.profile) ? data.profile : {}

      const picture = profile.picture

      const pictureUrl =
        typeof picture === 'string' ? picture : isRecord(picture) ? picture.url : null

      return {
        id: data.id,
        username: data.username,
        profile: {
          name: typeof profile.name === 'string' ? profile.name : null,
          picture: typeof pictureUrl === 'string' ? pictureUrl : null,
          gender: typeof profile.gender === 'string' ? profile.gender : null
        }
      }
    } catch (error) {
      logError(AuthService.name, error)

      if (error instanceof ApiException) {
        throw error
      }

      throw new ApiException(
        'error.auth_server_error',
        HttpStatus.INTERNAL_SERVER_ERROR,
        null,
        error
      )
    } finally {
      clearTimeout(timeout)
    }
  }
}
