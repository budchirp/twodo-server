import { daysBetween, parseDate } from '@/core/util/date.util'

export function relationshipDates(startDate: string | null, today: string) {
  if (!startDate) {
    return { daysTogether: null, nextAnniversary: null }
  }

  const year = Number(startDate.slice(0, 4))

  let anniversaryYear = Math.max(year + 1, Number(today.slice(0, 4)))

  const anniversary = (value: number) => {
    const date = `${value}-${startDate.slice(5)}`

    return parseDate(date) ? date : `${value}-02-28`
  }

  if (anniversary(anniversaryYear) < today) {
    anniversaryYear += 1
  }

  const date = anniversary(anniversaryYear)

  return {
    daysTogether: Math.max(0, daysBetween(startDate, today)),
    nextAnniversary: {
      date,
      yearsTogether: anniversaryYear - year,
      daysUntil: daysBetween(today, date)
    }
  }
}
