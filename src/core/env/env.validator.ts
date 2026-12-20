type Environment = Record<string, unknown>

function readInteger(config: Environment, key: string, fallback: number): number {
  const raw = config[key]

  if (raw === undefined || raw === '') {
    return fallback
  }

  const value = Number(raw)

  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${key} must be a positive integer`)
  }

  return value
}

function readString(config: Environment, key: string, fallback: string): string {
  const value = config[key]

  return typeof value === 'string' && value.trim() !== '' ? value : fallback
}

export function validateEnv(config: Environment) {
  return {
    ...config,
    PORT: readInteger(config, 'PORT', 8080),
    DB_HOST: readString(config, 'DB_HOST', 'localhost'),
    DB_PORT: readInteger(config, 'DB_PORT', 5432),
    DB_USER: readString(config, 'DB_USER', 'postgres'),
    DB_PASSWORD: readString(config, 'DB_PASSWORD', ''),
    DB_NAME: readString(config, 'DB_NAME', 'twodo'),
    UNIBYTE_API_URL: readString(config, 'UNIBYTE_API_URL', 'http://localhost:8000')
  }
}
