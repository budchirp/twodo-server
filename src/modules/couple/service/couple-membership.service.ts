import { HttpStatus, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type EntityManager, In, type Repository } from 'typeorm'

import { ApiException } from '@/core/exception/api.exception'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'

@Injectable()
export class CoupleMembershipService {
  constructor(
    @InjectRepository(CoupleMember)
    private readonly memberships: Repository<CoupleMember>
  ) {}

  lookup(userId: string, couple = false): Promise<CoupleMember | null> {
    return this.memberships.findOne({
      where: { userId },
      relations: couple ? { couple: { members: { user: true } } } : undefined
    })
  }

  contains(userId: string, coupleId: string, manager: EntityManager): Promise<boolean> {
    return manager.exists(CoupleMember, { where: { userId, coupleId } })
  }

  async validate(senderId: string, receiverId: string, manager: EntityManager): Promise<void> {
    const memberships = await manager.find(CoupleMember, {
      where: { userId: In([senderId, receiverId]) }
    })

    if (memberships.some((member) => member.userId === senderId)) {
      throw new ApiException('error.sender_in_couple', HttpStatus.CONFLICT)
    }

    if (memberships.some((member) => member.userId === receiverId)) {
      throw new ApiException('error.receiver_in_couple', HttpStatus.CONFLICT)
    }
  }
}
