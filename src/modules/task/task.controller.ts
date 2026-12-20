import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger'
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'

import { ProfileCompletionGuard } from '@/modules/auth/guard/profile-completion.guard'
import { CreateTaskDto, UpdateTaskDto } from '@/modules/task/dto/request.dto'
import { ApiSuccessResponse } from '@/core/openapi/api-success-response.decorator'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { TaskService } from '@/modules/task/service/task.service'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'
import { TaskDto } from '@/modules/task/dto/response.dto'

@Controller('tasks')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('tasks')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
export class TaskController {
  constructor(private readonly service: TaskService) {}

  @Get()
  @ApiOperation({ summary: 'List tasks for the current couple' })
  @ApiSuccessResponse({ isArray: true, type: TaskDto })
  list(@CurrentCouple() context: CoupleContext): Promise<TaskDto[]> {
    return this.service.list(context)
  }

  @Post()
  @ApiOperation({ summary: 'Create a task for the current couple' })
  @ApiSuccessResponse({ status: 201, type: TaskDto })
  create(@CurrentCouple() context: CoupleContext, @Body() body: CreateTaskDto): Promise<TaskDto> {
    return this.service.create(context, body)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: TaskDto })
  get(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<TaskDto> {
    return this.service.get(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: TaskDto })
  update(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateTaskDto
  ): Promise<TaskDto> {
    return this.service.update(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse()
  delete(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.service.delete(context, id)
  }
}
