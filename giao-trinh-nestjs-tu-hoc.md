# Giáo trình tự học NestJS (theo Documentation + tổng hợp cộng đồng)

> **Bản tách theo module (1 file = 1 bài):** thư mục [`giao-trinh-nestjs-modules/`](giao-trinh-nestjs-modules/00-README-index.md) — có điều hướng Previous/Next và cùng nội dung + ví dụ code.

> **Nguồn gốc:** lộ trình theo [docs.nestjs.com](https://docs.nestjs.com/), bổ sung **nguyên lý**, **khái niệm**, **lưu ý** và **mẹo** từ bài viết/cộng đồng (không thay thế doc — luôn đối chiếu phiên bản Nest bạn đang cài).

**Mỗi module** gồm: *Mục tiêu → Nguyên lý hoạt động → Khái niệm cặn kẽ → Lưu ý / pitfall → Mẹo & trick (tổng hợp) → Tài liệu → Code mẫu → Checklist.*

---

## Tổng hợp nguồn tham khảo ngoài doc (research)

| Nguồn | Nội dung rút ra |
|--------|------------------|
| [NestJS — Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) | `forwardRef`, `ModuleRef`, hạn chế cặp phụ thuộc hai chiều |
| [LogRocket — Avoid circular dependencies in NestJS](https://blog.logrocket.com/avoid-circular-dependencies-nestjs) | refactor module, barrel files, khi nào thật sự cần `forwardRef` |
| [Medium — NestJS practices to avoid at scale](https://medium.com/@connect.hashblock/10-nestjs-practices-to-avoid-at-scale-d8c0f12acc8e) | fat controller, sync nặng trên request thread, validation bỏ qua, scope DI |
| Cộng đồng ValidationPipe | `transform: true`, `@Type()` cho nested DTO, `emitDecoratorMetadata` trong `tsconfig` |
| [Encore — NestJS project structure](https://encore.dev/articles/nestjs-project-structure-best-practices) | tổ chức theo feature, `@Global()` dùng tiết kiệm |

Luôn ưu tiên **doc chính thức** khi có mâu thuẫn với bài blog cũ.

---

## Cách dùng file này

- Học tuần tự Module 0 → 8; Module 9–12 và 11-tùy-chọn theo nhu cầu.
- Đánh dấu checklist; chạy lại code mẫu trên project riêng.
- Phiên bản Nest thay đổi: đối chiếu `package.json` với docs.

---

# MODULE 0 — Chuẩn bị & chạy app đầu tiên

## Mục tiêu

- Hiểu Nest là framework Node **modular + DI (IoC)**.
- Tạo project, chạy `start`, biết `AppModule` là **module gốc** của cây DI.

## Nguyên lý hoạt động

1. **`NestFactory.create(AppModule)`** khởi tạo **ứng dụng**: đọc metadata từ decorator (`@Module`, `@Controller`, `@Injectable`…), dựng **dependency graph**, đăng ký router HTTP (mặc định Express).
2. **`bootstrap()` là async** vì `create()` và `listen()` là bất đồng bộ (I/O, khởi tạo adapter).
3. **`listen(port)`** gắn server vào cổng; request sau đó đi qua pipeline Nest (middleware → guards → … → controller).

Đằng sau: TypeScript **decorator** + `reflect-metadata` để runtime biết “class này là controller, method nào là GET” — không cần bạn tự `app.get('/path', fn)` như Express thuần.

## Khái niệm cặn kẽ

- **IoC (Inversion of Control):** bạn không `new Service()` trong controller; **container** tạo và **inject** — dễ test, dễ thay implementation.
- **Entry point:** file `main.ts` là điểm vào process Node; có thể dùng `NestFactory.createApplicationContext` cho worker không HTTP.

## Lưu ý & pitfall

- **`bootstrap()` lỗi:** nên `.catch()` hoặc try/catch log rõ — tránh process “chết câm”.
- **Port đã được dùng:** đổi `PORT` hoặc tắt process cũ.
- **Phiên bản Node:** xem `engines` trong doc Nest cho major tương thích.

## Mẹo & trick (tổng hợp)

- **`app.enableShutdownHooks()`** (trước `listen`) để SIGTERM graceful — quan trọng khi chạy Docker/Kubernetes.
- Tách config port/host ra env sớm (`PORT`) để deploy đồng nhất.

## Tài liệu

- [Introduction](https://docs.nestjs.com/)
- [First steps](https://docs.nestjs.com/first-steps)

## Lệnh

```bash
npx @nestjs/cli new hoc-nestjs --package-manager npm
cd hoc-nestjs
npm run start:dev
```

## Code mẫu — `main.ts`

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

## Checklist Module 0

- [ ] Tạo project bằng CLI
- [ ] Chạy được endpoint mặc định
- [ ] Đọc xong First steps; hiểu IoC là gì

---

# MODULE 1 — Controllers & routing

## Mục tiêu

- Map **method + path** HTTP → handler; đọc param, query, body, header.

## Nguyên lý hoạt động

- **`@Controller('prefix')`** gắn cả class vào router; mỗi `@Get()`, `@Post()`… đăng ký một route.
- **Thứ tự khai báo route có ý nghĩa:** route **cụ thể** (vd. `debug/ua`) nên khai báo **trước** route param (`:id`) nếu cùng level, tránh `:id` “nuốt” segment tĩnh (sai thì đổi thứ tự hoặc đổi path).
- **Return value:** object/array → Nest serialize JSON; `string` → text; có thể dùng `@Res()` để tự ghi response (khi đó **defaults** của Nest có thể bị bỏ qua — đọc doc “Request object”).

## Khái niệm cặn kẽ

- **`@Param('id')`:** lấy từ path; luôn là string từ HTTP — cần số thì parse + validate (Pipe).
- **`@Query`:** key-value URL; optional rất thường gặp.
- **`@Body()`:** parse JSON body (body-parser của adapter).
- **`@HttpCode`:** mặc định POST thường 201 nếu empty ở một số version — chủ động set cho API nhất quán.

## Lưu ý & pitfall

- **Fat controller:** nhét logic nghiệp vụ, pricing, rule DB vào controller → khó test, khó reuse; chuyển sang service/use case (cộng đồng scale hay cảnh báo).
- **Không validate body inline** kiểu `{ name: string }` trong production — dùng DTO + `ValidationPipe` (Module 6).

## Mẹo & trick (tổng hợp)

- Dùng **versioning** (Module 8) sớm nếu API public.
- `@Header()` / `@Redirect()` khi cần response đặc biệt.

## Tài liệu

- [Controllers](https://docs.nestjs.com/controllers)

## Code mẫu

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Headers,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

@Controller('cats')
export class CatsController {
  @Get()
  findAll(@Query('age') age?: string): string {
    return `List cats, filter age=${age ?? 'any'}`;
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return { id };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: { name: string }) {
    return { created: true, name: body.name };
  }

  @Get('debug/ua')
  ua(@Headers('user-agent') ua?: string) {
    return { userAgent: ua };
  }
}
```

## Checklist Module 1

- [ ] `@Controller` prefix
- [ ] Hiểu thứ tự route tĩnh vs `:param`
- [ ] `@Param`, `@Query`, `@Body`, `@Headers`
- [ ] Tránh business logic dày trong controller

---

# MODULE 2 — Providers, Services, DI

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
- **Circular dependency:** A inject B, B inject A → cần refactor (tách interface/event) hoặc `forwardRef` (Module 10); LogRocket/docs nhấn mạnh **tránh lạm dụng**.
- **Mở DB connection per request** trong provider sai thiết kế — dùng pool (Module 7).

## Mẹo & trick (tổng hợp)

- Interface TypeScript **không tồn tại runtime:** inject interface hay dùng **abstract class** hoặc `InjectionToken` + `@Inject()`.
- Tổ chức theo **feature module** (controller + service + dto cùng folder) giúp scale codebase.

## Tài liệu

- [Providers](https://docs.nestjs.com/providers)
- [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers)

## Code mẫu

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

## Checklist Module 2

- [ ] `providers` / `exports`
- [ ] Hiểu singleton mặc định
- [ ] Biết interface cần token khi inject

---

# MODULE 3 — Modules

## Mục tiêu

- `imports` / `exports`; `@Global()` khi **thực sự** cross-cutting.

## Nguyên lý hoạt động

- **`@Module`** metadata định nghĩa **phạm vi đóng gói**: controller/ provider nào thuộc module nào.
- **`imports`:** module khác được “gắn” vào context DI hiện tại (để dùng provider export).
- **`@Global()`:** module import một lần ở root, provider export có mặt khắp nơi — **lạm dụng** sẽ làm dependency ẩn, khó trace graph.

## Khái niệm cặn kẽ

- **Feature module:** một bounded feature (users, orders).
- **Shared module:** chỉ export util không phình thành “god module”.

## Lưu ý & pitfall

- **Static / eager load:** mặc định tả hết module khi boot (có lazy module cho use case đặc biệt).
- **Circular import file TS** (đặc biệt `index.ts` barrel): dễ gây lỗi khó hiểu — doc/trào lưu khuyên cẩn trọng với barrel.

## Mẹo & trick (tổng hợp)

- Dùng **Devtools** (doc) để visualize graph khi debug dependency.
- Dynamic module `forRoot` cho infra (Config, DB) — Module 10.

## Tài liệu

- [Modules](https://docs.nestjs.com/modules)

## Code mẫu

```typescript
import { Module } from '@nestjs/common';
import { CatsModule } from './cats/cats.module';

@Module({
  imports: [CatsModule],
})
export class AppModule {}
```

## Checklist Module 3

- [ ] `imports` / `exports` đúng nhu cầu
- [ ] Chỉ `@Global()` cho vài module (config, logger…)

---

# MODULE 4 — Middleware, Filters, Pipes, Guards, Interceptors

## Mục tiêu

- Nắm **thứ tự pipeline** và vai trò từng lớp.

## Nguyên lý hoạt động (tóm tắt lifecycle)

Thứ tự tiêu biểu: **Middleware → Guards → Interceptors (pre) → Pipes → Controller → Interceptors (post)**; **Exception filters** bắt lỗi phát sinh trên đường đi. Chi tiết: [Request lifecycle](https://docs.nestjs.com/fundamentals/request-lifecycle).

- **Middleware:** giống Express `use`, **không** biết handler cụ thể; dùng log, gắn raw `req.prop`.
- **Guard:** quyết định **có vào handler không** (auth/authz); trả `false` hoặc throw.
- **Pipe:** **transform + validate** input (hoặc throw).
- **Interceptor:** bọc `Observable` — map response, timeout, logging quanh handler.
- **Exception filter:** định dạng lỗi HTTP thống nhất.

## Khái niệm cặn kẽ

- **`ExecutionContext`:** trừu tượng hóa HTTP vs RPC vs WS — `switchToHttp()` phổ biến nhất.
- **Guard vs Middleware:** auth thường dùng Guard vì có metadata route, DI đầy đủ, order rõ.

## Lưu ý & pitfall

- Middleware **Express-specific** khi dùng adapter Express; đổi **Fastify** cần pattern khác (doc Performance).
- **Interceptor** async phải return Observable/Promise đúng cách — tránh subscribe lẻ gây race.

## Mẹo & trick (tổng hợp)

- **`APP_GUARD` / `APP_PIPE` / `APP_INTERCEPTOR`** để đăng ký global bằng provider token (doc).
- `@Public()` + global JWT guard (pattern enterprise): mở endpoint cụ thể thay vì tắt guard toàn cục (cộng đồng).
- Rate limit `@nestjs/throttler` cho endpoint public.

## Tài liệu

- [Middleware](https://docs.nestjs.com/middleware)
- [Exception filters](https://docs.nestjs.com/exception-filters)
- [Pipes](https://docs.nestjs.com/pipes)
- [Guards](https://docs.nestjs.com/guards)
- [Interceptors](https://docs.nestjs.com/interceptors)
- [Request lifecycle](https://docs.nestjs.com/fundamentals/request-lifecycle)

## Code mẫu — middleware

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

## Code mẫu — guard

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

## Code mẫu — interceptor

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

## Checklist Module 4

- [ ] Nói được Middleware vs Guard vs Pipe
- [ ] Đọc lifecycle doc một lần end-to-end
- [ ] Biết pattern `@Public()` + global guard (khi làm auth)

---

# MODULE 5 — Configuration

## Mục tiêu

- Quản lý biến môi trường qua `ConfigModule` / `ConfigService`.

## Nguyên lý hoạt động

- **`ConfigModule.forRoot`** load `.env` (và biến OS), có thể **global** để mọi module inject `ConfigService`.
- Có thể kết hợp **schema validation** (Joi/Zod) để **fail fast** khi thiếu env.

## Khái niệm cặn kẽ

- **12-factor:** config tách khỏi code; không hard-code secret.

## Lưu ý & pitfall

- **`.env` lên git:** nguy hiểm; dùng `.env.example`.
- Load env **trước** khi dùng trong `NestFactory` nếu bạn tự đọc biến ngoài ConfigService (một số bài khuyên `dotenv` sớm để tránh race nhỏ khi bootstrap tùy chỉnh).

## Mẹo & trick (tổng hợp)

- `infer: true` với generic `get` (doc) cho type an toàn hơn.
- `forRootAsync` + `ConfigFactory` khi phụ thuộc async.

## Tài liệu

- [Configuration](https://docs.nestjs.com/techniques/configuration)

```bash
npm install @nestjs/config
```

## Code mẫu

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

## Checklist Module 5

- [ ] Secret không commit
- [ ] Biết `forRootAsync` khi cần

---

# MODULE 6 — Validation & Serialization

## Mục tiêu

- `class-validator` + `class-transformer` + **`ValidationPipe`** — hợp đồng input ở boundary.

## Nguyên lý hoạt động

- **`ValidationPipe`** dựa trên metadata decorator của `class-validator` trên **class DTO** (không phải interface TS).
- **`transform: true`** gọi `class-transformer` để plain object → instance class → kích hoạt validation nested đúng cách.
- **`whitelist: true`** loại field không khai báo trên DTO → giảm **mass assignment** / dữ liệu lạ.

## Khái niệm cặn kẽ

- **`forbidNonWhitelisted`:** client gửi field thừa → **400** rõ ràng thay vì im lặng strip (tùy policy API).
- **Nested DTO:** cần `@ValidateNested()` + `@Type(() => ChildDto)` — thiếu `@Type()` là decorator con **không chạy** (lỗi phổ biến trong blog/fixdevs).

## Lưu ý & pitfall

- **`emitDecoratorMetadata`** trong `tsconfig` — cần cho một số tích hợp; kiểm tra doc Validation nếu pipe “bơ” decorator.
- Thiếu `transform: true` → mọi thứ vẫn là string / plain object.

## Mẹo & trick (tổng hợp)

- DTO **riêng** cho Create vs Update (partial).
- `transformOptions.enableImplicitConversion` — tiện nhưng hiểu trade-off kiểu dữ liệu.

## Tài liệu

- [Validation](https://docs.nestjs.com/techniques/validation)
- [Serialization](https://docs.nestjs.com/techniques/serialization)

```bash
npm install class-validator class-transformer
```

## Code mẫu

```typescript
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
```

```typescript
import { ValidationPipe } from '@nestjs/common';

app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

## Checklist Module 6

- [ ] Global `ValidationPipe` với whitelist
- [ ] Nested: `@Type()` + `@ValidateNested`
- [ ] `@Exclude` response khi không muốn leak field

---

# MODULE 7 — Database (TypeORM / Prisma)

## Mục tiêu

- Kết nối DB qua module; **migration** production; **không** `synchronize: true` trên prod.

## Nguyên lý hoạt động

- **TypeORM `forRoot`:** một connection pool cho app; **feature** dùng `forFeature([Entity])`.
- **Repository / DataSource:** truy vấn qua abstraction ORM; với kiến trúc sạch có thể bọc trong adapter (xem `AI-HEXAGONAL-NEST-SPEC.md`).

## Khái niệm cặn kẽ

- **Unit of Work / transaction:** TypeORM `QueryRunner`, Prisma `$transaction` — chọn một pattern nhất quán.

## Lưu ý & pitfall

- **`synchronize: true`:** tiện dev, **nguy hiểm** prod — có thể phá schema.
- **SQL injection:** luôn parameterized; ORM không phải miễn nhiễm nếu viết raw SQL cẩu thả.
- Tránh **sync bcrypt** trên request hot path — dùng async hoặc queue.

## Mẹo & trick (tổng hợp)

- Repository method nhỏ, **single responsibility** (clean module) thay vì “god repository”.
- Healthcheck DB qua `@nestjs/terminus` khi production.

## Tài liệu

- [Database](https://docs.nestjs.com/techniques/database)
- [Prisma](https://docs.nestjs.com/recipes/prisma)

## Code mẫu — TypeORM (ý tưởng)

```typescript
TypeOrmModule.forRoot({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'user',
  password: 'pass',
  database: 'db',
  entities: [],
  synchronize: false,
});
```

> Tổ chức domain/infra: `AI-HEXAGONAL-NEST-SPEC.md`.

## Checklist Module 7

- [ ] Migration cho production
- [ ] Pool / timeout cấu hình theo môi trường

---

# MODULE 8 — OpenAPI, Versioning, CORS

## Mục tiêu

- Swagger mô tả contract; **versioning** API; **CORS** an toàn.

## Nguyên lý hoạt động

- **Swagger:** reflect metadata + DTO → OpenAPI document; giúp FE và QA đồng bộ.
- **Versioning:** URI/Header/Media type — chọn một; URI dễ debug.
- **CORS:** browser policy; production **không** `origin: '*'` nếu có cookie/credential.

## Lưu ý & pitfall

- DTO đổi mà không đổi version → break client — versioning giải quyết.
- Swagger **lộ** schema nội bộ — có thể tắt trên prod hoặc bảo vệ route `/api`.

## Mẹo & trick (tổng hợp)

- Plugin Swagger + `ValidationPipe` + DTO = doc gần sát runtime.
- Dùng `@ApiTags`, `@ApiOperation` cho đọc.

## Tài liệu

- [OpenAPI](https://docs.nestjs.com/openapi/introduction)
- [Versioning](https://docs.nestjs.com/techniques/versioning)
- [CORS](https://docs.nestjs.com/security/cors)

```bash
npm install @nestjs/swagger
```

```typescript
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

const config = new DocumentBuilder().setTitle('Học Nest').setVersion('1.0').build();
const doc = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api', app, doc);
```

## Checklist Module 8

- [ ] Swagger chạy local
- [ ] CORS whitelist origin thật trên prod

---

# MODULE 9 — Authentication & Security

## Mục tiêu

- Auth (Passport/JWT thường gặp), phân quyền, hash password đúng cách.

## Nguyên lý hoạt động

- **Strategy** xác thực credential → **Guard** gắn route.
- **JWT** stateless — cân nhắc refresh token, revoke, clock skew.

## Lưu ý & pitfall

- **Secret** JWT trong env; rotate định kỳ nếu cần.
- **Brute force:** rate limit login.
- **RBAC:** doc Authorization — decorator `@Roles` + guard.

## Mẹo & trick (tổng hợp)

- `@Public()` cho health/webhook thay vì nới guard global.
- Argon2/bcrypt **async**.

## Tài liệu

- [Authentication](https://docs.nestjs.com/security/authentication)
- [Authorization](https://docs.nestjs.com/security/authorization)
- [Encryption & Hashing](https://docs.nestjs.com/security/encryption-and-hashing)

## Checklist Module 9

- [ ] Hash password không sync trên hot path
- [ ] Guard JWT + refresh flow nếu cần

---

# MODULE 10 — Dynamic module, Scope, Lifecycle, Circular dependency

## Mục tiêu

- Dynamic `forRoot`/`forRootAsync`; **scope** DI; hook lifecycle; xử lý **circular**.

## Nguyên lý hoạt động

- **Dynamic module:** module nhận config lúc import (`DatabaseModule.forRoot({...})`).
- **Scope DEFAULT / REQUEST / TRANSIENT:** ảnh hưởng số instance và hiệu năng — **REQUEST** đắt hơn, dùng khi cần context request trong provider.
- **Lifecycle:** `onModuleInit` sau khi dependency sẵn sàng; `onModuleDestroy` dọn resource.
- **Circular:** Nest dùng `forwardRef(() => X)` — **cả hai phía** có thể cần; thứ tự init **không đảm bảo** theo ý bạn (doc).

## Lưu ý & pitfall

- `forwardRef` là **chữa triệu chứng** — ưu tiên refactor boundary.
- **REQUEST scope + circular** dễ undefined (doc cảnh báo).

## Mẹo & trick (tổng hợp)

- `ModuleRef.get()` / lazy resolve một bên để phá vòng.
- Đọc [Circular dependency — NestJS](https://docs.nestjs.com/fundamentals/circular-dependency) và [LogRocket](https://blog.logrocket.com/avoid-circular-dependencies-nestjs) khi gặp lỗi.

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

## Checklist Module 10

- [ ] Hiểu khi nào cần REQUEST scope
- [ ] Biết refactor thay `forwardRef` khi có thể

---

# MODULE 11 — Track tùy chọn (GraphQL, WS, Microservice, Queue, Schedule, Cache)

## Nguyên lý chung

- Mỗi transport là **adapter** khác: cùng nghiệp vụ có thể reuse **service/use case**, nhưng **entry** khác (resolver, gateway, consumer).

## Lưu ý

- **WebSocket scale** cần sticky / pub-sub Redis khi nhiều instance.
- **Queue:** job idempotent; retry + DLQ.
- **Microservice:** contract message version, timeout, idempotent handler.

## Tài liệu

| Chủ đề | Docs |
|--------|------|
| GraphQL | [GraphQL](https://docs.nestjs.com/graphql/quick-start) |
| WebSockets | [WebSockets](https://docs.nestjs.com/websockets/gateways) |
| Microservices | [Microservices](https://docs.nestjs.com/microservices/basics) |
| Queues | [Queues](https://docs.nestjs.com/techniques/queues) |
| Scheduling | [Task scheduling](https://docs.nestjs.com/techniques/task-scheduling) |
| Caching | [Caching](https://docs.nestjs.com/techniques/caching) |

## Code mẫu — WebSocket tối thiểu

```typescript
import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: string): string {
    return `pong:${data}`;
  }
}
```

## Checklist Module 11

- [ ] Chỉ học track đang cần — tránh ôm hết một lúc

---

# MODULE 12 — Testing & vận hành

## Nguyên lý

- **Unit test:** mock provider với `TestingModule`.
- **E2E:** bootstrap app thật + supertest — kiểm integration HTTP.
- **Graceful shutdown:** SIGTERM khi rolling deploy.
- **Fastify** adapter khi cần throughput cao hơn (doc Performance).

## Lưu ý

- E2E chậm — tách suite; dùng DB test container hoặc sqlite tùy stack.

## Tài liệu

- [Testing](https://docs.nestjs.com/fundamentals/testing)
- [Performance (Fastify)](https://docs.nestjs.com/techniques/performance)
- [Graceful shutdown](https://docs.nestjs.com/fundamentals/lifecycle-events#application-shutdown)

## Code mẫu — unit test (ý tưởng)

```typescript
import { Test } from '@nestjs/testing';
import { CatsService } from './cats.service';

describe('CatsService', () => {
  let service: CatsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [CatsService],
    }).compile();
    service = moduleRef.get(CatsService);
  });

  it('defined', () => {
    expect(service).toBeDefined();
  });
});
```

## Checklist Module 12

- [ ] Mock dependency với `useValue` / `useFactory`
- [ ] `enableShutdownHooks` + test deploy flow

---

# Ôn kiến trúc & scale

- `giao-trinh-nestjs-modules/` — học lại từng bài: [mục lục](giao-trinh-nestjs-modules/00-README-index.md)
- `hoc-nestjs-kien-truc.md`
- `AI-HEXAGONAL-NEST-SPEC.md`
- `backend-kien-truc-mo-rong-scale.md`
- `tong-hop-noi-dung-ask.md`

---

# Phụ lục — Bảng tra docs

| Chủ đề | URL |
|--------|-----|
| Controllers | https://docs.nestjs.com/controllers |
| Providers | https://docs.nestjs.com/providers |
| Modules | https://docs.nestjs.com/modules |
| Middleware | https://docs.nestjs.com/middleware |
| Filters | https://docs.nestjs.com/exception-filters |
| Pipes | https://docs.nestjs.com/pipes |
| Guards | https://docs.nestjs.com/guards |
| Interceptors | https://docs.nestjs.com/interceptors |
| Custom providers | https://docs.nestjs.com/fundamentals/custom-providers |
| Dynamic modules | https://docs.nestjs.com/fundamentals/dynamic-modules |
| Configuration | https://docs.nestjs.com/techniques/configuration |
| Validation | https://docs.nestjs.com/techniques/validation |
| OpenAPI | https://docs.nestjs.com/openapi/introduction |
| Authentication | https://docs.nestjs.com/security/authentication |
| Testing | https://docs.nestjs.com/fundamentals/testing |

*Bản giáo trình đã mở rộng: nguyên lý, khái niệm, pitfall và trick tổng hợp từ doc + một số nguồn cộng đồng được liệt kê ở đầu file.*
