import { Module } from '@nestjs/common'

import { AuthModule } from '@/modules/auth/auth.module'
import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { TaskModule } from '@/modules/task/task.module'
import { NoteModule } from '@/modules/note/note.module'
import { CalendarModule } from '@/modules/calendar/calendar.module'
import { OverviewController } from '@/modules/overview/overview.controller'
import { OverviewService } from '@/modules/overview/service/overview.service'

@Module({
  imports: [AuthModule, CoupleDomainModule, TaskModule, NoteModule, CalendarModule],
  controllers: [OverviewController],
  providers: [OverviewService]
})
export class OverviewModule {}
