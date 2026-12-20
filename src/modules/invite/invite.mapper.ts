import type { Invite } from '@/modules/invite/entity/invite.entity'
import type { InviteDto } from '@/modules/invite/dto/response.dto'
import { UserMapper } from '@/modules/user/user.mapper'

export class InviteMapper {
  static toDto(invite: Invite, userId: string): InviteDto {
    const sent = invite.senderId === userId

    return {
      id: invite.id,
      user: UserMapper.toSummaryDto(sent ? invite.receiver : invite.sender),
      type: sent ? 'sent' : 'received',
      status: invite.status,
      createdAt: invite.createdAt.toISOString(),
      updatedAt: invite.updatedAt.toISOString()
    }
  }
}
