import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common'

import type { CoupleRequest } from '@/modules/couple/couple.types'
import { CoupleAccessService } from '@/modules/couple/service/couple-access.service'

@Injectable()
export class CoupleGuard implements CanActivate {
  constructor(private readonly access: CoupleAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CoupleRequest>()

    request.coupleContext = await this.access.require(request.auth.user)

    return true
  }
}
