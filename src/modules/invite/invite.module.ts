import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { InviteService } from '@/modules/invite/service/invite.service'
import { InviteController } from '@/modules/invite/invite.controller'
import { Invite } from '@/modules/invite/entity/invite.entity'
import { AuthModule } from '@/modules/auth/auth.module'

@Module({
  imports: [AuthModule, CoupleDomainModule, TypeOrmModule.forFeature([Invite])],
  controllers: [InviteController],
  providers: [InviteService]
})
export class InviteModule {}
