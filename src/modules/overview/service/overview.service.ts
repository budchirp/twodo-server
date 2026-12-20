import { HttpStatus, Injectable } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import type { ReferenceDateQueryDto } from '@/core/dto/reference-date-query.dto'
import { addDays, parseDate, today } from '@/core/util/date.util'
import { CoupleAccessService } from '@/modules/couple/service/couple-access.service'
import { relationshipDates } from '@/modules/couple/util/relationship-date.util'
import { CalendarQueryService } from '@/modules/calendar/service/calendar-query.service'
import { PeriodQueryService } from '@/modules/calendar/service/period-query.service'
import type { OverviewDto } from '@/modules/overview/dto/response.dto'
import { CoupleMapper } from '@/modules/couple/couple.mapper'
import { TaskService } from '@/modules/task/service/task.service'
import { NoteService } from '@/modules/note/service/note.service'
import type { User } from '@/modules/user/entity/user.entity'
import { UserMapper } from '@/modules/user/user.mapper'

@Injectable()
export class OverviewService {
  constructor(
    private readonly access: CoupleAccessService,
    private readonly tasks: TaskService,
    private readonly notes: NoteService,
    private readonly calendar: CalendarQueryService,
    private readonly periods: PeriodQueryService
  ) {}

  async overview(
    user: User | null,
    query: ReferenceDateQueryDto,
    language?: string | string[]
  ): Promise<OverviewDto> {
    if (!user) {
      throw new ApiException('error.user_not_found', HttpStatus.NOT_FOUND)
    }

    const date = query.date ?? today()

    if (!parseDate(date)) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }

    const windowEnd = addDays(date, 30)

    const context = await this.access.resolve(user)

    const couple = context?.couple

    const [tasks, notes, period, calendar] = await Promise.all([
      this.tasks.overview(context, date),
      this.notes.overview(context),
      context ? this.periods.summary(context, date, language) : Promise.resolve(null),
      this.calendar.overview(context, date, windowEnd)
    ])

    return {
      generatedAt: new Date().toISOString(),
      date,
      windowEndDate: windowEnd,
      user: UserMapper.toSummaryDto(user),
      couple: couple
        ? {
            ...CoupleMapper.toDto(couple),
            ...relationshipDates(couple.startDate, date),
            relationshipSummary: {
              status: couple.members.length === 2 ? 'paired' : 'waiting_for_partner',
              memberCount: couple.members.length
            }
          }
        : null,
      tasks,
      notes,
      calendar,
      period
    }
  }
}
