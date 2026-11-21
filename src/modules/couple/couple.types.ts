import type { AuthenticatedRequest } from '@/modules/auth/auth.types'
import type { Couple } from '@/modules/couple/entity/couple.entity'
import type { User } from '@/modules/user/entity/user.entity'

export type CoupleContext = { user: User; couple: Couple }

export type CoupleRequest = AuthenticatedRequest & { coupleContext?: CoupleContext }
