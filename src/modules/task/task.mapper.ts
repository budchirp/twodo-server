import { UserMapper } from '@/modules/user/user.mapper'
import type { Task } from '@/modules/task/entity/task.entity'
import type { TaskDto } from '@/modules/task/dto/response.dto'

export class TaskMapper {
  static toDto(task: Task): TaskDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      completed: task.completed,
      dueDate: task.dueDate,
      assignedToUserId: task.assigneeId,
      assignedTo: task.assignee ? UserMapper.toSummaryDto(task.assignee.user) : null,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString()
    }
  }
}
