import { HttpStatus, Injectable } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import type { User } from '@/modules/user/entity/user.entity'

@Injectable()
export class CoupleAccessService {
  constructor(private readonly memberships: CoupleMembershipService) {}

  async resolve(user: User | null): Promise<CoupleContext | null> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const membership = await this.memberships.findForUser(user.id, true)

    return membership ? { user, couple: membership.couple } : null
  }

  async require(user: User | null): Promise<CoupleContext> {
    const context = await this.resolve(user)

    if (!context) {
      throw new ApiException('error.user_no_couple', HttpStatus.FORBIDDEN)
    }

    return context
  }
}
