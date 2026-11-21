import { Injectable } from '@nestjs/common'

import { I18nService } from '@/core/i18n/i18n.service'
import { addDays, daysBetween } from '@/core/util/date.util'
import type {
  CalendarProjectionDto,
  PeriodPredictionDto
} from '@/modules/calendar/dto/response.dto'

@Injectable()
export class CalendarProjectionService {
  constructor(private readonly i18n: I18nService) {}

  project(
    prediction: PeriodPredictionDto,
    startDate: string,
    endDate: string,
    language?: string | string[]
  ): CalendarProjectionDto[] {
    if (
      !prediction.available ||
      !prediction.nextPeriodWindow ||
      !prediction.cycleLengthDays ||
      !prediction.periodDurationDays
    ) {
      return []
    }

    const projections: CalendarProjectionDto[] = []

    const cycleLength = prediction.cycleLengthDays

    let start = prediction.nextPeriodWindow.startDate
    // Skip whole cycles before the requested window; retain a potentially overlapping period.
    const skip = Math.max(
      0,
      Math.floor(
        daysBetween(addDays(start, prediction.periodDurationDays - 1), startDate) / cycleLength
      )
    )

    start = addDays(start, skip * cycleLength)
    // A period just after the viewport can still have an ovulation window inside it.
    while (start <= addDays(endDate, 19)) {
      const end = addDays(start, prediction.periodDurationDays - 1)

      const peak = addDays(start, -14)

      const ovulationStart = addDays(peak, -5)

      const ovulationEnd = addDays(peak, 1)

      if (start <= endDate && end >= startDate) {
        projections.push({
          type: 'period',
          startDate: start,
          endDate: end,
          label: this.i18n.translate('calendar.estimated_period', language),
          peakDate: null
        })
      }

      if (ovulationStart <= endDate && ovulationEnd >= startDate) {
        projections.push({
          type: 'ovulation',
          startDate: ovulationStart,
          endDate: ovulationEnd,
          label: this.i18n.translate('calendar.ovulation_window', language),
          peakDate: peak
        })
      }

      start = addDays(start, cycleLength)
    }

    return projections.sort(
      (a, b) => a.startDate.localeCompare(b.startDate) || a.type.localeCompare(b.type)
    )
  }
}
