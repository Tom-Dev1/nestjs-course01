# Module 8 — OpenAPI (Swagger), Versioning, CORS

← [Module 7](module-07-database.md) · [Mục lục](00-README-index.md) · [Module 9 →](module-09-authentication-security.md)

---

## Mục tiêu

- Swagger mô tả contract; **versioning** API; **CORS** an toàn.

## Nguyên lý hoạt động

- **Swagger:** metadata + DTO → OpenAPI; FE/QA tham chiếu cùng contract.
- **Versioning:** URI / Header / Media type — chọn một; URI dễ debug.
- **CORS:** policy trình duyệt; production tránh `origin: '*'` khi dùng cookie / credential.

## Lưu ý & pitfall

- Đổi DTO không version → có thể break client.
- Swagger trên prod có thể lộ schema — tắt hoặc bảo vệ route `/api`.

## Mẹo & trick (tổng hợp)

- `@ApiTags`, `@ApiOperation`, `@ApiProperty` giúp doc rõ.
- DTO + `ValidationPipe` + Swagger = doc sát hành vi runtime.

## Tài liệu

- [OpenAPI](https://docs.nestjs.com/openapi/introduction)
- [Versioning](https://docs.nestjs.com/techniques/versioning)
- [CORS](https://docs.nestjs.com/security/cors)

```bash
npm install @nestjs/swagger
```

## Code mẫu — Swagger trong `bootstrap`

```typescript
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Học Nest')
    .setVersion('1.0')
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, doc);

  await app.listen(3000);
}
bootstrap();
```

## Code mẫu — URI versioning

```typescript
import { VersioningType } from '@nestjs/common';

app.enableVersioning({
  type: VersioningType.URI,
});
```

```typescript
import { Controller, Get, Version } from '@nestjs/common';

@Controller('hello')
export class HelloController {
  @Version('1')
  @Get()
  v1() {
    return { v: 1 };
  }
}
```

## Code mẫu — CORS chỉ định origin

```typescript
app.enableCors({
  origin: ['https://app.example.com'],
  credentials: true,
});
```

## Checklist

- [ ] Swagger chạy local (`/api`)
- [ ] CORS whitelist trên prod
