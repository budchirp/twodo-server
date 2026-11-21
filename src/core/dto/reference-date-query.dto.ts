import { ApiPropertyOptional } from '@nestjs/swagger'
import { ValidateIf } from 'class-validator'

import { IsDateOnly } from '@/core/validation/is-date-only.decorator'

export class ReferenceDateQueryDto {
  @ApiPropertyOptional({
    format: 'date',
    description:
      'Client-local today, shared across overview, calendar, and predictions; defaults to UTC today'
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsDateOnly()
  date?: string
}
