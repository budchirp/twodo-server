import { Between, DataSource, type EntityManager, LessThanOrEqual, type Repository } from 'typeorm'
import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'

import {
  CalendarActivityType,
  type CalendarFlowLevel,
  CalendarPeriodEvent,
  type CalendarPeriodSymptom
} from '@/modules/calendar/entity/calendar.enums'
import type { CalendarEntryDto } from '@/modules/calendar/dto/response.dto'
import type {
  CreateCalendarEntryDto,
  UpdateCalendarEntryDto
} from '@/modules/calendar/dto/request.dto'
import { datesBetween, daysBetween, parseDate } from '@/core/util/date.util'
import { CalendarPeriodDetail } from '@/modules/calendar/entity/calendar-period-detail.entity'
import { type User, UserGender } from '@/modules/user/entity/user.entity'
import { ApiException } from '@/core/exception/api.exception'
import { CalendarMapper } from '@/modules/calendar/calendar.mapper'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'

const limits = {
  maximumPeriodRangeDays: 14
}

type PeriodRange = {
  coupleId: string
  creatorId: string
  startDate: string
  endDate: string
  notes: string
  flow: CalendarFlowLevel | null
  symptoms: CalendarPeriodSymptom[]
  startId?: string
}

@Injectable()
export class CalendarCommandService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(CalendarEntry)
    private readonly entries: Repository<CalendarEntry>
  ) {}

  async create(context: CoupleContext, body: CreateCalendarEntryDto): Promise<CalendarEntryDto> {
    const user = context.user

    this.validateDate(body.date)

    this.validateCreate(body)

    if (body.type === CalendarActivityType.Period) {
      this.requireFemale(user)

      this.validateRange(body.date, body.period?.endDate, body.period?.event)
    }

    const id = await this.dataSource.transaction(async (manager) => {
      if (body.type === CalendarActivityType.Period && body.period?.endDate) {
        return this.saveRange(manager, {
          coupleId: context.couple.id,
          creatorId: user.id,
          startDate: body.date,
          endDate: body.period.endDate,
          notes: body.notes ?? '',
          flow: body.period.flowLevel ?? null,
          symptoms: body.period.symptoms ?? []
        })
      }

      const entry = await manager.save(
        CalendarEntry,
        manager.create(CalendarEntry, {
          coupleId: context.couple.id,
          creatorId: user.id,
          date: body.date,
          notes: body.type === CalendarActivityType.Event ? '' : (body.notes ?? ''),
          title: body.type === CalendarActivityType.Event ? body.title?.trim() : null,
          type: body.type
        })
      )

      if (body.type === CalendarActivityType.Period && body.period) {
        await manager.save(
          CalendarPeriodDetail,
          manager.create(CalendarPeriodDetail, {
            entryId: entry.id,
            event: body.period.event,
            flow: body.period.flowLevel ?? null,
            symptoms: body.period.symptoms ?? []
          })
        )

        if (body.period.event === CalendarPeriodEvent.End) {
          await this.backfill(manager, entry, user.id)
        }
      }

      return entry.id
    })

    return CalendarMapper.toDto(await this.lookup(id, context.couple.id))
  }

  async update(
    context: CoupleContext,
    id: string,
    body: UpdateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    const user = context.user

    const entry = await this.lookup(id, context.couple.id)

    const next = body.type ?? entry.type

    if (body.date !== undefined) {
      this.validateDate(body.date)
    }

    this.validateUpdate(entry, body, next)

    if (
      entry.type === CalendarActivityType.Period ||
      next === CalendarActivityType.Period ||
      body.period !== undefined
    ) {
      this.requireFemale(user)

      this.validateRange(
        body.date ?? entry.date,
        body.period?.endDate,
        body.period?.event ?? entry.period?.event
      )
    }

    await this.dataSource.transaction(async (manager) => {
      entry.type = next

      if (body.date !== undefined) {
        entry.date = body.date
      }

      entry.title = next === CalendarActivityType.Event ? (body.title?.trim() ?? entry.title) : null

      if (next === CalendarActivityType.Event) {
        entry.notes = ''
      } else if (body.notes !== undefined) {
        entry.notes = body.notes
      }

      await manager.save(CalendarEntry, entry)

      if (next !== CalendarActivityType.Period) {
        await manager.delete(CalendarPeriodDetail, { entryId: entry.id })
      } else if (body.period?.endDate) {
        await this.saveRange(manager, {
          coupleId: context.couple.id,
          creatorId: user.id,
          startDate: entry.date,
          endDate: body.period.endDate,
          notes: entry.notes,
          flow: body.period.flowLevel ?? entry.period?.flow ?? null,
          symptoms: body.period.symptoms ?? entry.period?.symptoms ?? [],
          startId: entry.id
        })
      } else {
        await this.saveDetail(manager, entry, body)

        if ((body.period?.event ?? entry.period?.event) === CalendarPeriodEvent.End) {
          await this.backfill(manager, entry, user.id)
        }
      }
    })

    return CalendarMapper.toDto(await this.lookup(entry.id, context.couple.id))
  }

  async delete(context: CoupleContext, id: string): Promise<null> {
    const entry = await this.lookup(id, context.couple.id)

    if (entry.type === CalendarActivityType.Period) {
      this.requireFemale(context.user)
    }

    await this.entries.remove(entry)

    return null
  }

  private requireFemale(user: User): void {
    if (user.gender !== UserGender.Female) {
      throw new ApiException('error.period_management_forbidden', HttpStatus.FORBIDDEN)
    }
  }

  private async lookup(id: string, coupleId: string): Promise<CalendarEntry> {
    const entry = await this.entries.findOne({
      where: { id, coupleId },
      relations: {
        creator: true,
        period: true
      }
    })

    if (!entry) {
      throw new ApiException('error.calendar_entry_not_found', HttpStatus.NOT_FOUND)
    }

    return entry
  }

  private async backfill(
    manager: EntityManager,
    end: CalendarEntry,
    creatorId: string
  ): Promise<void> {
    const entries = await manager.find(CalendarEntry, {
      where: {
        coupleId: end.coupleId,
        date: LessThanOrEqual(end.date),
        type: CalendarActivityType.Period
      },
      relations: { period: true },
      order: { date: 'DESC', createdAt: 'DESC' }
    })

    const start = entries.find(
      (entry) =>
        entry.id !== end.id &&
        (entry.period?.event === CalendarPeriodEvent.Start ||
          entry.period?.event === CalendarPeriodEvent.End)
    )

    if (!start || start.period?.event !== CalendarPeriodEvent.Start) {
      throw new ApiException('error.invalid_period_range', HttpStatus.BAD_REQUEST)
    }

    this.validateRange(start.date, end.date, CalendarPeriodEvent.Start)

    const recorded = new Set(entries.map((entry) => entry.date))

    for (const date of datesBetween(start.date, end.date)) {
      if (recorded.has(date)) {
        continue
      }

      const entry = await manager.save(
        CalendarEntry,
        manager.create(CalendarEntry, {
          coupleId: end.coupleId,
          creatorId,
          date,
          notes: '',
          type: CalendarActivityType.Period
        })
      )

      await this.persist(manager, entry, {
        event: CalendarPeriodEvent.Day,
        flow: null,
        symptoms: []
      })
    }
  }

  private validateCreate(body: CreateCalendarEntryDto): void {
    if (body.type === CalendarActivityType.Event) {
      this.validateEvent(body, body.title)

      return
    }

    if (body.title !== undefined) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }

    if (body.type === CalendarActivityType.Period) {
      if (!body.period) {
        throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
      }

      return
    }

    if (body.period) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }
  }

  private validateUpdate(
    entry: CalendarEntry,
    body: UpdateCalendarEntryDto,
    next: CalendarActivityType
  ): void {
    if (next === CalendarActivityType.Event) {
      this.validateEvent(
        body,
        body.title ?? (entry.type === CalendarActivityType.Event ? entry.title : null)
      )

      return
    }

    if (body.title !== undefined) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }

    if (next === CalendarActivityType.Period) {
      if (!entry.period && !body.period?.event) {
        throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
      }

      return
    }

    if (body.period) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }
  }

  private validateEvent(
    body: CreateCalendarEntryDto | UpdateCalendarEntryDto,
    title: string | null | undefined
  ): void {
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 1000 ||
      body.notes !== undefined ||
      body.period !== undefined
    ) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }
  }

  private validateDate(date: string): void {
    if (!parseDate(date)) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }
  }

  private validateRange(start: string, end?: string, event?: CalendarPeriodEvent): void {
    if (!end) {
      return
    }

    this.validateDate(end)

    if (
      event !== CalendarPeriodEvent.Start ||
      start > end ||
      daysBetween(start, end) + 1 > limits.maximumPeriodRangeDays
    ) {
      throw new ApiException('error.invalid_period_range', HttpStatus.BAD_REQUEST)
    }
  }

  private async saveRange(manager: EntityManager, options: PeriodRange): Promise<string> {
    const dates = datesBetween(options.startDate, options.endDate)

    const existing = await manager.find(CalendarEntry, {
      where: {
        coupleId: options.coupleId,
        date: Between(options.startDate, options.endDate),
        type: CalendarActivityType.Period
      },
      relations: { period: true },
      order: { createdAt: 'ASC' }
    })

    let startId = options.startId

    for (const [index, date] of dates.entries()) {
      const isStartDate = date === options.startDate

      let entry = this.match(existing, date, isStartDate ? options.startId : undefined)

      if (!entry) {
        entry = await manager.save(
          CalendarEntry,
          manager.create(CalendarEntry, {
            coupleId: options.coupleId,
            creatorId: options.creatorId,
            date,
            notes: isStartDate ? options.notes : '',
            type: CalendarActivityType.Period
          })
        )

        existing.push(entry)
      } else if (isStartDate) {
        entry.notes = options.notes

        entry.type = CalendarActivityType.Period

        await manager.save(CalendarEntry, entry)
      }

      if (isStartDate) {
        startId = entry.id
      }

      await this.persist(manager, entry, {
        event: this.eventAt(index, dates.length),
        flow: options.flow,
        symptoms: options.symptoms
      })
    }

    return startId ?? existing[0].id
  }

  private match(entries: CalendarEntry[], date: string, preferred?: string): CalendarEntry | null {
    const sameDate = entries.filter((entry) => entry.date === date)

    return sameDate.find((entry) => entry.id === preferred) ?? sameDate[0] ?? null
  }

  private eventAt(index: number, length: number): CalendarPeriodEvent {
    if (index === 0) {
      return CalendarPeriodEvent.Start
    }

    if (index === length - 1) {
      return CalendarPeriodEvent.End
    }

    return CalendarPeriodEvent.Day
  }

  private async persist(
    manager: EntityManager,
    entry: CalendarEntry,
    values: {
      event: CalendarPeriodEvent
      flow: CalendarFlowLevel | null
      symptoms: CalendarPeriodSymptom[]
    }
  ): Promise<void> {
    const detail =
      entry.period ??
      manager.create(CalendarPeriodDetail, {
        entryId: entry.id
      })

    detail.event = values.event

    detail.flow = values.flow

    detail.symptoms = values.symptoms

    entry.period = detail

    await manager.save(CalendarPeriodDetail, detail)
  }

  private async saveDetail(
    manager: EntityManager,
    entry: CalendarEntry,
    body: UpdateCalendarEntryDto
  ): Promise<void> {
    if (!body.period && entry.period) {
      return
    }

    const detail =
      entry.period ??
      manager.create(CalendarPeriodDetail, {
        entryId: entry.id
      })

    detail.event = body.period?.event ?? detail.event

    detail.flow = body.period?.flowLevel ?? detail.flow ?? null

    detail.symptoms = body.period?.symptoms ?? detail.symptoms ?? []

    await manager.save(CalendarPeriodDetail, detail)
  }
}
