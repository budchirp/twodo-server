import { Injectable } from '@nestjs/common'

import {
  type CalendarFlowLevel,
  CalendarPeriodEvent,
  type CalendarPeriodSymptom
} from '@/modules/calendar/entity/calendar.enums'
import type { CycleHistoryDto, PeriodRangeDto } from '@/modules/calendar/dto/response.dto'
import type { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { daysBetween } from '@/core/util/date.util'

type Accumulator = {
  startDate: string
  endDate: string
  complete: boolean
  flowLevels: Set<CalendarFlowLevel>
  symptoms: Set<CalendarPeriodSymptom>
}

@Injectable()
export class PeriodTrackerService {
  ranges(entries: CalendarEntry[]): PeriodRangeDto[] {
    const ranges: PeriodRangeDto[] = []

    let current: Accumulator | null = null

    for (const entry of entries) {
      const detail = entry.period

      if (!detail) {
        continue
      }

      if (detail.event === CalendarPeriodEvent.Start) {
        if (current) {
          ranges.push(this.toDto(current))
        }

        current = this.create(entry.date)
      }

      if (!current) {
        current = this.create(entry.date)
      }

      this.add(current, entry)

      if (detail.event === CalendarPeriodEvent.End) {
        current.endDate = entry.date

        current.complete = true

        ranges.push(this.toDto(current))

        current = null
      }
    }

    if (current) {
      ranges.push(this.toDto(current))
    }

    return ranges
  }

  cycles(ranges: PeriodRangeDto[]): CycleHistoryDto[] {
    return ranges.map((range, index) => ({
      periodStartDate: range.startDate,
      periodEndDate: range.endDate,
      periodDurationDays: range.durationDays,
      cycleLengthDays:
        index === 0 ? null : daysBetween(ranges[index - 1].startDate, range.startDate)
    }))
  }

  private create(startDate: string): Accumulator {
    return {
      startDate,
      endDate: startDate,
      complete: false,
      flowLevels: new Set(),
      symptoms: new Set()
    }
  }

  private add(range: Accumulator, entry: CalendarEntry): void {
    const detail = entry.period

    if (!detail) {
      return
    }

    if (entry.date > range.endDate) {
      range.endDate = entry.date
    }

    if (detail.flow) {
      range.flowLevels.add(detail.flow)
    }

    for (const symptom of detail.symptoms ?? []) {
      range.symptoms.add(symptom)
    }
  }

  private toDto(range: Accumulator): PeriodRangeDto {
    return {
      startDate: range.startDate,
      endDate: range.endDate,
      durationDays: daysBetween(range.startDate, range.endDate) + 1,
      isComplete: range.complete,
      flowLevels: [...range.flowLevels],
      symptoms: [...range.symptoms]
    }
  }
}
