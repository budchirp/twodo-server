import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

import { createValidationPipe } from '@/core/validation/api-validation.pipe'
import { AppModule } from '@/modules/app.module'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)

  app.useGlobalPipes(createValidationPipe())

  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Twodo API')
        .setDescription('HTTP API for Twodo clients')
        .setVersion('0.1.0')
        .addBearerAuth()
        .build()
    )
  )

  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'))
}

bootstrap().catch((error: unknown) => {
  Logger.error('Failed to start Twodo', error instanceof Error ? error.stack : String(error))
  process.exitCode = 1
})
