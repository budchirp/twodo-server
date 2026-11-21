import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger'

import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import type { AuthenticatedRequest } from '@/modules/auth/auth.types'
import { ReferenceDateQueryDto } from '@/core/dto/reference-date-query.dto'
import { OverviewDto } from '@/modules/overview/dto/response.dto'
import { OverviewService } from '@/modules/overview/service/overview.service'

@Controller('overview')
@UseGuards(AuthGuard, ProfileCompletionGuard)
@ApiTags('overview')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
@ApiForbiddenResponse({ type: ApiErrorEnvelopeDto })
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get()
  @ApiOperation({ summary: 'Get the home screen overview for the current user and couple' })
  @ApiSuccessResponse({ type: OverviewDto })
  getOverview(
    @Req() request: AuthenticatedRequest,
    @Query() query: ReferenceDateQueryDto
  ): Promise<OverviewDto> {
    return this.overview.getOverview(request.auth.user, query, request.headers['accept-language'])
  }
}
