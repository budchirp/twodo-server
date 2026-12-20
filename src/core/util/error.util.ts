import { Logger } from '@nestjs/common'

export function errorStack(error: unknown): string {
  if (error instanceof Error) {
    const cause =
      error.cause === undefined
        ? ''
        : `\nCause: ${error.cause instanceof Error ? error.cause.stack : String(error.cause)}`

    return `${error.stack ?? error.message}${cause}`
  }

  return String(error)
}

export function logError(context: string, error: unknown): void {
  new Logger(context).error(errorStack(error))
}
