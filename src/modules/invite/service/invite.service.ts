import { DataSource, type Repository } from 'typeorm'
import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'

import type { CreateInviteDto, HandleInviteDto } from '@/modules/invite/dto/request.dto'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import { CoupleFormationService } from '@/modules/couple/service/couple-formation.service'
import { assertCoupleGenders } from '@/modules/couple/policy/couple-eligibility.policy'
import { Invite, InviteStatus } from '@/modules/invite/entity/invite.entity'
import { InviteAction } from '@/modules/invite/dto/request.dto'
import { ApiException } from '@/core/exception/api.exception'
import { logError } from '@/core/util/error.util'
import type { InviteDto } from '@/modules/invite/dto/response.dto'
import { User } from '@/modules/user/entity/user.entity'
import { InviteMapper } from '@/modules/invite/invite.mapper'

@Injectable()
export class InviteService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Invite)
    private readonly invites: Repository<Invite>,
    private readonly memberships: CoupleMembershipService,
    private readonly formation: CoupleFormationService
  ) {}

  async list(user: User | null): Promise<InviteDto[]> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const invites = await this.invites.find({
      where: [{ senderId: user.id }, { receiverId: user.id }],
      relations: { sender: true, receiver: true },
      order: { createdAt: 'DESC' }
    })

    return invites.map((invite) => InviteMapper.toDto(invite, user.id))
  }

  async create(user: User | null, body: CreateInviteDto): Promise<InviteDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    return this.dataSource.transaction(async (manager) => {
      const sender = await manager.findOne(User, { where: { id: user.id } })

      const receiver = await manager.findOne(User, { where: { username: body.username } })

      if (!sender || !receiver) {
        throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
      }

      if (receiver.id === sender.id) {
        throw new ApiException('error.self_invite', HttpStatus.BAD_REQUEST)
      }

      assertCoupleGenders(sender, receiver)

      await this.memberships.validate(sender.id, receiver.id, manager)

      const duplicate = await manager.findOne(Invite, {
        where: [
          { senderId: sender.id, receiverId: receiver.id, status: InviteStatus.Pending },
          { senderId: receiver.id, receiverId: sender.id, status: InviteStatus.Pending }
        ]
      })

      if (duplicate) {
        throw new ApiException('error.duplicate_invite', HttpStatus.CONFLICT)
      }

      const invite = manager.create(Invite, {
        senderId: sender.id,
        receiverId: receiver.id,
        status: InviteStatus.Pending
      })

      try {
        await manager.save(Invite, invite)
      } catch (error) {
        logError(InviteService.name, error)

        throw new ApiException(
          'error.invite_send_failed',
          HttpStatus.INTERNAL_SERVER_ERROR,
          null,
          error
        )
      }

      invite.sender = sender

      invite.receiver = receiver

      return InviteMapper.toDto(invite, user.id)
    })
  }

  async handle(user: User | null, id: string, body: HandleInviteDto): Promise<null> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    return this.dataSource.transaction(async (manager) => {
      const invite = await manager.findOne(Invite, {
        where: { id },
        relations: { sender: true, receiver: true }
      })

      if (!invite) {
        throw new ApiException('error.invite_not_found', HttpStatus.NOT_FOUND)
      }

      if (invite.receiverId !== user.id) {
        throw new ApiException('error.not_invite_receiver', HttpStatus.FORBIDDEN)
      }

      if (invite.status !== InviteStatus.Pending) {
        throw new ApiException('error.invite_not_pending', HttpStatus.CONFLICT)
      }

      if (body.action === InviteAction.Reject) {
        invite.status = InviteStatus.Rejected

        await manager.save(Invite, invite)

        return null
      }

      await this.formation.create(invite.sender, invite.receiver, manager)

      invite.status = InviteStatus.Accepted

      await manager.save(Invite, invite)

      return null
    })
  }
}
