# Module 4 — Middleware, Filters, Pipes, Guards, Interceptors

← [Module 3](module-03-modules.md) · [Mục lục](00-README-index.md) · [Module 5 →](module-05-configuration.md)

---

## Mục tiêu

- Nắm **thứ tự pipeline** và vai trò từng lớp.

## Nguyên lý hoạt động (lifecycle)

Thứ tự tiêu biểu: **Middleware → Guards → Interceptors (pre) → Pipes → Controller → Interceptors (post)**; **Exception filters** bắt lỗi phát sinh trên đường đi. Chi tiết: [Request lifecycle](https://docs.nestjs.com/fundamentals/request-lifecycle).

| Thành phần | Vai trò |
|------------|---------|
| **Middleware** | Giống Express `use`; không biết handler cụ thể — log, gắn `req` |
| **Guard** | Cho phép / từ chối vào handler (`CanActivate`) |
| **Pipe** | Validate / transform input |
| **Interceptor** | Bọc `Observable` — log, map response, timeout |
| **Exception filter** | Chuẩn hóa định dạng lỗi HTTP |

## Khái niệm cặn kẽ

- **`ExecutionContext`:** trừu tượng HTTP / RPC / WS — `switchToHttp()` hay dùng nhất.
- **Guard vs Middleware:** auth thường dùng **Guard** (có DI đầy đủ, metadata route rõ).

## Lưu ý & pitfall

- Middleware **Express-specific** khi dùng adapter Express; **Fastify** có pattern khác (doc Performance).
- **Interceptor** async phải return Observable/Promise đúng — tránh subscribe lẻ gây race.

## Mẹo & trick (tổng hợp)

- **`APP_GUARD` / `APP_PIPE` / `APP_INTERCEPTOR`** để đăng ký global (doc).
- `@Public()` + global JWT guard: mở từng endpoint công khai thay vì tắt guard toàn app.
- `@nestjs/throttler` cho endpoint public.

## Tài liệu

- [Middleware](https://docs.nestjs.com/middleware)
- [Exception filters](https://docs.nestjs.com/exception-filters)
- [Pipes](https://docs.nestjs.com/pipes)
- [Guards](https://docs.nestjs.com/guards)
- [Interceptors](https://docs.nestjs.com/interceptors)
- [Request lifecycle](https://docs.nestjs.com/fundamentals/request-lifecycle)

## Code mẫu — Middleware + đăng ký

```typescript
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    console.log(`[${req.method}] ${req.originalUrl}`);
    next();
  }
}
```

```typescript
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { LoggerMiddleware } from './logger.middleware';
import { CatsModule } from './cats/cats.module';

@Module({ imports: [CatsModule] })
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('cats');
  }
}
```

## Code mẫu — Guard (API key đơn giản)

```typescript
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const req = context.switchToHttp().getRequest();
    return Boolean(req.headers['x-api-key']);
  }
}
```

## Code mẫu — Interceptor bọc response

```typescript
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class VersionInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => ({
        apiVersion: '1',
        data,
      })),
    );
  }
}
```

## Checklist

- [ ] Nói được Middleware vs Guard vs Pipe
- [ ] Đọc lifecycle doc một lần end-to-end
- [ ] Biết pattern `@Public()` + global guard (khi làm auth)
