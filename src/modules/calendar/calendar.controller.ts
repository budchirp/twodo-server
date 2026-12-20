import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger'
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UseGuards
} from '@nestjs/common'

import {
  CreateCalendarEntryDto,
  ListCalendarEntriesDto,
  UpdateCalendarEntryDto
} from '@/modules/calendar/dto/request.dto'
import { CalendarEntryDto, CalendarViewDto } from '@/modules/calendar/dto/response.dto'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import { CalendarCommandService } from '@/modules/calendar/service/calendar-command.service'
import { CalendarQueryService } from '@/modules/calendar/service/calendar-query.service'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'

@Controller('calendar')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('calendar')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
@ApiForbiddenResponse({ type: ApiErrorEnvelopeDto })
export class CalendarController {
  constructor(
    private readonly command: CalendarCommandService,
    private readonly query: CalendarQueryService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a calendar entry for the current couple' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ status: 201, type: CalendarEntryDto })
  create(
    @CurrentCouple() context: CoupleContext,
    @Body() body: CreateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    return this.command.create(context, body)
  }

  @Get()
  @ApiOperation({ summary: 'Get saved calendar entries and projected date ranges' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarViewDto })
  list(
    @CurrentCouple() context: CoupleContext,
    @Query() query: ListCalendarEntriesDto,
    @Headers('accept-language') language?: string
  ): Promise<CalendarViewDto> {
    return this.query.view(context, query, language)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarEntryDto })
  get(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<CalendarEntryDto> {
    return this.query.get(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarEntryDto })
  update(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    return this.command.update(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse()
  delete(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.command.delete(context, id)
  }
}
