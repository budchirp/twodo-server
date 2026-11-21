import { Injectable } from '@nestjs/common'

import { addDays, daysBetween, todayDateString } from '@/core/util/date.util'
import type { PeriodPredictionDto, PeriodRangeDto } from '@/modules/calendar/dto/response.dto'
import { PeriodPredictionReliability } from '@/modules/calendar/entity/calendar.enums'

const DEFAULT_CYCLE_LENGTH_DAYS = 28

const DEFAULT_PERIOD_DURATION_DAYS = 5

const MIN_PREDICTED_CYCLE_LENGTH_DAYS = 21

const MAX_PREDICTED_CYCLE_LENGTH_DAYS = 45

const MIN_PREDICTED_PERIOD_DURATION_DAYS = 1

const MAX_PREDICTED_PERIOD_DURATION_DAYS = 10

const MIN_USABLE_CYCLE_LENGTH_DAYS = 15

const MAX_USABLE_CYCLE_LENGTH_DAYS = 60

const MIN_USABLE_PERIOD_DURATION_DAYS = 1

const MAX_USABLE_PERIOD_DURATION_DAYS = 14

const RECENCY_DECAY_FACTOR = 0.75

const DISCLAIMER = 'calendar.prediction_disclaimer'

type CycleModelEstimate = {
  cycleLengthDays: number
  modelDisagreementDays: number
  sampleCount: number
  variabilityDays: number
}

class MathUtils {
  static weightedAverage(values: number[], weights: number[]): number {
    if (values.length === 0 || values.length !== weights.length) {
      return 0
    }

    const sumWeight = weights.reduce((sum, w) => sum + w, 0)

    return sumWeight === 0
      ? 0
      : values.reduce((sum, val, i) => sum + val * weights[i], 0) / sumWeight
  }

  static weightedStandardDeviation(values: number[], weights: number[]): number {
    if (values.length <= 1 || values.length !== weights.length) {
      return 0
    }

    const sumWeight = weights.reduce((sum, w) => sum + w, 0)

    if (sumWeight === 0) {
      return 0
    }

    const avg = MathUtils.weightedAverage(values, weights)

    const weightedVar = values.reduce((sum, val, i) => sum + weights[i] * (val - avg) ** 2, 0)

    return Math.sqrt(weightedVar / sumWeight)
  }

  static weightedLinearRegression(
    values: number[],
    weights: number[],
    minPrediction: number,
    maxPrediction: number
  ): number {
    if (values.length === 0 || values.length !== weights.length) {
      return 0
    }

    const sumWeight = weights.reduce((sum, w) => sum + w, 0)

    const sumX = values.reduce((sum, _, i) => sum + i * weights[i], 0)

    const sumY = values.reduce((sum, val, i) => sum + val * weights[i], 0)

    const sumXX = values.reduce((sum, _, i) => sum + i * i * weights[i], 0)

    const sumXY = values.reduce((sum, val, i) => sum + i * val * weights[i], 0)

    const denominator = sumWeight * sumXX - sumX * sumX

    if (Math.abs(denominator) < Number.EPSILON) {
      return MathUtils.weightedAverage(values, weights)
    }

    const slope = (sumWeight * sumXY - sumX * sumY) / denominator

    const intercept = (sumY - slope * sumX) / sumWeight

    return Math.min(maxPrediction, Math.max(minPrediction, intercept + slope * values.length))
  }

  static mean(values: number[]): number {
    return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length
  }

  static median(values: number[]): number {
    if (values.length === 0) {
      return 0
    }

    const sorted = [...values].sort((a, b) => a - b)

    const mid = Math.floor(sorted.length / 2)

    return sorted.length % 2 === 0 ? MathUtils.mean([sorted[mid - 1], sorted[mid]]) : sorted[mid]
  }

  static clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val))
  }

  static roundToOneDecimal(val: number): number {
    return Math.round(val * 10) / 10
  }

  static filterOutliersMad(values: number[], minThreshold = 9): number[] {
    if (values.length < 4) {
      return values
    }

    const med = MathUtils.median(values)

    const mad = MathUtils.median(values.map((v) => Math.abs(v - med)))

    if (mad === 0) {
      return values
    }

    const threshold = Math.max(minThreshold, mad * 1.4826 * 3)

    return values.filter((v) => Math.abs(v - med) <= threshold)
  }

  static recencyWeights(length: number): number[] {
    return Array.from({ length }, (_, i) => RECENCY_DECAY_FACTOR ** (length - i - 1))
  }
}

@Injectable()
export class MenstrualCyclePredictionService {
  predict(ranges: PeriodRangeDto[], referenceDate = todayDateString()): PeriodPredictionDto {
    const sorted = ranges
      .filter((range) => range.startDate <= referenceDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))

    if (sorted.length === 0) {
      return this.buildEmptyPrediction()
    }

    const rawCycleLengths = sorted
      .slice(1)
      .map((r, i) => daysBetween(sorted[i].startDate, r.startDate))
      .filter((l) => l >= MIN_USABLE_CYCLE_LENGTH_DAYS && l <= MAX_USABLE_CYCLE_LENGTH_DAYS)

    const filteredCycleLengths = MathUtils.filterOutliersMad(rawCycleLengths)

