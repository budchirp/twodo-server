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
import { datesBetweenInclusive, daysBetween, parseDateString } from '@/core/util/date.util'
import { CalendarPeriodDetail } from '@/modules/calendar/entity/calendar-period-detail.entity'
import { CalendarEntry } from '@/modules/calendar/entity/calendar-entry.entity'
import { type User, UserGender } from '@/modules/user/entity/user.entity'
import { ApiException } from '@/core/exception/api.exception'
import { CalendarMapper } from '@/modules/calendar/calendar.mapper'
import type { CoupleContext } from '@/modules/couple/couple.types'

const maxPeriodRangeDays = 14

@Injectable()
export class CalendarCommandService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(CalendarEntry)
    private readonly entries: Repository<CalendarEntry>
  ) {}

  async createEntry(
    context: CoupleContext,
    body: CreateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    const currentUser = context.user

    this.validateDate(body.date)

    this.validateCreatePayload(body)

    if (body.type === CalendarActivityType.Period) {
      this.assertCanManagePeriod(currentUser)

      this.validatePeriodDateRange(body.date, body.period?.endDate, body.period?.event)
    }

    const entryId = await this.dataSource.transaction(async (manager) => {
      if (body.type === CalendarActivityType.Period && body.period?.endDate) {
        return this.savePeriodDateRange(manager, {
          coupleId: context.couple.id,
          createdByUserId: currentUser.id,
          startDate: body.date,
          endDate: body.period.endDate,
          notes: body.notes ?? '',
          flowLevel: body.period.flowLevel ?? null,
          symptoms: body.period.symptoms ?? []
        })
      }

      const entry = await manager.save(
        CalendarEntry,
        manager.create(CalendarEntry, {
          coupleId: context.couple.id,
          createdByUserId: currentUser.id,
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
            flowLevel: body.period.flowLevel ?? null,
            symptoms: body.period.symptoms ?? []
          })
        )

        if (body.period.event === CalendarPeriodEvent.End) {
          await this.fillPeriodGap(manager, entry, currentUser.id)
        }
      }

      return entry.id
    })

    return CalendarMapper.toCalendarEntryResponse(await this.entryById(entryId, context.couple.id))
  }

  async updateEntry(
    context: CoupleContext,
    id: string,
    body: UpdateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    const currentUser = context.user

    const entry = await this.entryById(id, context.couple.id)

    const nextType = body.type ?? entry.type

    if (body.date !== undefined) {
      this.validateDate(body.date)
    }

    this.validateUpdatePayload(entry, body, nextType)

    if (
      entry.type === CalendarActivityType.Period ||
      nextType === CalendarActivityType.Period ||
      body.period !== undefined
    ) {
      this.assertCanManagePeriod(currentUser)

      this.validatePeriodDateRange(
        body.date ?? entry.date,
        body.period?.endDate,
        body.period?.event ?? entry.periodDetail?.event
      )
    }

    await this.dataSource.transaction(async (manager) => {
      entry.type = nextType

      if (body.date !== undefined) {
        entry.date = body.date
      }

      entry.title =
        nextType === CalendarActivityType.Event ? (body.title?.trim() ?? entry.title) : null

      if (nextType === CalendarActivityType.Event) {
        entry.notes = ''
      } else if (body.notes !== undefined) {
        entry.notes = body.notes
      }

      await manager.save(CalendarEntry, entry)

      if (nextType !== CalendarActivityType.Period) {
        await manager.delete(CalendarPeriodDetail, { entryId: entry.id })
      } else if (body.period?.endDate) {
        await this.savePeriodDateRange(manager, {
          coupleId: context.couple.id,
          createdByUserId: currentUser.id,
          startDate: entry.date,
          endDate: body.period.endDate,
          notes: entry.notes,
          flowLevel: body.period.flowLevel ?? entry.periodDetail?.flowLevel ?? null,
          startEntryId: entry.id,
          symptoms: body.period.symptoms ?? entry.periodDetail?.symptoms ?? []
        })
      } else {
        await this.savePeriodDetail(manager, entry, body)

        if ((body.period?.event ?? entry.periodDetail?.event) === CalendarPeriodEvent.End) {
          await this.fillPeriodGap(manager, entry, currentUser.id)
        }
      }
    })

    return CalendarMapper.toCalendarEntryResponse(await this.entryById(entry.id, context.couple.id))
  }

  async deleteEntry(context: CoupleContext, id: string): Promise<null> {
    const entry = await this.entryById(id, context.couple.id)

    if (entry.type === CalendarActivityType.Period) {
      this.assertCanManagePeriod(context.user)
    }

    await this.entries.remove(entry)

    return null
  }

  private assertCanManagePeriod(user: User): void {
    if (user.gender !== UserGender.Female) {
      throw new ApiException('error.period_management_forbidden', HttpStatus.FORBIDDEN)
    }
  }

  private async entryById(id: string, coupleId: string): Promise<CalendarEntry> {
    const entry = await this.entries.findOne({
      where: { id, coupleId },
      relations: {
        createdByUser: true,
        periodDetail: true
      }
    })

    if (!entry) {
      throw new ApiException('error.calendar_entry_not_found', HttpStatus.NOT_FOUND)
    }

    return entry
  }

  private async fillPeriodGap(
    manager: EntityManager,
    end: CalendarEntry,
    createdByUserId: string
  ): Promise<void> {
    const entries = await manager.find(CalendarEntry, {
      where: {
        coupleId: end.coupleId,
        date: LessThanOrEqual(end.date),
        type: CalendarActivityType.Period
      },
      relations: { periodDetail: true },
      order: { date: 'DESC', createdAt: 'DESC' }
    })
    // The nearest boundary must be an open start, rather than a previously completed period.
    const start = entries.find(
      (entry) =>
        entry.id !== end.id &&
        (entry.periodDetail?.event === CalendarPeriodEvent.Start ||
          entry.periodDetail?.event === CalendarPeriodEvent.End)
    )

    if (!start || start.periodDetail?.event !== CalendarPeriodEvent.Start) {
      throw new ApiException('error.invalid_period_range', HttpStatus.BAD_REQUEST)
    }

    this.validatePeriodDateRange(start.date, end.date, CalendarPeriodEvent.Start)

    const recordedDates = new Set(entries.map((entry) => entry.date))

    for (const date of datesBetweenInclusive(start.date, end.date)) {
      if (recordedDates.has(date)) {
        continue
      }

      const entry = await manager.save(
        CalendarEntry,
        manager.create(CalendarEntry, {
          coupleId: end.coupleId,
          createdByUserId,
          date,
          notes: '',
          type: CalendarActivityType.Period
        })
      )

      await this.saveGeneratedPeriodDetail(manager, entry, {
        event: CalendarPeriodEvent.Day,
        flowLevel: null,
        symptoms: []
      })
    }
  }

  private validateCreatePayload(body: CreateCalendarEntryDto): void {
    if (body.type === CalendarActivityType.Event) {
      this.validateEventPayload(body, body.title)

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

  private validateUpdatePayload(
    entry: CalendarEntry,
    body: UpdateCalendarEntryDto,
    nextType: CalendarActivityType
  ): void {
    if (nextType === CalendarActivityType.Event) {
      this.validateEventPayload(
        body,
        body.title ?? (entry.type === CalendarActivityType.Event ? entry.title : null)
      )

      return
    }

    if (body.title !== undefined) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }

    if (nextType === CalendarActivityType.Period) {
      if (!entry.periodDetail && !body.period?.event) {
        throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
      }

      return
    }

    if (body.period) {
      throw new ApiException('error.invalid_activity_payload', HttpStatus.BAD_REQUEST)
    }
  }

  private validateEventPayload(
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
    if (!parseDateString(date)) {
      throw new ApiException('error.invalid_calendar_date_range', HttpStatus.BAD_REQUEST)
    }
  }

  private validatePeriodDateRange(
    startDate: string,
    endDate?: string,
    event?: CalendarPeriodEvent
  ): void {
    if (!endDate) {
      return
    }

    this.validateDate(endDate)

    if (event !== CalendarPeriodEvent.Start || startDate > endDate) {
      throw new ApiException('error.invalid_period_range', HttpStatus.BAD_REQUEST)
    }

    if (daysBetween(startDate, endDate) + 1 > maxPeriodRangeDays) {
      throw new ApiException('error.invalid_period_range', HttpStatus.BAD_REQUEST)
    }
  }

  private async savePeriodDateRange(
    manager: EntityManager,
    options: {
      coupleId: string
      createdByUserId: string
      endDate: string
      flowLevel: CalendarFlowLevel | null
      notes: string
      startDate: string
      startEntryId?: string
      symptoms: CalendarPeriodSymptom[]
    }
  ): Promise<string> {
    const dates = datesBetweenInclusive(options.startDate, options.endDate)

    const existingEntries = await manager.find(CalendarEntry, {
      where: {
        coupleId: options.coupleId,
        date: Between(options.startDate, options.endDate),
        type: CalendarActivityType.Period
      },
      relations: { periodDetail: true },
      order: { createdAt: 'ASC' }
    })

    let startEntryId = options.startEntryId

    for (const [index, date] of dates.entries()) {
      const isStartDate = date === options.startDate

      let entry = this.periodEntryForDate(
        existingEntries,
        date,
        isStartDate ? options.startEntryId : undefined
      )

      if (!entry) {
        entry = await manager.save(
          CalendarEntry,
          manager.create(CalendarEntry, {
            coupleId: options.coupleId,
            createdByUserId: options.createdByUserId,
            date,
            notes: isStartDate ? options.notes : '',
            type: CalendarActivityType.Period
          })
        )

        existingEntries.push(entry)
      } else if (isStartDate) {
        entry.notes = options.notes

        entry.type = CalendarActivityType.Period

        await manager.save(CalendarEntry, entry)
      }

      if (isStartDate) {
        startEntryId = entry.id
      }

      await this.saveGeneratedPeriodDetail(manager, entry, {
        event: this.periodEventForDateIndex(index, dates.length),
        flowLevel: options.flowLevel,
        symptoms: options.symptoms
      })
    }

    return startEntryId ?? existingEntries[0].id
  }

  private periodEntryForDate(
    entries: CalendarEntry[],
    date: string,
    preferredEntryId?: string
  ): CalendarEntry | null {
    const sameDateEntries = entries.filter((entry) => entry.date === date)

    return (
      sameDateEntries.find((entry) => entry.id === preferredEntryId) ?? sameDateEntries[0] ?? null
    )
  }

  private periodEventForDateIndex(index: number, length: number): CalendarPeriodEvent {
    if (index === 0) {
      return CalendarPeriodEvent.Start
    }

    if (index === length - 1) {
      return CalendarPeriodEvent.End
    }

    return CalendarPeriodEvent.Day
  }

  private async saveGeneratedPeriodDetail(
    manager: EntityManager,
    entry: CalendarEntry,
    values: {
      event: CalendarPeriodEvent
      flowLevel: CalendarFlowLevel | null
      symptoms: CalendarPeriodSymptom[]
    }
  ): Promise<void> {
    const detail =
      entry.periodDetail ??
      manager.create(CalendarPeriodDetail, {
        entryId: entry.id
      })

    detail.event = values.event

    detail.flowLevel = values.flowLevel

    detail.symptoms = values.symptoms

    entry.periodDetail = detail

    await manager.save(CalendarPeriodDetail, detail)
  }

  private async savePeriodDetail(
    manager: EntityManager,
    entry: CalendarEntry,
    body: UpdateCalendarEntryDto
  ): Promise<void> {
    if (!body.period && entry.periodDetail) {
      return
    }

    const detail =
      entry.periodDetail ??
      manager.create(CalendarPeriodDetail, {
        entryId: entry.id
      })

    detail.event = body.period?.event ?? detail.event

    detail.flowLevel = body.period?.flowLevel ?? detail.flowLevel ?? null

    detail.symptoms = body.period?.symptoms ?? detail.symptoms ?? []

    await manager.save(CalendarPeriodDetail, detail)
  }
}
