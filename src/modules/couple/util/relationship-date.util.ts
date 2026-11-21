import { daysBetween, parseDateString } from '@/core/util/date.util'

export function relationshipDates(startDate: string | null, today: string) {
  if (!startDate) {
    return { daysTogether: null, nextAnniversary: null }
  }

  const startYear = Number(startDate.slice(0, 4))

  let anniversaryYear = Math.max(startYear + 1, Number(today.slice(0, 4)))

  const anniversaryDate = (year: number) => {
    const candidate = `${year}-${startDate.slice(5)}`
    // Observe February 29 anniversaries on February 28 in non-leap years.
    return parseDateString(candidate) ? candidate : `${year}-02-28`
  }

  if (anniversaryDate(anniversaryYear) < today) {
    anniversaryYear += 1
  }

  const date = anniversaryDate(anniversaryYear)

  return {
    daysTogether: Math.max(0, daysBetween(startDate, today)),
    nextAnniversary: {
      date,
      yearsTogether: anniversaryYear - startYear,
      daysUntil: daysBetween(today, date)
    }
  }
}