    const completedDurations = sorted
      .filter((r) => r.isComplete && r.endDate <= referenceDate)
      .map((r) => r.durationDays)
      .filter((d) => d >= MIN_USABLE_PERIOD_DURATION_DAYS && d <= MAX_USABLE_PERIOD_DURATION_DAYS)

    const cycleModel = this.estimateCycleModel(filteredCycleLengths)

    const periodDurationDays = this.estimatePeriodDuration(completedDurations)

    const expectedPeriodStartDate = this.nextFutureStartDate(
      sorted[sorted.length - 1].startDate,
      cycleModel.cycleLengthDays,
      periodDurationDays,
      referenceDate
    )

    const ovulationDate = addDays(expectedPeriodStartDate, -14)

    return {
      available: true,
      reliability: this.evaluateReliability(cycleModel),
      nextPeriodWindow: {
        startDate: expectedPeriodStartDate,
        endDate: addDays(expectedPeriodStartDate, periodDurationDays - 1)
      },
      ovulationWindow: {
        startDate: addDays(ovulationDate, -5),
        endDate: addDays(ovulationDate, 1)
      },
      daysUntil: Math.max(0, daysBetween(referenceDate, expectedPeriodStartDate)),
      cycleLengthDays: cycleModel.cycleLengthDays,
      periodDurationDays,
      disclaimer: DISCLAIMER
    }
  }

  private buildEmptyPrediction(): PeriodPredictionDto {
    return {
      available: false,
      reliability: PeriodPredictionReliability.InsufficientData,
      nextPeriodWindow: null,
      ovulationWindow: null,
      daysUntil: null,
      cycleLengthDays: null,
      periodDurationDays: null,
      disclaimer: DISCLAIMER
    }
  }

  private estimateCycleModel(cycleLengths: number[]): CycleModelEstimate {
    if (cycleLengths.length === 0) {
      return {
        cycleLengthDays: DEFAULT_CYCLE_LENGTH_DAYS,
        modelDisagreementDays: 0,
        sampleCount: 0,
        variabilityDays: 0
      }
    }

    const weights = MathUtils.recencyWeights(cycleLengths.length)

    const weightedAverage = MathUtils.weightedAverage(cycleLengths, weights)

    const regression =
      cycleLengths.length >= 3
        ? MathUtils.weightedLinearRegression(
            cycleLengths,
            weights,
            MIN_PREDICTED_CYCLE_LENGTH_DAYS,
            MAX_PREDICTED_CYCLE_LENGTH_DAYS
          )
        : null

    const stableRegressionPrediction = regression
      ? MathUtils.clamp(regression, weightedAverage - 3, weightedAverage + 3)
      : null

    const regressionWeight = cycleLengths.length >= 5 ? 0.25 : 0.15

    const blendedEstimate =
      stableRegressionPrediction !== null
        ? weightedAverage * (1 - regressionWeight) + stableRegressionPrediction * regressionWeight
        : weightedAverage

    const cycleLengthDays = MathUtils.clamp(
      Math.round(blendedEstimate),
      MIN_PREDICTED_CYCLE_LENGTH_DAYS,
      MAX_PREDICTED_CYCLE_LENGTH_DAYS
    )

    const variabilityDays = MathUtils.roundToOneDecimal(
      cycleLengths.length > 1 ? MathUtils.weightedStandardDeviation(cycleLengths, weights) : 0
    )

    const modelDisagreementDays =
      stableRegressionPrediction !== null
        ? MathUtils.roundToOneDecimal(Math.abs(stableRegressionPrediction - weightedAverage))
        : 0

    return {
      cycleLengthDays,
      modelDisagreementDays,
      sampleCount: cycleLengths.length,
      variabilityDays
    }
  }

  private estimatePeriodDuration(completedDurations: number[]): number {
    const filtered = MathUtils.filterOutliersMad(completedDurations)

    if (filtered.length === 0) {
      return DEFAULT_PERIOD_DURATION_DAYS
    }

    return MathUtils.clamp(
      Math.round(MathUtils.weightedAverage(filtered, MathUtils.recencyWeights(filtered.length))),
      MIN_PREDICTED_PERIOD_DURATION_DAYS,
      MAX_PREDICTED_PERIOD_DURATION_DAYS
    )
  }

  private evaluateReliability(model: CycleModelEstimate): PeriodPredictionReliability {
    if (model.sampleCount <= 1 || model.variabilityDays > 7 || model.modelDisagreementDays > 5) {
      return PeriodPredictionReliability.Low
    }

    if (model.sampleCount >= 4 && model.variabilityDays <= 3 && model.modelDisagreementDays <= 2) {
      return PeriodPredictionReliability.High
    }

    return PeriodPredictionReliability.Medium
  }

  private nextFutureStartDate(
    startDate: string,
    cycleLengthDays: number,
    periodDurationDays: number,
    today: string
  ): string {
    const nextStartDate = addDays(startDate, cycleLengthDays)

    const nextEndDate = addDays(nextStartDate, periodDurationDays - 1)

    if (nextEndDate >= today) {
      return nextStartDate
    }

    const cyclesToSkip = Math.ceil(daysBetween(nextEndDate, today) / cycleLengthDays)

    return addDays(nextStartDate, cyclesToSkip * cycleLengthDays)
  }
}
