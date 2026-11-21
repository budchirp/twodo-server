import { HttpStatus, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type EntityManager, In, type Repository } from 'typeorm'

import { ApiException } from '@/core/exception/api.exception'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'

@Injectable()
export class CoupleMembershipService {
  constructor(
    @InjectRepository(CoupleMember)
    private readonly members: Repository<CoupleMember>
  ) {}

  findForUser(userId: string, includeCouple = false): Promise<CoupleMember | null> {
    return this.members.findOne({
      where: { userId },
      relations: includeCouple ? { couple: { members: { user: true } } } : undefined
    })
  }

  async requireForUser(userId: string, messageKey: string): Promise<CoupleMember> {
    const membership = await this.findForUser(userId)

    if (!membership) {
      throw new ApiException(messageKey, HttpStatus.FORBIDDEN)
    }

    return membership
  }

  async hasMember(userId: string, coupleId: string, manager: EntityManager): Promise<boolean> {
    return manager.exists(CoupleMember, { where: { userId, coupleId } })
  }

  async assertAvailable(
    senderId: string,
    receiverId: string,
    manager: EntityManager
  ): Promise<void> {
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
