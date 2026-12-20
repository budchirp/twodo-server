import { InjectRepository } from '@nestjs/typeorm'
import { HttpStatus, Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import type { CreateNoteDto, UpdateNoteDto } from '@/modules/note/dto/request.dto'
import { ApiException } from '@/core/exception/api.exception'
import type { CoupleContext } from '@/modules/couple/couple.types'
import type { NoteDto } from '@/modules/note/dto/response.dto'
import { NoteMapper } from '@/modules/note/note.mapper'
import { Note } from '@/modules/note/entity/note.entity'

@Injectable()
export class NoteService {
  constructor(
    @InjectRepository(Note)
    private readonly notes: Repository<Note>
  ) {}

  async list(context: CoupleContext): Promise<NoteDto[]> {
    return (
      await this.notes.find({
        where: { coupleId: context.couple.id },
        order: { createdAt: 'DESC', id: 'DESC' }
      })
    ).map(NoteMapper.toDto)
  }

  async create(context: CoupleContext, body: CreateNoteDto): Promise<NoteDto> {
    return NoteMapper.toDto(
      await this.notes.save(
        this.notes.create({
          coupleId: context.couple.id,
          title: body.title,
          content: body.content ?? ''
        })
      )
    )
  }

  async get(context: CoupleContext, id: string): Promise<NoteDto> {
    return NoteMapper.toDto(await this.locate(id, context.couple.id))
  }

  async update(context: CoupleContext, id: string, body: UpdateNoteDto): Promise<NoteDto> {
    const note = await this.locate(id, context.couple.id)

    if (body.title !== undefined) {
      note.title = body.title
    }

    if (body.content !== undefined) {
      note.content = body.content
    }

    return NoteMapper.toDto(await this.notes.save(note))
  }

  async delete(context: CoupleContext, id: string): Promise<null> {
    await this.notes.remove(await this.locate(id, context.couple.id))

    return null
  }

  async overview(
    context: CoupleContext | null
  ): Promise<{ totalCount: number; recentlyUpdated: NoteDto[] }> {
    if (!context) {
      return { totalCount: 0, recentlyUpdated: [] }
    }

    const coupleId = context.couple.id

    const [totalCount, notes] = await Promise.all([
      this.notes.count({ where: { coupleId } }),
      this.notes.find({
        where: { coupleId },
        order: { updatedAt: 'DESC', id: 'DESC' },
        take: 3
      })
    ])

    return { totalCount, recentlyUpdated: notes.map(NoteMapper.toDto) }
  }

  private async locate(id: string, coupleId: string): Promise<Note> {
    const note = await this.notes.findOne({ where: { id, coupleId } })

    if (!note) {
      throw new ApiException('error.note_not_found', HttpStatus.NOT_FOUND)
    }

    return note
  }
}
