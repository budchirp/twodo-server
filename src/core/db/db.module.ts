import { ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { entities } from '@/core/db/entities'
import { CalendarEvents1795219200000 } from '@/core/db/migrations/1795219200000-calendar-events'

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'better-sqlite3',
        database: config.getOrThrow<string>('DB_PATH'),
        entities,
        migrations: [CalendarEvents1795219200000],
        migrationsRun: true,
        synchronize: true
      })
    })
  ]
})
export class DbModule {}
