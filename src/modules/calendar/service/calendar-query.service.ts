import { HttpStatus, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Between, type Repository } from 'typeorm'

import { ApiException } from '@/core/exception/api.exception'
import { addDays, daysBetween, parseDateString, todayDateString } from '@/core/util/date.util'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import type { ListCalendarEntriesDto } from '@/modules/calendar/dto/request.dto'
import type {
  CalendarEntryDto,
  CalendarItem,
  CalendarViewDto
} from '@/modules/calendar/dto/response.dto'
import { CalendarMapper } from '@/modules/calendar/calendar.mapper'
import { CalendarProjectionService } from '@/modules/calendar/service/calendar-projection.service'
import { PeriodQueryService } from '@/modules/calendar/service/period-query.service'
import { TaskService } from '@/modules/task/service/task.service'

@Injectable()
export class CalendarQueryService {
  constructor(
    @InjectRepository(CalendarEntry) private readonly entries: Repository<CalendarEntry>,
    private readonly periods: PeriodQueryService,
    private readonly projections: CalendarProjectionService,
    private readonly tasks: TaskService
  ) {}

  async getView(
    context: CoupleContext,
    query: ListCalendarEntriesDto,
    language?: string | string[]
  ): Promise<CalendarViewDto> {
    const date = query.date ?? todayDateString()

    const startDate = query.startDate ?? date

    const endDate = query.endDate ?? addDays(startDate, 30)

    const [entries, tasks, summary] = await Promise.all([
      this.listSaved(context, startDate, endDate),
      this.tasks.listDated(context, startDate, endDate),
      this.periods.getSummary(context, date, language)
    ])

    return {
      date,
      entries: [
        ...entries,
        ...tasks.map((task) => ({ type: 'task' as const, date: task.dueDate as string, task }))
      ].sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.type.localeCompare(b.type) ||
          this.entryId(a).localeCompare(this.entryId(b))
      ),
      prediction: summary.prediction,
      projections: this.projections.project(summary.prediction, startDate, endDate, language)
    }
  }

  async listSaved(
    context: CoupleContext,
    startDate: string,
    endDate: string
  ): Promise<CalendarEntryDto[]> {
    if (
      !parseDateString(startDate) ||
      !parseDateString(endDate) ||
      startDate > endDate ||
      daysBetween(startDate, endDate) > 366
    ) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }

    const entries = await this.entries.find({
      where: { coupleId: context.couple.id, date: Between(startDate, endDate) },
      relations: { createdByUser: true, periodDetail: true },
      order: { date: 'ASC', createdAt: 'ASC', id: 'ASC' }
    })

    return entries.map(CalendarMapper.toCalendarEntryResponse)
  }

  async getEntry(context: CoupleContext, id: string): Promise<CalendarEntryDto> {
    const entry = await this.entries.findOne({
      where: { id, coupleId: context.couple.id },
      relations: { createdByUser: true, periodDetail: true }
    })

    if (!entry) {
      throw new ApiException('error.calendar_entry_not_found', HttpStatus.NOT_FOUND)
    }

    return CalendarMapper.toCalendarEntryResponse(entry)
  }

  async getOverview(context: CoupleContext | null, date: string, windowEnd: string) {
    if (!context) {
      return { todayEntries: [], upcomingEvents: [] }
    }

    const entries = await this.listSaved(context, date, windowEnd)

    return {
      todayEntries: entries.filter((entry) => entry.date === date),
      upcomingEvents: entries.filter((entry) => entry.date > date).slice(0, 5)
    }
  }

  private entryId(entry: CalendarItem): string {
    return entry.type === 'task' ? entry.task.id : entry.id
  }
}
