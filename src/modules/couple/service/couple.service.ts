import { HttpStatus, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'

import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import type { UpdateCoupleDto } from '@/modules/couple/dto/request.dto'
import { parseDate, today } from '@/core/util/date.util'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { ApiException } from '@/core/exception/api.exception'
import { logError } from '@/core/util/error.util'
import type { User } from '@/modules/user/entity/user.entity'
import { Couple } from '@/modules/couple/entity/couple.entity'
import type { CoupleDto } from '@/modules/couple/dto/response.dto'
import { CoupleMapper } from '@/modules/couple/couple.mapper'

@Injectable()
export class CoupleService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly memberships: CoupleMembershipService
  ) {}

  async get(user: User | null): Promise<CoupleDto | null> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const membership = await this.memberships.lookup(user.id, true)

    return membership ? CoupleMapper.toDto(membership.couple) : null
  }

  async update(user: User | null, body: UpdateCoupleDto): Promise<CoupleDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const date = body.relationshipStartDate

    if (date !== undefined && date !== null && (!parseDate(date) || date > today())) {
      throw new ApiException('error.invalid_relationship_start_date', HttpStatus.BAD_REQUEST)
    }

    await this.dataSource.transaction(async (manager) => {
      const membership = await manager.findOne(CoupleMember, { where: { userId: user.id } })

      if (!membership) {
        throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
      }

      if (date !== undefined) {
        await manager.update(Couple, { id: membership.coupleId }, { startDate: date })
      }
    })

    const couple = await this.get(user)

    if (!couple) {
      throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
    }

    return couple
  }

  async leave(user: User | null): Promise<null> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        const membership = await manager.findOne(CoupleMember, { where: { userId: user.id } })

        if (!membership) {
          return
        }

        const coupleId = membership.coupleId

        await manager.delete(CoupleMember, { id: membership.id })

        if ((await manager.count(CoupleMember, { where: { coupleId } })) === 0) {
          await manager.delete(Couple, { id: coupleId })
        }
      })
    } catch (error) {
      logError(CoupleService.name, error)

      throw new ApiException(
        'error.leave_couple_failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
        null,
        error
      )
    }

    return null
  }
}
