import { Injectable } from '@nestjs/common'

import { addDays, daysBetween, today } from '@/core/util/date.util'
import {
  clamp,
  deviation,
  outliers,
  regression,
  round,
  weights,
  weightedAverage
} from '@/modules/calendar/util/math'
import type { PeriodPredictionDto, PeriodRangeDto } from '@/modules/calendar/dto/response.dto'
import { PeriodPredictionReliability } from '@/modules/calendar/entity/calendar.enums'

const parameters = {
  defaultCycleLengthDays: 28,
  defaultPeriodDurationDays: 5,
  minimumPredictedCycleLengthDays: 21,
  maximumPredictedCycleLengthDays: 45,
  minimumPredictedPeriodDurationDays: 1,
  maximumPredictedPeriodDurationDays: 10,
  minimumUsableCycleLengthDays: 15,
  maximumUsableCycleLengthDays: 60,
  minimumUsablePeriodDurationDays: 1,
  maximumUsablePeriodDurationDays: 14,
  minimumTrendSamples: 3,
  maximumTrendAdjustmentDays: 3,
  standardTrendWeight: 0.15,
  elevatedTrendWeight: 0.25,
  elevatedTrendSamples: 5,
  ovulationOffsetDays: 14,
  ovulationWindowStartDays: 5,
  ovulationWindowEndDays: 1,
  lowReliabilityVariabilityDays: 7,
  lowReliabilityDifferenceDays: 5,
  highReliabilitySamples: 4,
  highReliabilityVariabilityDays: 3,
  highReliabilityDifferenceDays: 2,
  disclaimerKey: 'calendar.prediction_disclaimer'
}

type Estimate = {
  length: number
  difference: number
  samples: number
  variability: number
}

@Injectable()
export class MenstrualCyclePredictionService {
  predict(ranges: PeriodRangeDto[], referenceDate = today()): PeriodPredictionDto {
    const sorted = ranges
      .filter((range) => range.startDate <= referenceDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))

    if (sorted.length === 0) {
      return {
        available: false,
        reliability: PeriodPredictionReliability.InsufficientData,
        nextPeriodWindow: null,
        ovulationWindow: null,
        daysUntil: null,
        cycleLengthDays: null,
        periodDurationDays: null,
        disclaimer: parameters.disclaimerKey
      }
    }

    const lengths = outliers(
      sorted
        .slice(1)
        .map((range, index) => daysBetween(sorted[index].startDate, range.startDate))
        .filter(
          (length) =>
            length >= parameters.minimumUsableCycleLengthDays &&
            length <= parameters.maximumUsableCycleLengthDays
        )
    )

    const durations = sorted
      .filter((range) => range.isComplete && range.endDate <= referenceDate)
      .map((range) => range.durationDays)
      .filter(
        (duration) =>
          duration >= parameters.minimumUsablePeriodDurationDays &&
          duration <= parameters.maximumUsablePeriodDurationDays
      )

    const model = this.estimate(lengths)

    const duration = this.measure(durations)

    const start = this.schedule(
      sorted[sorted.length - 1].startDate,
      model.length,
      duration,
      referenceDate
    )

    const ovulation = addDays(start, -parameters.ovulationOffsetDays)

    return {
      available: true,
      reliability: this.assess(model),
      nextPeriodWindow: {
        startDate: start,
        endDate: addDays(start, duration - 1)
      },
      ovulationWindow: {
        startDate: addDays(ovulation, -parameters.ovulationWindowStartDays),
        endDate: addDays(ovulation, parameters.ovulationWindowEndDays)
      },
      daysUntil: Math.max(0, daysBetween(referenceDate, start)),
      cycleLengthDays: model.length,
      periodDurationDays: duration,
      disclaimer: parameters.disclaimerKey
    }
  }

  private estimate(lengths: number[]): Estimate {
    if (lengths.length === 0) {
      return {
        length: parameters.defaultCycleLengthDays,
        difference: 0,
        samples: 0,
        variability: 0
      }
    }

    const series = weights(lengths.length)

    const average = weightedAverage(lengths, series)

    const trend =
      lengths.length >= parameters.minimumTrendSamples
        ? regression(
            lengths,
            series,
            parameters.minimumPredictedCycleLengthDays,
            parameters.maximumPredictedCycleLengthDays
          )
        : null

    const stable = trend
      ? clamp(
          trend,
          average - parameters.maximumTrendAdjustmentDays,
          average + parameters.maximumTrendAdjustmentDays
        )
      : null

    const factor =
      lengths.length >= parameters.elevatedTrendSamples
        ? parameters.elevatedTrendWeight
        : parameters.standardTrendWeight

    const blended = stable !== null ? average * (1 - factor) + stable * factor : average

    return {
      length: clamp(
        Math.round(blended),
        parameters.minimumPredictedCycleLengthDays,
        parameters.maximumPredictedCycleLengthDays
      ),
      difference: stable !== null ? round(Math.abs(stable - average)) : 0,
      samples: lengths.length,
      variability: round(lengths.length > 1 ? deviation(lengths, series) : 0)
    }
  }

  private measure(durations: number[]): number {
    const values = outliers(durations)

    if (values.length === 0) {
      return parameters.defaultPeriodDurationDays
    }

    return clamp(
      Math.round(weightedAverage(values, weights(values.length))),
      parameters.minimumPredictedPeriodDurationDays,
      parameters.maximumPredictedPeriodDurationDays
    )
  }

  private assess(model: Estimate): PeriodPredictionReliability {
    if (
      model.samples <= 1 ||
      model.variability > parameters.lowReliabilityVariabilityDays ||
      model.difference > parameters.lowReliabilityDifferenceDays
    ) {
      return PeriodPredictionReliability.Low
    }

    if (
      model.samples >= parameters.highReliabilitySamples &&
      model.variability <= parameters.highReliabilityVariabilityDays &&
      model.difference <= parameters.highReliabilityDifferenceDays
    ) {
      return PeriodPredictionReliability.High
    }

    return PeriodPredictionReliability.Medium
  }

  private schedule(start: string, length: number, duration: number, today: string): string {
    const boundary = addDays(start, length)

    const finish = addDays(boundary, duration - 1)

    if (finish >= today) {
      return boundary
    }

    const cycles = Math.ceil(daysBetween(finish, today) / length)

    return addDays(boundary, cycles * length)
  }
}
