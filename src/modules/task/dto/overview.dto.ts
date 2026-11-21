import { ApiProperty } from '@nestjs/swagger'

import { TaskDto } from '@/modules/task/dto/response.dto'
import { UserSummaryDto } from '@/modules/user/dto/response.dto'

export class TaskResponsibilityDto {
  @ApiProperty({
    nullable: true,
    type: () => UserSummaryDto,
    description: 'Null means shared by both partners'
  })
  user: UserSummaryDto | null

  @ApiProperty()
  pendingCount: number

  @ApiProperty()
  overdueCount: number

  @ApiProperty()
  dueTodayCount: number
}

export class TaskOverviewDto {
  @ApiProperty()
  pendingCount: number

  @ApiProperty()
  overdueCount: number

  @ApiProperty()
  dueTodayCount: number

  @ApiProperty({
    type: () => [TaskDto],
    description:
      'Four newest tasks, including undated and completed tasks; not limited to the upcoming window'
  })
  lastTasks: TaskDto[]

  @ApiProperty({ type: () => [TaskResponsibilityDto] })
  responsibilities: TaskResponsibilityDto[]
}
