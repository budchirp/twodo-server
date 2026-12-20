import type { Couple } from '@/modules/couple/entity/couple.entity'
import type { CoupleDto } from '@/modules/couple/dto/response.dto'
import { UserMapper } from '@/modules/user/user.mapper'

export class CoupleMapper {
  static toDto(couple: Couple): CoupleDto {
    return {
      id: couple.id,
      relationshipStartDate: couple.startDate,
      users: couple.members.map((member) => UserMapper.toSummaryDto(member.user)),
      createdAt: couple.createdAt.toISOString(),
      updatedAt: couple.updatedAt.toISOString()
    }
  }
}
