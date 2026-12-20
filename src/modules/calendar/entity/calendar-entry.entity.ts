import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

import { CalendarPeriodDetail } from '@/modules/calendar/entity/calendar-period-detail.entity'
import type { CalendarActivityType } from '@/modules/calendar/entity/calendar.enums'
import { Couple } from '@/modules/couple/entity/couple.entity'
import { User } from '@/modules/user/entity/user.entity'

@Entity('calendar_entries')
@Index(['coupleId', 'date'])
@Index(['creatorId'])
export class CalendarEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'couple_id', type: 'varchar' })
  coupleId: string

  @Column({ name: 'created_by_user_id', type: 'varchar' })
  creatorId: string

  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar' })
  type: CalendarActivityType

  @Column({ default: '', type: 'text' })
  notes: string

  @Column({ type: 'varchar', nullable: true })
  title: string | null

  @ManyToOne(
    () => Couple,
    (couple) => couple.entries,
    {
      onDelete: 'CASCADE'
    }
  )
  @JoinColumn({ name: 'couple_id' })
  couple: Couple

  @ManyToOne(
    () => User,
    (user) => user.calendarEntries,
    {
      onDelete: 'CASCADE'
    }
  )
  @JoinColumn({ name: 'created_by_user_id' })
  creator: User

  @OneToOne(
    () => CalendarPeriodDetail,
    (detail) => detail.entry
  )
  period: CalendarPeriodDetail | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date
}
