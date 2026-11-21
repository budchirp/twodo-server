import { UserMapper } from '@/modules/user/user.mapper'
import type { Task } from '@/modules/task/entity/task.entity'
import type { TaskDto } from '@/modules/task/dto/response.dto'

export class TaskMapper {
  static toTaskResponse(task: Task): TaskDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      completed: task.completed,
      dueDate: task.dueDate,
      assignedToUserId: task.assignedToUserId,
      assignedTo: task.assignedMember ? UserMapper.toUserSummary(task.assignedMember.user) : null,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString()
    }
  }
}
