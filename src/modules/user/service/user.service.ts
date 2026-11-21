import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import type { ExternalAuthUser } from '@/modules/auth/auth.types'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import { isUserGender } from '@/modules/user/util/user-profile.util'
import { User } from '@/modules/user/entity/user.entity'
import type { UpdateUserProfileDto } from '@/modules/user/dto/request.dto'
import { ApiException } from '@/core/exception/api.exception'
import type { UserDto } from '@/modules/user/dto/response.dto'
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
      ...this.externalProfileDetails(externalUser)
    })

    try {
      await this.users.save(user)
    } catch {
      throw new ApiException('error.user_init_failed', HttpStatus.INTERNAL_SERVER_ERROR)
    }

    return this.getCurrentUser(await this.users.findOneOrFail({ where: { id: externalUser.id } }))
  }

  async refreshCurrentUserProfile(externalUser: ExternalAuthUser): Promise<UserDto> {
    const user = await this.users.findOne({ where: { id: externalUser.id } })

    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    try {
      const result = await this.users.update(user.id, this.externalProfileDetails(externalUser))

      if (!result.affected) {
        throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
      }
    } catch (error) {
      if (error instanceof ApiException) {
        throw error
      }

      throw new ApiException('error.user_refresh_failed', HttpStatus.INTERNAL_SERVER_ERROR)
    }

    return this.getCurrentUser(await this.users.findOne({ where: { id: user.id } }))
  }

  private externalProfileDetails(externalUser: ExternalAuthUser) {
    return {
      username: externalUser.username,
      name: externalUser.profile.name?.trim() || externalUser.username,
      picture: externalUser.profile.picture ?? null,
      gender: isUserGender(externalUser.profile.gender) ? externalUser.profile.gender : null
    }
  }

  async getCurrentUser(user: User | null): Promise<UserDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const membership = await this.memberships.findForUser(user.id, true)

    return UserMapper.toUserResponse(user, membership?.couple ?? null)
  }

  async updateCurrentUserProfile(user: User | null, body: UpdateUserProfileDto): Promise<UserDto> {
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

    return this.getCurrentUser(await this.users.save(user))
  }
}
