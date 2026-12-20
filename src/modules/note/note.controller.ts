import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger'
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'

import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import { CreateNoteDto, UpdateNoteDto } from '@/modules/note/dto/request.dto'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { NoteService } from '@/modules/note/service/note.service'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { NoteDto } from '@/modules/note/dto/response.dto'

@Controller('notes')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('notes')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
export class NoteController {
  constructor(private readonly service: NoteService) {}

  @Get()
  @ApiOperation({ summary: 'List notes for the current couple' })
  @ApiSuccessResponse({ isArray: true, type: NoteDto })
  list(@CurrentCouple() context: CoupleContext): Promise<NoteDto[]> {
    return this.service.list(context)
  }

  @Post()
  @ApiOperation({ summary: 'Create a note for the current couple' })
  @ApiSuccessResponse({ status: 201, type: NoteDto })
  create(@CurrentCouple() context: CoupleContext, @Body() body: CreateNoteDto): Promise<NoteDto> {
    return this.service.create(context, body)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: NoteDto })
  get(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<NoteDto> {
    return this.service.get(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: NoteDto })
  update(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateNoteDto
  ): Promise<NoteDto> {
    return this.service.update(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse()
  delete(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.service.delete(context, id)
  }
}
