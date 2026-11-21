import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'

import { ReferenceDateQueryDto } from '@/core/dto/reference-date-query.dto'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { PeriodSummaryDto } from '@/modules/calendar/dto/response.dto'
import { PeriodQueryService } from '@/modules/calendar/service/period-query.service'

@Controller('periods')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('periods')
@ApiBearerAuth()
export class PeriodController {
  constructor(private readonly periods: PeriodQueryService) {}

  @Get()
  @ApiSuccessResponse({ type: PeriodSummaryDto })
  get(
    @CurrentCouple() context: CoupleContext,
    @Query() query: ReferenceDateQueryDto,
    @Headers('accept-language') language?: string
  ): Promise<PeriodSummaryDto> {
    return this.periods.getSummary(context, query.date, language)
  }
}
