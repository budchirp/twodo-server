import 'reflect-metadata'

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'

import { createApiValidationPipe } from '@/core/validation/api-validation.pipe'
import { AppModule } from '@/modules/app.module'

async function main() {
  const app = await NestFactory.create(AppModule)

  app.useGlobalPipes(createApiValidationPipe())

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Twodo API')
      .setDescription('HTTP API for Twodo clients')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build()
  )

  SwaggerModule.setup('docs', app, document)

  const config = app.get(ConfigService)

  await app.listen(config.getOrThrow<number>('PORT'))
}

void main()
