# Module 10 — Dynamic module, Scope, Lifecycle, Circular dependency

← [Module 9](module-09-authentication-security.md) · [Mục lục](00-README-index.md) · [Module 11 →](module-11-track-tuy-chon.md)

---

## Mục tiêu

- Dynamic `forRoot` / `forRootAsync`; **scope** DI; lifecycle hooks; xử lý **circular**.

## Nguyên lý hoạt động

- **Dynamic module:** `DatabaseModule.forRoot({ ... })` truyền cấu hình lúc import.
- **Scope DEFAULT / REQUEST / TRANSIENT:** quyết định số instance; **REQUEST** tốn hơn, chỉ khi cần context theo request.
- **Lifecycle:** `onModuleInit` sau khi dependency sẵn sàng; `onModuleDestroy` dọn tài nguyên.
- **Circular:** `forwardRef(() => X)` — có thể **cả hai phía**; **thứ tự khởi tạo không đảm bảo** (doc).

## Lưu ý & pitfall

- `forwardRef` là **chữa triệu chứng** — ưu tiên tách boundary / event.
- **REQUEST scope + circular** dễ `undefined` (doc).

## Mẹo & trick (tổng hợp)

- `ModuleRef.get()` hoặc lazy resolve một bên để phá vòng.
- Đọc [Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) và [LogRocket](https://blog.logrocket.com/avoid-circular-dependencies-nestjs).

## Tài liệu

- [Dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules)
- [Injection scopes](https://docs.nestjs.com/fundamentals/injection-scopes)
- [Lifecycle](https://docs.nestjs.com/fundamentals/lifecycle-events)
- [Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency)

## Code mẫu — lifecycle

```typescript
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';

@Injectable()
export class DemoService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoService.name);

  onModuleInit() {
    this.logger.log('Module init');
  }

  onModuleDestroy() {
    this.logger.log('Module destroy');
  }
}
```

## Code mẫu — `forwardRef` (hai service phụ thuộc lẫn nhau — chỉ khi bất đắc dĩ)

```typescript
import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { BService } from './b.service';

@Injectable()
export class AService {
  constructor(
    @Inject(forwardRef(() => BService))
    private readonly b: BService,
  ) {}
}
```

## Checklist

- [ ] Hiểu khi nào cần REQUEST scope
- [ ] Biết refactor thay `forwardRef` khi có thể
