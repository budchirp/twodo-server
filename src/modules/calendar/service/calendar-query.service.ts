import { HttpStatus, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Between, type Repository } from 'typeorm'

import { CalendarActivityType } from '@/modules/calendar/entity/calendar.enums'
import { ApiException } from '@/core/exception/api.exception'
import { addDays, daysBetween, parseDate, today } from '@/core/util/date.util'
import type { CoupleContext } from '@/modules/couple/couple.types'
import type { ListCalendarEntriesDto } from '@/modules/calendar/dto/request.dto'
import type {
  CalendarEntryDto,
  ItemDto,
  CalendarViewDto
} from '@/modules/calendar/dto/response.dto'
import { CalendarMapper } from '@/modules/calendar/calendar.mapper'
import { CalendarProjectionService } from '@/modules/calendar/service/calendar-projection.service'
import { PeriodQueryService } from '@/modules/calendar/service/period-query.service'
import { TaskService } from '@/modules/task/service/task.service'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'

@Injectable()
export class CalendarQueryService {
  constructor(
    @InjectRepository(CalendarEntry) private readonly entries: Repository<CalendarEntry>,
    private readonly periods: PeriodQueryService,
    private readonly projections: CalendarProjectionService,
    private readonly tasks: TaskService
  ) {}

  async view(
    context: CoupleContext,
    query: ListCalendarEntriesDto,
    language?: string | string[]
  ): Promise<CalendarViewDto> {
    const date = query.date ?? today()

    const startDate = query.startDate ?? date

    const endDate = query.endDate ?? addDays(startDate, 30)

    const [entries, tasks, summary] = await Promise.all([
      this.list(context, startDate, endDate),
      this.tasks.dated(context, startDate, endDate),
      this.periods.summary(context, date, language)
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
          this.identifier(a).localeCompare(this.identifier(b))
      ),
      prediction: summary.prediction,
      projections: this.projections.project(summary.prediction, startDate, endDate, language)
    }
  }

  async list(
    context: CoupleContext,
    startDate: string,
    endDate: string
  ): Promise<CalendarEntryDto[]> {
    if (
      !parseDate(startDate) ||
      !parseDate(endDate) ||
      startDate > endDate ||
      daysBetween(startDate, endDate) > 366
    ) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }

    const entries = await this.entries.find({
      where: { coupleId: context.couple.id, date: Between(startDate, endDate) },
      relations: { creator: true, period: true },
      order: { date: 'ASC', createdAt: 'ASC', id: 'ASC' }
    })

    return entries.map(CalendarMapper.toDto)
  }

  async get(context: CoupleContext, id: string): Promise<CalendarEntryDto> {
    const entry = await this.entries.findOne({
      where: { id, coupleId: context.couple.id },
      relations: { creator: true, period: true }
    })

    if (!entry) {
      throw new ApiException('error.calendar_entry_not_found', HttpStatus.NOT_FOUND)
    }

    return CalendarMapper.toDto(entry)
  }

  async overview(context: CoupleContext | null, date: string, windowEnd: string) {
    if (!context) {
      return { todayEntries: [], upcomingEvents: [] }
    }

    const entries = await this.list(context, date, windowEnd)

    return {
      todayEntries: entries.filter((entry) => entry.date === date),
      upcomingEvents: entries
        .filter((entry) => entry.type === CalendarActivityType.Event && entry.date > date)
        .slice(0, 5)
    }
  }

  private identifier(entry: ItemDto): string {
    return entry.type === 'task' ? entry.task.id : entry.id
  }
}
