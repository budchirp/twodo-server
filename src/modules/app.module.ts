import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ConfigModule } from '@nestjs/config'
import { Module } from '@nestjs/common'

import { ApiResponseInterceptor } from '@/core/interceptor/api-response.interceptor'
import { ApiExceptionFilter } from '@/core/filter/api-exception.filter'
import { DatabaseGuard } from '@/core/db/database.guard'
import { CalendarModule } from '@/modules/calendar/calendar.module'
import { ServerModule } from '@/modules/server/server.module'
import { CoupleModule } from '@/modules/couple/couple.module'
import { InviteModule } from '@/modules/invite/invite.module'
import { OverviewModule } from '@/modules/overview/overview.module'
import { TaskModule } from '@/modules/task/task.module'
import { NoteModule } from '@/modules/note/note.module'
import { UserModule } from '@/modules/user/user.module'
import { AuthModule } from '@/modules/auth/auth.module'
import { validateEnv } from '@/core/env/env.validator'
import { I18nModule } from '@/core/i18n/i18n.module'
import { DbModule } from '@/core/db/db.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv
    }),
    DbModule,
    I18nModule,
    AuthModule,
    ServerModule,
    UserModule,
    CoupleModule,
    InviteModule,
    NoteModule,
    TaskModule,
    OverviewModule,
    CalendarModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: DatabaseGuard
    },
    {
      provide: APP_FILTER,
      useClass: ApiExceptionFilter
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ApiResponseInterceptor
    }
  ]
})
export class AppModule {}
