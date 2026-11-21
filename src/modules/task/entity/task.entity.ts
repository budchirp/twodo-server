import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

import { CoupleMember } from '@/modules/couple/entity/couple-member.entity'
import { Couple } from '@/modules/couple/entity/couple.entity'

@Entity('tasks')
@Index(['coupleId'])
@Index(['coupleId', 'completed', 'dueDate'])
@Index(['assignedToUserId'])
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'couple_id', type: 'varchar' })
  coupleId: string

  @Column({ type: 'varchar' })
  title: string

  @Column({ default: '', type: 'text' })
  description: string

  @ManyToOne(
    () => Couple,
    (couple) => couple.tasks,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({ name: 'couple_id' })
  couple: Couple

  @Column({ default: false, type: 'boolean' })
  completed: boolean

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate: string | null

  // A null assignee means both partners share responsibility.
  @Column({ name: 'assigned_to_user_id', type: 'varchar', nullable: true })
  assignedToUserId: string | null

  @ManyToOne(() => CoupleMember, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_user_id', referencedColumnName: 'userId' })
  assignedMember: CoupleMember | null

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date
}
