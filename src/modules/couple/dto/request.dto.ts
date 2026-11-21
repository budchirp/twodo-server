import { ApiPropertyOptional } from '@nestjs/swagger'
import { ValidateIf } from 'class-validator'

import { IsDateOnly } from '@/core/validation/is-date-only.decorator'

export class UpdateCoupleDto {
  @ApiPropertyOptional({
    format: 'date',
    nullable: true,
    type: String,
    description: 'Actual relationship start date, independent of account creation; null clears it'
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsDateOnly()
  relationshipStartDate?: string | null
}
