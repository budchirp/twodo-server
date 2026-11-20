import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { CoupleService } from '@/modules/couple/service/couple.service'
import { CoupleController } from '@/modules/couple/couple.controller'
import { AuthModule } from '@/modules/auth/auth.module'
import { Module } from '@nestjs/common'

@Module({
  imports: [AuthModule, CoupleDomainModule],
  controllers: [CoupleController],
  providers: [CoupleService]
})
export class CoupleModule {}
