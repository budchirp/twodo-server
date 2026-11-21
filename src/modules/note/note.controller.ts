import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger'
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'

import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import { CreateNoteDto, UpdateNoteDto } from '@/modules/note/dto/request.dto'
import { NoteService } from '@/modules/note/service/note.service'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'
import { NoteDto } from '@/modules/note/dto/response.dto'

@Controller('notes')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('notes')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
export class NoteController {
  constructor(private readonly noteService: NoteService) {}

  @Get()
  @ApiOperation({ summary: 'List notes for the current couple' })
  @ApiSuccessResponse({ isArray: true, type: NoteDto })
  listNotes(@CurrentCouple() context: CoupleContext): Promise<NoteDto[]> {
    return this.noteService.listNotes(context)
  }

  @Post()
  @ApiOperation({ summary: 'Create a note for the current couple' })
  @ApiSuccessResponse({ status: 201, type: NoteDto })
  createNote(
    @CurrentCouple() context: CoupleContext,
    @Body() body: CreateNoteDto
  ): Promise<NoteDto> {
    return this.noteService.createNote(context, body)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: NoteDto })
  getNote(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<NoteDto> {
    return this.noteService.getNote(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: NoteDto })
  updateNote(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateNoteDto
  ): Promise<NoteDto> {
    return this.noteService.updateNote(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a note by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse()
  deleteNote(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.noteService.deleteNote(context, id)
  }
}
