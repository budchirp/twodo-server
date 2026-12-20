import { Injectable } from '@nestjs/common'

import { addDays, daysBetween } from '@/core/util/date.util'
import type {
  CalendarProjectionDto,
  PeriodPredictionDto
} from '@/modules/calendar/dto/response.dto'
import { I18nService } from '@/core/i18n/i18n.service'

const offsets = {
  lookaheadDays: 19,
  ovulationOffsetDays: 14,
  ovulationWindowStartDays: 5,
  ovulationWindowEndDays: 1
}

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

    const cycle = prediction.cycleLengthDays

    let start = prediction.nextPeriodWindow.startDate

    const skipped = Math.max(
      0,
      Math.floor(daysBetween(addDays(start, prediction.periodDurationDays - 1), startDate) / cycle)
    )

    start = addDays(start, skipped * cycle)

    while (start <= addDays(endDate, offsets.lookaheadDays)) {
      const end = addDays(start, prediction.periodDurationDays - 1)

      const peak = addDays(start, -offsets.ovulationOffsetDays)

      const ovulationStart = addDays(peak, -offsets.ovulationWindowStartDays)

      const ovulationEnd = addDays(peak, offsets.ovulationWindowEndDays)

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

      start = addDays(start, cycle)
    }

    return projections.sort(
      (a, b) => a.startDate.localeCompare(b.startDate) || a.type.localeCompare(b.type)
    )
  }
}
