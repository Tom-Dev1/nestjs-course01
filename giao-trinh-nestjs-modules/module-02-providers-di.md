# Module 2 — Providers, Services & Dependency Injection

← [Module 1](module-01-controllers-routing.md) · [Mục lục](00-README-index.md) · [Module 3 →](module-03-modules.md)

---

## Mục tiêu

- `@Injectable`, đăng ký trong `Module`, inject qua **constructor**.

## Nguyên lý hoạt động

- Class có `@Injectable()` được Nest **đăng ký làm provider** — container biết cách `new` (hoặc tái sử dụng instance).
- **Mặc định scope SINGLETON:** một instance cho cả app (trừ khi đổi scope — Module 10).
- **Constructor injection:** tham số chỉ cần type `CatsService` (hoặc `@Inject(TOKEN)` với custom provider).

## Khái niệm cặn kẽ

- **Provider ≠ chỉ service:** có thể là factory, value, bất kỳ token nào doc “Custom providers” mô tả.
- **exports:** module con “cho phép” module cha hoặc module import **dùng** provider đã export.

## Lưu ý & pitfall

- **Quên khai báo trong `providers`:** lỗi resolve dependency — controller/service không inject được.
- **Circular dependency:** A inject B, B inject A → cần refactor hoặc `forwardRef` (Module 10); nên **tránh lạm dụng** `forwardRef`.
- **Mở DB connection per request** trong provider sai thiết kế — dùng pool (Module 7).

## Mẹo & trick (tổng hợp)

- Interface TypeScript **không tồn tại runtime:** inject interface hay dùng **abstract class** hoặc `InjectionToken` + `@Inject()`.
- Tổ chức theo **feature module** (controller + service + dto cùng folder) giúp scale codebase.

## Tài liệu

- [Providers](https://docs.nestjs.com/providers)
- [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers)

## Code mẫu — Service

```typescript
// cats.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class CatsService {
  private readonly cats: string[] = [];
  findAll(): string[] {
    return this.cats;
  }
  create(name: string): void {
    this.cats.push(name);
  }
}
```

## Code mẫu — Module đăng ký provider

```typescript
// cats.module.ts
import { Module } from '@nestjs/common';
import { CatsController } from './cats.controller';
import { CatsService } from './cats.service';

@Module({
  controllers: [CatsController],
  providers: [CatsService],
})
export class CatsModule {}
```

## Code mẫu — Controller inject service

```typescript
// cats.controller.ts
import { Controller, Get, Post, Body } from '@nestjs/common';
import { CatsService } from './cats.service';

@Controller('cats')
export class CatsController {
  constructor(private readonly catsService: CatsService) {}

  @Get()
  findAll() {
    return this.catsService.findAll();
  }

  @Post()
  create(@Body('name') name: string) {
    this.catsService.create(name);
    return { ok: true };
  }
}
```

**Luồng:** Nest tạo một `CatsService` (singleton), mỗi request vào `CatsController` dùng **cùng** instance đó (mặc định).

## Checklist

- [ ] `providers` / `exports`
- [ ] Hiểu singleton mặc định
- [ ] Biết interface cần token khi inject
