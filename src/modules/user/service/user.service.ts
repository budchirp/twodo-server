import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import type { ExternalAuthUser } from '@/modules/auth/auth.types'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import { isUserGender } from '@/modules/user/util/user-profile.util'
import type { UpdateUserProfileDto } from '@/modules/user/dto/request.dto'
import { ApiException } from '@/core/exception/api.exception'
import { logError } from '@/core/util/error.util'
import type { UserDto } from '@/modules/user/dto/response.dto'
import { User } from '@/modules/user/entity/user.entity'
import { UserMapper } from '@/modules/user/user.mapper'

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly memberships: CoupleMembershipService
  ) {}

  async initialize(externalUser: ExternalAuthUser): Promise<UserDto> {
    const user = this.users.create({
      id: externalUser.id,
      ...this.profile(externalUser)
    })

    try {
      await this.users.save(user)
    } catch (error) {
      logError(UserService.name, error)

      throw new ApiException(
        'error.user_init_failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
        null,
        error
      )
    }

    return this.get(await this.users.findOne({ where: { id: externalUser.id } }))
  }

  async refresh(externalUser: ExternalAuthUser): Promise<UserDto> {
    const user = await this.users.findOne({ where: { id: externalUser.id } })

    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const result = await this.users
      .update(user.id, this.profile(externalUser))
      .catch((error: unknown) => {
        logError(UserService.name, error)

        throw new ApiException(
          'error.user_refresh_failed',
          HttpStatus.INTERNAL_SERVER_ERROR,
          null,
          error
        )
      })

    if (!result.affected) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    return this.get(await this.users.findOne({ where: { id: user.id } }))
  }

  private profile(external: ExternalAuthUser) {
    return {
      username: external.username,
      name: external.profile.name?.trim() || external.username,
      picture: external.profile.picture ?? null,
      gender: isUserGender(external.profile.gender) ? external.profile.gender : null
    }
  }

  async get(user: User | null): Promise<UserDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const membership = await this.memberships.lookup(user.id, true)

    return UserMapper.toDto(user, membership?.couple ?? null)
  }

  async update(user: User | null, body: UpdateUserProfileDto): Promise<UserDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const name = body.name.trim()

    if (!name) {
      throw new ApiException('error.invalid_profile_data', HttpStatus.BAD_REQUEST)
    }

    if (!isUserGender(body.gender)) {
      throw new ApiException('error.invalid_gender', HttpStatus.BAD_REQUEST)
    }

    user.name = name

    user.gender = body.gender

    return this.get(await this.users.save(user))
  }
}
