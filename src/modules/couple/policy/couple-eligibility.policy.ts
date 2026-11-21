import { HttpStatus } from '@nestjs/common'

import { ApiException } from '@/core/exception/api.exception'
import { type User, UserGender } from '@/modules/user/entity/user.entity'

export function assertCoupleGenders(
  sender: Pick<User, 'gender'>,
  receiver: Pick<User, 'gender'>
): void {
  const eligible =
    (sender.gender === UserGender.Male && receiver.gender === UserGender.Female) ||
    (sender.gender === UserGender.Female && receiver.gender === UserGender.Male)

  if (!eligible) {
    throw new ApiException('error.invite_gender_mismatch', HttpStatus.BAD_REQUEST)
  }
}
