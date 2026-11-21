import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { MenstrualCyclePredictionService } from '@/modules/calendar/service/menstrual-cycle-prediction.service'
import { CalendarPeriodDetail } from '@/modules/calendar/entity/calendar-period-detail.entity'
import { PeriodTrackerService } from '@/modules/calendar/service/period-tracker.service'
import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { CalendarCommandService } from '@/modules/calendar/service/calendar-command.service'
import { CalendarController } from '@/modules/calendar/calendar.controller'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { I18nModule } from '@/core/i18n/i18n.module'
import { AuthModule } from '@/modules/auth/auth.module'
import { CalendarQueryService } from '@/modules/calendar/service/calendar-query.service'
import { PeriodQueryService } from '@/modules/calendar/service/period-query.service'
import { CalendarProjectionService } from '@/modules/calendar/service/calendar-projection.service'
import { PeriodController } from '@/modules/calendar/period.controller'
import { TaskModule } from '@/modules/task/task.module'

@Module({
  imports: [
    AuthModule,
    CoupleDomainModule,
    I18nModule,
    TaskModule,
    TypeOrmModule.forFeature([CalendarEntry, CalendarPeriodDetail])
  ],
  controllers: [CalendarController, PeriodController],
  providers: [
    CalendarCommandService,
    CalendarQueryService,
    PeriodQueryService,
    CalendarProjectionService,
    MenstrualCyclePredictionService,
    PeriodTrackerService
  ],
  exports: [CalendarQueryService, PeriodQueryService]
})
export class CalendarModule {}
