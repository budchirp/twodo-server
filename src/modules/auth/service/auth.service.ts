import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Repository } from 'typeorm'

import type { AuthContext, ExternalAuthUser } from '@/modules/auth/auth.types'
import { ApiException } from '@/core/exception/api.exception'
import { User } from '@/modules/user/entity/user.entity'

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

    const externalUser = await this.fetchExternalUser(authorization)

    const user = await this.users.findOne({ where: { id: externalUser.id } })

    return { externalUser, user }
  }

  private async fetchExternalUser(authorization: string): Promise<ExternalAuthUser> {
    const controller = new AbortController()

    const timeout = setTimeout(
      () => controller.abort(),
      this.config.getOrThrow<number>('TIMEOUT_MS')
    )

    let response: Response

    try {
      response = await fetch(`${this.config.getOrThrow<string>('API_URL')}/user`, {
        headers: { Authorization: authorization },
        signal: controller.signal
      })
    } catch {
      throw new ApiException('error.auth_server_unavailable', HttpStatus.SERVICE_UNAVAILABLE)
    } finally {
      clearTimeout(timeout)
    }

    if (!response.ok) {
      throw new ApiException('error.unauthorized', HttpStatus.UNAUTHORIZED)
    }

    const body: unknown = await response.json().catch(() => null)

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
        name: typeof profile?.name === 'string' ? profile.name : null,
        picture: typeof pictureUrl === 'string' ? pictureUrl : null,
        gender: typeof profile?.gender === 'string' ? profile.gender : null
      }
    }
  }
}
