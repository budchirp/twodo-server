import type { CalendarEntryDto } from '@/modules/calendar/dto/response.dto'
import type { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { UserMapper } from '@/modules/user/user.mapper'
import { CalendarActivityType } from '@/modules/calendar/entity/calendar.enums'

export class CalendarMapper {
  static toCalendarEntryResponse(entry: CalendarEntry): CalendarEntryDto {
    const response = {
      id: entry.id,
      date: entry.date,
      type: entry.type,
      createdBy: UserMapper.toUserSummary(entry.createdByUser),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString()
    }

    if (entry.type === CalendarActivityType.Event) {
      return { ...response, title: entry.title ?? '' }
    }

    return {
      ...response,
      notes: entry.notes,
      period: entry.periodDetail
        ? {
            event: entry.periodDetail.event,
            flowLevel: entry.periodDetail.flowLevel,
            symptoms: entry.periodDetail.symptoms ?? []
          }
        : null
    }
  }
}
