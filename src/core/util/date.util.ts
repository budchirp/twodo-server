const settings = {
  millisecondsPerDay: 24 * 60 * 60 * 1000,
  pattern: /^\d{4}-\d{2}-\d{2}$/
}

export function parseDate(value: string): Date | null {
  if (!settings.pattern.test(value)) {
    return null
  }

  const [year, month, date] = value.split('-').map(Number)

  const parsed = new Date(Date.UTC(year, month - 1, date))

  return formatDate(parsed) === value ? parsed : null
}

export function addDays(value: string, amount: number): string {
  const date = parseDate(value)

  if (!date) {
    return value
  }

  date.setUTCDate(date.getUTCDate() + amount)

  return formatDate(date)
}

export function daysBetween(start: string, end: string): number {
  const from = parseDate(start)

  const to = parseDate(end)

  if (!from || !to) {
    return 0
  }

  return Math.round((to.getTime() - from.getTime()) / settings.millisecondsPerDay)
}

export function datesBetween(start: string, end: string): string[] {
  const days = daysBetween(start, end)

  if (days < 0) {
    return []
  }

  return Array.from({ length: days + 1 }, (_, index) => addDays(start, index))
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function today(): string {
  return formatDate(new Date())
}
