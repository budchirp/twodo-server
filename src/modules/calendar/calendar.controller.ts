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
  Param,
  Patch,
  Post,
  Query,
  Headers,
  UseGuards
} from '@nestjs/common'

import {
  CreateCalendarEntryDto,
  ListCalendarEntriesDto,
  UpdateCalendarEntryDto
} from '@/modules/calendar/dto/request.dto'
import { CalendarEntryDto, CalendarViewDto } from '@/modules/calendar/dto/response.dto'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { CalendarQueryService } from '@/modules/calendar/service/calendar-query.service'
import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import { CalendarCommandService } from '@/modules/calendar/service/calendar-command.service'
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
    private readonly commands: CalendarCommandService,
    private readonly queries: CalendarQueryService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a calendar entry for the current couple' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ status: 201, type: CalendarEntryDto })
  createEntry(
    @CurrentCouple() context: CoupleContext,
    @Body() body: CreateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    return this.commands.createEntry(context, body)
  }

  @Get()
  @ApiOperation({ summary: 'Get saved calendar entries and projected date ranges' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarViewDto })
  listEntries(
    @CurrentCouple() context: CoupleContext,
    @Query() query: ListCalendarEntriesDto,
    @Headers('accept-language') language?: string
  ): Promise<CalendarViewDto> {
    return this.queries.getView(context, query, language)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarEntryDto })
  getEntry(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string
  ): Promise<CalendarEntryDto> {
    return this.queries.getEntry(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBadRequestResponse({ type: ApiErrorEnvelopeDto })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse({ type: CalendarEntryDto })
  updateEntry(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateCalendarEntryDto
  ): Promise<CalendarEntryDto> {
    return this.commands.updateEntry(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a calendar entry by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({ type: ApiErrorEnvelopeDto })
  @ApiSuccessResponse()
  deleteEntry(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.commands.deleteEntry(context, id)
  }
}
