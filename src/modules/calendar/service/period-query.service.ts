import { HttpStatus, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'

import { ApiException } from '@/core/exception/api.exception'
import { I18nService } from '@/core/i18n/i18n.service'
import { parseDate, today } from '@/core/util/date.util'
import type { CoupleContext } from '@/modules/couple/couple.types'
import type { PeriodSummaryDto } from '@/modules/calendar/dto/response.dto'
import { CalendarActivityType } from '@/modules/calendar/entity/calendar.enums'
import { MenstrualCyclePredictionService } from '@/modules/calendar/service/menstrual-cycle-prediction.service'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { PeriodTrackerService } from '@/modules/calendar/service/period-tracker.service'

@Injectable()
export class PeriodQueryService {
  constructor(
    @InjectRepository(CalendarEntry) private readonly entries: Repository<CalendarEntry>,
    private readonly tracker: PeriodTrackerService,
    private readonly predictions: MenstrualCyclePredictionService,
    private readonly i18n: I18nService
  ) {}

  async summary(
    context: CoupleContext,
    referenceDate?: string,
    language?: string | string[]
  ): Promise<PeriodSummaryDto> {
    const date = referenceDate ?? today()

    if (!parseDate(date)) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }

    const entries = await this.entries.find({
      where: { coupleId: context.couple.id, type: CalendarActivityType.Period },
      relations: { period: true },
      order: { date: 'ASC', createdAt: 'ASC', id: 'ASC' }
    })

    const ranges = this.tracker.ranges(entries)

    const prediction = this.predictions.predict(ranges, date)

    return {
      date,
      prediction: {
        ...prediction,
        disclaimer: this.i18n.translate(prediction.disclaimer, language)
      },
      ranges,
      cycles: this.tracker.cycles(ranges)
    }
  }
}
