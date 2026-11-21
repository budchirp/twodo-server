import { HttpStatus, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'

import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import type { UpdateCoupleDto } from '@/modules/couple/dto/request.dto'
import { parseDateString, todayDateString } from '@/core/util/date.util'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { ApiException } from '@/core/exception/api.exception'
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

  async getCurrentCouple(user: User | null): Promise<CoupleDto | null> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const membership = await this.memberships.findForUser(user.id, true)

    return membership ? CoupleMapper.toCoupleResponse(membership.couple) : null
  }

  async updateCurrentCouple(user: User | null, body: UpdateCoupleDto): Promise<CoupleDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const date = body.relationshipStartDate

    if (
      date !== undefined &&
      date !== null &&
      (!parseDateString(date) || date > todayDateString())
    ) {
      throw new ApiException('error.invalid_relationship_start_date', HttpStatus.BAD_REQUEST)
    }

    await this.dataSource.transaction(async (manager) => {
      const membership = await manager.findOne(CoupleMember, { where: { userId: user.id } })

      if (!membership) {
        throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
      }

      if (date !== undefined) {
        await manager.update(Couple, { id: membership.coupleId }, { relationshipStartDate: date })
      }
    })

    const couple = await this.getCurrentCouple(user)

    if (!couple) {
      throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
    }

    return couple
  }

  async leaveCouple(user: User | null): Promise<null> {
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

        await manager.remove(CoupleMember, membership)

        if ((await manager.count(CoupleMember, { where: { coupleId } })) === 0) {
          await manager.delete(Couple, { id: coupleId })
        }
      })
    } catch {
      throw new ApiException('error.leave_couple_failed', HttpStatus.INTERNAL_SERVER_ERROR)
    }

    return null
  }
}
