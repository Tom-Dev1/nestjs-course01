# Module 5 — Configuration (`ConfigModule`)

← [Module 4](module-04-middleware-pipeline.md) · [Mục lục](00-README-index.md) · [Module 6 →](module-06-validation-serialization.md)

---

## Mục tiêu

- Quản lý biến môi trường qua `ConfigModule` / `ConfigService`.

## Nguyên lý hoạt động

- **`ConfigModule.forRoot`** load `.env` (và biến OS), có thể **global** để mọi module inject `ConfigService`.
- Có thể kết hợp **schema validation** (Joi/Zod) để **fail fast** khi thiếu env.

## Khái niệm cặn kẽ

- **12-factor:** config tách khỏi code; không hard-code secret.

## Lưu ý & pitfall

- **`.env` lên git:** nguy hiểm; dùng `.env.example`.
- Một số setup khuyên load `dotenv` sớm nếu bootstrap tùy chỉnh đọc env ngoài `ConfigService`.

## Mẹo & trick (tổng hợp)

- `infer: true` với `ConfigService.get` (doc) cho type chặt hơn.
- `forRootAsync` + factory khi config phụ thuộc async.

## Tài liệu

- [Configuration](https://docs.nestjs.com/techniques/configuration)

## Cài package

```bash
npm install @nestjs/config
```

## Code mẫu — Global config

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
  ],
})
export class AppModule {}
```

## Code mẫu — Inject `ConfigService`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppService {
  constructor(private readonly config: ConfigService) {}

  getPort(): number {
    return this.config.get<number>('PORT', { infer: true }) ?? 3000;
  }
}
```

## Checklist

- [ ] Secret không commit
- [ ] Biết `forRootAsync` khi cần
