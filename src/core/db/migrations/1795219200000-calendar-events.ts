import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CalendarEvents1795219200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('calendar_entries'))) {
      return
    }

    if (!(await queryRunner.hasColumn('calendar_entries', 'title'))) {
      await queryRunner.query('ALTER TABLE "calendar_entries" ADD COLUMN "title" varchar')
    }

    await queryRunner.query(`
      UPDATE "calendar_entries"
      SET "type" = 'event',
          "title" = CASE WHEN trim("notes") = '' THEN 'Ovulation' ELSE "notes" END,
          "notes" = ''
      WHERE "type" = 'ovulation'
    `)

    if (await queryRunner.hasColumn('calendar_entries', 'is_important')) {
      // Native DROP COLUMN keeps the parent table and its period-detail references intact.
      await queryRunner.query('ALTER TABLE "calendar_entries" DROP COLUMN "is_important"')
    }
  }

  async down(): Promise<void> {
    throw new Error('Calendar events cannot be rolled back without a database backup')
  }
}
