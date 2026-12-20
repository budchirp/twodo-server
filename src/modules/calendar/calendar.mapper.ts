import type { CalendarEntryDto } from '@/modules/calendar/dto/response.dto'
import type { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { CalendarActivityType } from '@/modules/calendar/entity/calendar.enums'
import { UserMapper } from '@/modules/user/user.mapper'

export class CalendarMapper {
  static toDto(entry: CalendarEntry): CalendarEntryDto {
    const response = {
      id: entry.id,
      date: entry.date,
      type: entry.type,
      createdBy: UserMapper.toSummaryDto(entry.creator),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString()
    }

    if (entry.type === CalendarActivityType.Event) {
      return { ...response, title: entry.title ?? '' }
    }

    return {
      ...response,
      notes: entry.notes,
      period: entry.period
        ? {
            event: entry.period.event,
            flowLevel: entry.period.flow,
            symptoms: entry.period.symptoms ?? []
          }
        : null
    }
  }
}
