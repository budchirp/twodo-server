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
import { CreateTaskDto, UpdateTaskDto } from '@/modules/task/dto/request.dto'
import { TaskService } from '@/modules/task/service/task.service'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { CurrentCouple } from '@/modules/couple/decorator/current-couple.decorator'
import { CoupleGuard } from '@/modules/couple/guard/couple.guard'
import { AuthGuard } from '@/modules/auth/guard/auth.guard'
import { ApiErrorEnvelopeDto } from '@/core/openapi/api-response.dto'
import { TaskDto } from '@/modules/task/dto/response.dto'

@Controller('tasks')
@UseGuards(AuthGuard, ProfileCompletionGuard, CoupleGuard)
@ApiTags('tasks')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorEnvelopeDto })
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Get()
  @ApiOperation({ summary: 'List tasks for the current couple' })
  @ApiSuccessResponse({ isArray: true, type: TaskDto })
  listTasks(@CurrentCouple() context: CoupleContext): Promise<TaskDto[]> {
    return this.taskService.listTasks(context)
  }

  @Post()
  @ApiOperation({ summary: 'Create a task for the current couple' })
  @ApiSuccessResponse({ status: 201, type: TaskDto })
  createTask(
    @CurrentCouple() context: CoupleContext,
    @Body() body: CreateTaskDto
  ): Promise<TaskDto> {
    return this.taskService.createTask(context, body)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: TaskDto })
  getTask(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<TaskDto> {
    return this.taskService.getTask(context, id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse({ type: TaskDto })
  updateTask(
    @CurrentCouple() context: CoupleContext,
    @Param('id') id: string,
    @Body() body: UpdateTaskDto
  ): Promise<TaskDto> {
    return this.taskService.updateTask(context, id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a task by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiSuccessResponse()
  deleteTask(@CurrentCouple() context: CoupleContext, @Param('id') id: string): Promise<null> {
    return this.taskService.deleteTask(context, id)
  }
}
