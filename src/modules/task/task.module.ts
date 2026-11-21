import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { TaskService } from '@/modules/task/service/task.service'
import { TaskController } from '@/modules/task/task.controller'
import { AuthModule } from '@/modules/auth/auth.module'
import { Task } from '@/modules/task/entity/task.entity'

@Module({
  imports: [AuthModule, CoupleDomainModule, TypeOrmModule.forFeature([Task])],
  controllers: [TaskController],
  providers: [TaskService],
  exports: [TaskService]
})
export class TaskModule {}
