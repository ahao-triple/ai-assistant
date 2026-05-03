/**
 * 文件说明：Nest 应用启动入口，负责启用全局校验、统一响应结构和异常处理。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 这里允许跨域，是为了让本地 Vite 前端和后端在不同端口下也能直接联调。
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // 全局校验管道会统一执行 DTO 校验，并且自动去掉未声明字段，避免脏数据进入业务层。
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // 统一响应包装与统一异常结构放在全局层处理，减少每个 Controller 重复代码。
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
