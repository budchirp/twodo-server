import { ApiExtraModels, ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger'

import {
  CalendarActivityType,
  CalendarFlowLevel,
  CalendarPeriodEvent,
  CalendarPeriodSymptom,
  PeriodPredictionReliability
} from '@/modules/calendar/entity/calendar.enums'
import { UserSummaryDto } from '@/modules/user/dto/response.dto'
import { TaskDto } from '@/modules/task/dto/response.dto'

export class CalendarPeriodDetailsResponseDto {
  @ApiProperty({ enum: CalendarPeriodEvent })
  event: CalendarPeriodEvent

  @ApiProperty({ enum: CalendarFlowLevel, nullable: true })
  flowLevel: CalendarFlowLevel | null

  @ApiProperty({ enum: CalendarPeriodSymptom, isArray: true })
  symptoms: CalendarPeriodSymptom[]
}

export class CalendarEntryDto {
  @ApiProperty()
  id: string

  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty({ enum: CalendarActivityType })
  type: CalendarActivityType

  @ApiPropertyOptional({ description: 'Event title' })
  title?: string

  @ApiPropertyOptional({ description: 'Notes for a note or period entry' })
  notes?: string

  @ApiProperty({ type: () => UserSummaryDto })
  createdBy: UserSummaryDto

  @ApiPropertyOptional({ nullable: true, type: () => CalendarPeriodDetailsResponseDto })
  period?: CalendarPeriodDetailsResponseDto | null

  @ApiProperty({ format: 'date-time' })
  createdAt: string

  @ApiProperty({ format: 'date-time' })
  updatedAt: string
}

export class DateWindowDto {
  @ApiProperty({ format: 'date' })
  startDate: string

  @ApiProperty({ format: 'date' })
  endDate: string
}

export class PeriodRangeDto {
  @ApiProperty({ format: 'date' })
  startDate: string

  @ApiProperty({ format: 'date' })
  endDate: string

  @ApiProperty()
  durationDays: number

  @ApiProperty()
  isComplete: boolean

  @ApiProperty({ enum: CalendarFlowLevel, isArray: true })
  flowLevels: CalendarFlowLevel[]

  @ApiProperty({ enum: CalendarPeriodSymptom, isArray: true })
  symptoms: CalendarPeriodSymptom[]
}

export class CycleHistoryDto {
  @ApiProperty({ format: 'date' })
  periodStartDate: string

  @ApiProperty({ format: 'date' })
  periodEndDate: string

  @ApiProperty()
  periodDurationDays: number

  @ApiProperty({ nullable: true, type: Number })
  cycleLengthDays: number | null
}

export class PeriodPredictionDto {
  @ApiProperty({
    description: 'True when predicted dates are available, including low-reliability estimates'
  })
  available: boolean

  @ApiProperty({ enum: PeriodPredictionReliability })
  reliability: PeriodPredictionReliability

  @ApiProperty({ nullable: true, type: () => DateWindowDto })
  nextPeriodWindow: DateWindowDto | null

  @ApiProperty({ nullable: true, type: () => DateWindowDto })
  ovulationWindow: DateWindowDto | null

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Days until the predicted period starts; zero during its predicted window'
  })
  daysUntil: number | null

  @ApiProperty({ nullable: true, type: Number })
  cycleLengthDays: number | null

  @ApiProperty({ nullable: true, type: Number })
  periodDurationDays: number | null

  @ApiProperty()
  disclaimer: string
}

export class PeriodHistoryDto {
  @ApiProperty({ isArray: true, type: () => PeriodRangeDto })
  ranges: PeriodRangeDto[]

  @ApiProperty({ isArray: true, type: () => CycleHistoryDto })
  cycles: CycleHistoryDto[]
}

export class PeriodSummaryDto extends PeriodHistoryDto {
  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty({ type: () => PeriodPredictionDto })
  prediction: PeriodPredictionDto
}

export class CalendarProjectionDto extends DateWindowDto {
  @ApiProperty({ enum: ['period', 'ovulation'] })
  type: 'period' | 'ovulation'

  @ApiProperty()
  label: string

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  peakDate: string | null
}

export class CalendarTaskEntryDto {
  @ApiProperty({ enum: ['task'] })
  type: 'task'

  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty({ type: () => TaskDto })
  task: TaskDto
}

export type CalendarItem = CalendarEntryDto | CalendarTaskEntryDto

@ApiExtraModels(CalendarEntryDto, CalendarTaskEntryDto)
export class CalendarViewDto {
  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty({
    type: 'array',
    items: {
      oneOf: [CalendarEntryDto, CalendarTaskEntryDto].map((model) => ({
        $ref: getSchemaPath(model)
      })),
      discriminator: { propertyName: 'type' }
    }
  })
  entries: CalendarItem[]

  @ApiProperty({ type: () => [CalendarProjectionDto] })
  projections: CalendarProjectionDto[]

  @ApiProperty({ type: () => PeriodPredictionDto })
  prediction: PeriodPredictionDto
}
