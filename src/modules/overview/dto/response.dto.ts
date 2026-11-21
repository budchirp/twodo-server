import { ApiProperty } from '@nestjs/swagger'

import { CoupleDto } from '@/modules/couple/dto/response.dto'
import { TaskOverviewDto } from '@/modules/task/dto/overview.dto'
import { NoteDto } from '@/modules/note/dto/response.dto'
import { UserSummaryDto } from '@/modules/user/dto/response.dto'
import { CalendarEntryDto, PeriodSummaryDto } from '@/modules/calendar/dto/response.dto'

export class AnniversaryDto {
  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty()
  yearsTogether: number

  @ApiProperty()
  daysUntil: number
}

export class RelationshipSummaryDto {
  @ApiProperty({ enum: ['paired', 'waiting_for_partner'] })
  status: 'paired' | 'waiting_for_partner'

  @ApiProperty()
  memberCount: number
}

export class CoupleOverviewDto extends CoupleDto {
  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Elapsed calendar days since the relationship started; start day is zero'
  })
  daysTogether: number | null

  @ApiProperty({ nullable: true, type: () => AnniversaryDto })
  nextAnniversary: AnniversaryDto | null

  @ApiProperty({ type: () => RelationshipSummaryDto })
  relationshipSummary: RelationshipSummaryDto
}

export class CalendarOverviewDto {
  @ApiProperty({
    type: () => [CalendarEntryDto],
    description: 'Today’s saved entries'
  })
  todayEntries: CalendarEntryDto[]

  @ApiProperty({
    type: () => [CalendarEntryDto],
    description: 'Up to five saved events after today within the overview window'
  })
  upcomingEvents: CalendarEntryDto[]
}

export class NotesOverviewDto {
  @ApiProperty()
  totalCount: number

  @ApiProperty({ type: () => [NoteDto], description: 'Three most recently updated notes' })
  recentlyUpdated: NoteDto[]
}

export class OverviewDto {
  @ApiProperty({ format: 'date-time' })
  generatedAt: string

  @ApiProperty({ format: 'date' })
  date: string

  @ApiProperty({ format: 'date' })
  windowEndDate: string

  @ApiProperty({ type: () => UserSummaryDto })
  user: UserSummaryDto

  @ApiProperty({ type: () => CoupleOverviewDto, nullable: true })
  couple: CoupleOverviewDto | null

  @ApiProperty({ type: () => TaskOverviewDto })
  tasks: TaskOverviewDto

  @ApiProperty({ type: () => CalendarOverviewDto })
  calendar: CalendarOverviewDto

  @ApiProperty({ type: () => NotesOverviewDto })
  notes: NotesOverviewDto

  @ApiProperty({ type: () => PeriodSummaryDto, nullable: true })
  period: PeriodSummaryDto | null
}
