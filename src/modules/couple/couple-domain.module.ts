import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { Couple } from '@/modules/couple/entity/couple.entity'
import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { CoupleFormationService } from '@/modules/couple/service/couple-formation.service'
import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import { CoupleAccessService } from '@/modules/couple/service/couple-access.service'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'

@Module({
  imports: [TypeOrmModule.forFeature([Couple, CoupleMember])],
  providers: [CoupleMembershipService, CoupleFormationService, CoupleAccessService, CoupleGuard],
  exports: [CoupleMembershipService, CoupleFormationService, CoupleAccessService, CoupleGuard]
})
export class CoupleDomainModule {}
