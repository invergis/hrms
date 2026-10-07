import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // In production the API sits behind one reverse proxy (Caddy). Without this,
  // every request appears to come from the proxy, so rate limits and login
  // lockouts would be shared by all users.
  app.set("trust proxy", 1);

  app.use(helmet());
  app.enableCors({
    origin: process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000",
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.setGlobalPrefix("api");

  const config = new DocumentBuilder()
    .setTitle("Invergis HRMS API")
    .setDescription("Payroll, Employees, Expenses, Revenue, Reports, and Settings")
    .setVersion("0.1")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document);

  // Hosts like Render assign the port via PORT; API_PORT is the local/docker setting.
  const port = process.env.PORT ?? process.env.API_PORT ?? 4000;
  await app.listen(port);
  console.log(`API listening on http://localhost:${port}/api`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}
bootstrap();
