import { Injectable } from '@nestjs/common'
import type { EntityManager } from 'typeorm'

import { Couple } from '@/modules/couple/entity/couple.entity'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { assertCoupleGenders } from '@/modules/couple/policy/couple-eligibility.policy'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import type { User } from '@/modules/user/entity/user.entity'

@Injectable()
export class CoupleFormationService {
  constructor(private readonly memberships: CoupleMembershipService) {}

  // Use the caller's transaction so accepting an invite and creating a couple are atomic.
  async create(sender: User, receiver: User, manager: EntityManager): Promise<Couple> {
    assertCoupleGenders(sender, receiver)

    await this.memberships.assertAvailable(sender.id, receiver.id, manager)

    const couple = await manager.save(Couple, manager.create(Couple, {}))

    await manager.save(CoupleMember, [
      manager.create(CoupleMember, { coupleId: couple.id, userId: sender.id }),
      manager.create(CoupleMember, { coupleId: couple.id, userId: receiver.id })
    ])

    return couple
  }
}
