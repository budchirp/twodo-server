import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import { Between, LessThan, type Repository, type EntityManager } from 'typeorm'

import { CoupleMembershipService } from '@/modules/couple/service/couple-membership.service'
import type { TaskOverviewDto } from '@/modules/task/dto/overview.dto'
import type { CreateTaskDto, UpdateTaskDto } from '@/modules/task/dto/request.dto'
import { ApiException } from '@/core/exception/api.exception'
import type { CoupleContext } from '@/modules/couple/couple.types'
import { parseDate } from '@/core/util/date.util'
import type { TaskDto } from '@/modules/task/dto/response.dto'
import { UserMapper } from '@/modules/user/user.mapper'
import { TaskMapper } from '@/modules/task/task.mapper'
import { Task } from '@/modules/task/entity/task.entity'

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    private readonly memberships: CoupleMembershipService
  ) {}

  async list(context: CoupleContext): Promise<TaskDto[]> {
    return (
      await this.tasks.find({
        where: { coupleId: context.couple.id },
        relations: { assignee: { user: true } },
        order: { createdAt: 'DESC', id: 'DESC' }
      })
    ).map(TaskMapper.toDto)
  }

  async create(context: CoupleContext, body: CreateTaskDto): Promise<TaskDto> {
    const coupleId = context.couple.id

    this.validateDate(body.dueDate)

    const id = await this.tasks.manager.transaction(async (manager) => {
      if (body.assignedToUserId) {
        await this.verify(body.assignedToUserId, coupleId, manager)
      }

      const task = await manager.save(
        Task,
        manager.create(Task, {
          coupleId,
          title: body.title.trim(),
          description: body.description ?? '',
          dueDate: body.dueDate ?? null,
          assigneeId: body.assignedToUserId ?? null
        })
      )

      return task.id
    })

    return this.get(context, id)
  }

  async get(context: CoupleContext, id: string): Promise<TaskDto> {
    return TaskMapper.toDto(await this.locate(id, context.couple.id))
  }

  async dated(context: CoupleContext, start: string, end: string): Promise<TaskDto[]> {
    return (
      await this.tasks.find({
        where: { coupleId: context.couple.id, dueDate: Between(start, end) },
        relations: { assignee: { user: true } },
        order: { dueDate: 'ASC', id: 'ASC' }
      })
    ).map(TaskMapper.toDto)
  }

  async update(context: CoupleContext, id: string, body: UpdateTaskDto): Promise<TaskDto> {
    const coupleId = context.couple.id

    this.validateDate(body.dueDate)

    await this.tasks.manager.transaction(async (manager) => {
      const task = await manager.findOne(Task, { where: { id, coupleId } })

      if (!task) {
        throw new ApiException('error.task_not_found', HttpStatus.NOT_FOUND)
      }

      if (body.assignedToUserId) {
        await this.verify(body.assignedToUserId, coupleId, manager)
      }

      if (body.title !== undefined) {
        task.title = body.title.trim()
      }

      if (body.description !== undefined) {
        task.description = body.description
      }

      if (body.completed !== undefined) {
        task.completed = body.completed
      }

      if (body.dueDate !== undefined) {
        task.dueDate = body.dueDate
      }

      if (body.assignedToUserId !== undefined) {
        task.assigneeId = body.assignedToUserId
      }

      await manager.save(Task, task)
    })

    return this.get(context, id)
  }

  async delete(context: CoupleContext, id: string): Promise<null> {
    await this.tasks.remove(await this.locate(id, context.couple.id))

    return null
  }

  async overview(context: CoupleContext | null, today: string): Promise<TaskOverviewDto> {
    if (!context) {
      return {
        pendingCount: 0,
        overdueCount: 0,
        dueTodayCount: 0,
        lastTasks: [],
        responsibilities: []
      }
    }

    const coupleId = context.couple.id

    const pending = { coupleId, completed: false }

    const [pendingCount, overdueCount, dueTodayCount, lastTasks, groups] = await Promise.all([
      this.tasks.count({ where: pending }),
      this.tasks.count({ where: { ...pending, dueDate: LessThan(today) } }),
      this.tasks.count({ where: { ...pending, dueDate: today } }),
      this.tasks.find({
        where: { coupleId },
        relations: { assignee: { user: true } },
        order: { createdAt: 'DESC', id: 'DESC' },
        take: 4
      }),
      this.tasks
        .createQueryBuilder('task')
        .select('task.assigneeId', 'userId')
        .addSelect('COUNT(*)', 'pendingCount')
        .addSelect('SUM(CASE WHEN task.dueDate < :today THEN 1 ELSE 0 END)', 'overdueCount')
        .addSelect('SUM(CASE WHEN task.dueDate = :today THEN 1 ELSE 0 END)', 'dueTodayCount')
        .where('task.coupleId = :coupleId AND task.completed = :completed', {
          coupleId,
          completed: false,
          today
        })
        .groupBy('task.assigneeId')
        .getRawMany()
    ])

    const responsibilities = [null, ...context.couple.members.map((member) => member.user)].map(
      (partner) => {
        const group = groups.find((item) => item.userId === (partner?.id ?? null))

        return {
          user: partner ? UserMapper.toSummaryDto(partner) : null,
          pendingCount: Number(group?.pendingCount ?? 0),
          overdueCount: Number(group?.overdueCount ?? 0),
          dueTodayCount: Number(group?.dueTodayCount ?? 0)
        }
      }
    )

    return {
      pendingCount,
      overdueCount,
      dueTodayCount,
      lastTasks: lastTasks.map(TaskMapper.toDto),
      responsibilities
    }
  }

  private async verify(userId: string, coupleId: string, manager: EntityManager): Promise<void> {
    if (!(await this.memberships.contains(userId, coupleId, manager))) {
      throw new ApiException('error.invalid_task_assignee', HttpStatus.BAD_REQUEST)
    }
  }

  private validateDate(date?: string | null): void {
    if (date !== undefined && date !== null && !parseDate(date)) {
      throw new ApiException('error.invalid_task_date', HttpStatus.BAD_REQUEST)
    }
  }

  private async locate(id: string, coupleId: string): Promise<Task> {
    const task = await this.tasks.findOne({
      where: { id, coupleId },
      relations: { assignee: { user: true } }
    })

    if (!task) {
      throw new ApiException('error.task_not_found', HttpStatus.NOT_FOUND)
    }

    return task
  }
}
