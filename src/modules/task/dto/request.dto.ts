import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsBoolean, IsNotEmpty, IsString, MaxLength, ValidateIf } from 'class-validator'

import { IsDateOnly } from '@/core/validation/is-date-only.decorator'

export class CreateTaskDto {
  @ApiProperty({ example: 'Buy groceries', maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string

  @ApiPropertyOptional({ example: 'Milk, eggs, and bread', maxLength: 500, default: '' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string

  @ApiPropertyOptional({ format: 'date', nullable: true, type: String, example: '2026-11-25' })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsDateOnly()
  dueDate?: string | null

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    description: 'Current partner user ID; null means shared responsibility'
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @IsNotEmpty()
  assignedToUserId?: string | null
}

export class UpdateTaskDto {
  @ApiPropertyOptional({ example: 'Buy groceries', maxLength: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title?: string

  @ApiPropertyOptional({ example: 'Milk, eggs, and bread', maxLength: 500 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string

  @ApiPropertyOptional({ example: true })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  completed?: boolean

  @ApiPropertyOptional({ format: 'date', nullable: true, type: String, example: '2026-11-25' })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsDateOnly()
  dueDate?: string | null

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    description: 'Current partner user ID; null means shared responsibility'
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @IsNotEmpty()
  assignedToUserId?: string | null
}
