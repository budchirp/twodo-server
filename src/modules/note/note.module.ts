import { CoupleDomainModule } from '@/modules/couple/couple-domain.module'
import { NoteService } from '@/modules/note/service/note.service'
import { NoteController } from '@/modules/note/note.controller'
import { AuthModule } from '@/modules/auth/auth.module'
import { Note } from '@/modules/note/entity/note.entity'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Module } from '@nestjs/common'

@Module({
  imports: [AuthModule, CoupleDomainModule, TypeOrmModule.forFeature([Note])],
  controllers: [NoteController],
  providers: [NoteService]
})
export class NoteModule {}
