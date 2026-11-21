import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { UserService } from '@/modules/user/service/user.service'
import { UserController } from '@/modules/user/user.controller'
import { AuthModule } from '@/modules/auth/auth.module'
import { User } from '@/modules/user/entity/user.entity'

@Module({
  imports: [AuthModule, CoupleDomainModule, TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService]
})
export class UserModule {}
