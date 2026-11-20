import { Couple } from '@/modules/couple/entity/couple.entity'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { CoupleFormationService } from '@/modules/couple/service/couple-formation.service'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

@Module({
  imports: [TypeOrmModule.forFeature([Couple, CoupleMember])],
  providers: [CoupleMembershipService, CoupleFormationService],
  exports: [CoupleMembershipService, CoupleFormationService]
})
export class CoupleDomainModule {}
