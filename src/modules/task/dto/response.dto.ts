import { ApiProperty } from '@nestjs/swagger'

import { UserSummaryDto } from '@/modules/user/dto/response.dto'

export class TaskDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  title: string

  @ApiProperty()
  description: string

  @ApiProperty()
  completed: boolean

  @ApiProperty({ format: 'date', nullable: true, type: String })
  dueDate: string | null

  @ApiProperty({ nullable: true, type: String })
  assignedToUserId: string | null

  @ApiProperty({ nullable: true, type: () => UserSummaryDto })
  assignedTo: UserSummaryDto | null

  @ApiProperty({ format: 'date-time' })
  createdAt: string

  @ApiProperty({ format: 'date-time' })
  updatedAt: string
}
