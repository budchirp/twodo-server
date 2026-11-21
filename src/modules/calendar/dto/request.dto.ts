import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested
} from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'

import {
  CalendarActivityType,
  CalendarFlowLevel,
  CalendarPeriodEvent,
  CalendarPeriodSymptom
} from '@/modules/calendar/entity/calendar.enums'
import { IsDateOnly } from '@/core/validation/is-date-only.decorator'
import { ReferenceDateQueryDto } from '@/core/dto/reference-date-query.dto'

const dateExample = '2026-05-28'

export class CalendarPeriodDetailsDto {
  @ApiProperty({ enum: CalendarPeriodEvent })
  @IsEnum(CalendarPeriodEvent)
  event: CalendarPeriodEvent

  @ApiPropertyOptional({ example: dateExample, format: 'date' })
  @IsOptional()
  @IsDateOnly()
  endDate?: string

  @ApiPropertyOptional({ enum: CalendarFlowLevel, nullable: true })
  @IsOptional()
  @IsEnum(CalendarFlowLevel)
  flowLevel?: CalendarFlowLevel

  @ApiPropertyOptional({ enum: CalendarPeriodSymptom, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(CalendarPeriodSymptom, { each: true })
  symptoms?: CalendarPeriodSymptom[]
}

export class UpdateCalendarPeriodDetailsDto {
  @ApiPropertyOptional({ enum: CalendarPeriodEvent })
  @IsOptional()
  @IsEnum(CalendarPeriodEvent)
  event?: CalendarPeriodEvent

  @ApiPropertyOptional({ example: '2026-05-31', format: 'date' })
  @IsOptional()
  @IsDateOnly()
  endDate?: string

  @ApiPropertyOptional({ enum: CalendarFlowLevel, nullable: true })
  @IsOptional()
  @IsEnum(CalendarFlowLevel)
  flowLevel?: CalendarFlowLevel

  @ApiPropertyOptional({ enum: CalendarPeriodSymptom, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(CalendarPeriodSymptom, { each: true })
  symptoms?: CalendarPeriodSymptom[]
}

export class CreateCalendarEntryDto {
  @ApiProperty({ example: dateExample, format: 'date' })
  @IsDateOnly()
  date: string

  @ApiProperty({ enum: CalendarActivityType })
  @IsEnum(CalendarActivityType)
  type: CalendarActivityType

  @ApiPropertyOptional({
    example: 'Dinner',
    maxLength: 1000,
    description: 'Required for events; not accepted for notes or periods'
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  title?: string

  @ApiPropertyOptional({ example: 'Mild cramps' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  notes?: string

  @ApiPropertyOptional({ type: () => CalendarPeriodDetailsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CalendarPeriodDetailsDto)
  period?: CalendarPeriodDetailsDto
}

export class UpdateCalendarEntryDto {
  @ApiPropertyOptional({ example: dateExample, format: 'date' })
  @IsOptional()
  @IsDateOnly()
  date?: string

  @ApiPropertyOptional({ enum: CalendarActivityType })
  @IsOptional()
  @IsEnum(CalendarActivityType)
  type?: CalendarActivityType

  @ApiPropertyOptional({ example: 'Dinner', maxLength: 1000, description: 'Event title' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  title?: string

  @ApiPropertyOptional({ example: 'Updated notes' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  notes?: string

  @ApiPropertyOptional({ type: () => UpdateCalendarPeriodDetailsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateCalendarPeriodDetailsDto)
  period?: UpdateCalendarPeriodDetailsDto
}

export class ListCalendarEntriesDto extends ReferenceDateQueryDto {
  @ApiPropertyOptional({ example: '2026-05-01', format: 'date' })
  @IsOptional()
  @IsDateOnly()
  startDate?: string

  @ApiPropertyOptional({ example: '2026-05-31', format: 'date' })
  @IsOptional()
  @IsDateOnly()
  endDate?: string
}
