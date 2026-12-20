const parameters = {
  recencyDecayFactor: 0.75
}

export function weightedAverage(values: number[], weights: number[]): number {
  if (values.length === 0 || values.length !== weights.length) {
    return 0
  }

  const total = weights.reduce((sum, weight) => sum + weight, 0)

  return total === 0
    ? 0
    : values.reduce((sum, value, index) => sum + value * weights[index], 0) / total
}

export function deviation(values: number[], weights: number[]): number {
  if (values.length <= 1 || values.length !== weights.length) {
    return 0
  }

  const total = weights.reduce((sum, weight) => sum + weight, 0)

  if (total === 0) {
    return 0
  }

  const average = weightedAverage(values, weights)

  const variance = values.reduce(
    (sum, value, index) => sum + weights[index] * (value - average) ** 2,
    0
  )

  return Math.sqrt(variance / total)
}

export function regression(
  values: number[],
  weights: number[],
  minimum: number,
  maximum: number
): number {
  if (values.length === 0 || values.length !== weights.length) {
    return 0
  }

  const total = weights.reduce((sum, weight) => sum + weight, 0)

  const sumX = values.reduce((sum, _, index) => sum + index * weights[index], 0)

  const sumY = values.reduce((sum, value, index) => sum + value * weights[index], 0)

  const sumXX = values.reduce((sum, _, index) => sum + index * index * weights[index], 0)

  const sumXY = values.reduce((sum, value, index) => sum + index * value * weights[index], 0)

  const denominator = total * sumXX - sumX * sumX

  if (Math.abs(denominator) < Number.EPSILON) {
    return weightedAverage(values, weights)
  }

  const slope = (total * sumXY - sumX * sumY) / denominator

  const offset = (sumY - slope * sumX) / total

  return Math.min(maximum, Math.max(minimum, offset + slope * values.length))
}

export function median(values: number[]): number {
  if (values.length === 0) {
    return 0
  }

  const sorted = [...values].sort((a, b) => a - b)

  const middle = Math.floor(sorted.length / 2)

  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

export function round(value: number): number {
  return Math.round(value * 10) / 10
}

export function outliers(values: number[], minimum = 9): number[] {
  if (values.length < 4) {
    return values
  }

  const center = median(values)

  const spread = median(values.map((value) => Math.abs(value - center)))

  if (spread === 0) {
    return values
  }

  const threshold = Math.max(minimum, spread * 1.4826 * 3)

  return values.filter((value) => Math.abs(value - center) <= threshold)
}

export function weights(length: number): number[] {
  return Array.from({ length }, (_, index) => parameters.recencyDecayFactor ** (length - index - 1))
}
