import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'

import { ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

import { CalendarEvents1795219200000 } from '@/core/db/migrations/1795219200000-calendar-events'
import { entities } from '@/core/db/entities'

const sidecars = {
  journals: ['-wal', '-shm', '-journal']
}

async function clearJournals(database: string): Promise<void> {
  if (database === ':memory:' || existsSync(database)) {
    return
  }

  await Promise.all(sidecars.journals.map((suffix) => rm(`${database}${suffix}`, { force: true })))
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const database = config.getOrThrow<string>('DB_PATH')

        await clearJournals(database)

        return {
          type: 'better-sqlite3',
          database,
          timeout: 10000,
          enableWAL: true,
          entities,
          migrations: [CalendarEvents1795219200000],
          migrationsRun: true,
          synchronize: true
        }
      }
    })
  ]
})
export class DbModule {}
