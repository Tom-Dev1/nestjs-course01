# Học kiến trúc NestJS — Các loại thành phần

Tài liệu tóm tắt các **lớp kiến trúc** và **loại building block** trong NestJS để bạn học theo từng phần.

---

## 1. Tổng quan

NestJS dùng kiến trúc **module hóa**, lấy cảm hứng từ Angular. Ứng dụng được chia thành **modules**, mỗi module gom **controllers**, **providers** (services), và có thể **import/export** module khác.

Luồng xử lý request đi qua nhiều lớp có thứ tự: **Middleware → Guards → Interceptors (trước handler) → Pipes → Controller → Service → Interceptors (sau handler) → Exception filters**.

---

## 2. Các loại thành phần cốt lõi

| Loại | Mục đích ngắn gọn |
|------|-------------------|
| **Module** (`@Module`) | Gom và cấu hình một vùng chức năng; khai báo `imports`, `controllers`, `providers`, `exports`. |
| **Controller** (`@Controller`) | Nhận HTTP request, định tuyến (`@Get`, `@Post`…), trả response. |
| **Provider / Service** (`@Injectable`) | Chứa logic nghiệp vụ; được inject qua **Dependency Injection (DI)**. |
| **Entity / DTO / Interface** | Mô hình dữ liệu (thường DTO cho validation, Entity với ORM như TypeORM/Prisma). |

---

## 3. Các lớp mở rộng request pipeline

| Loại | Decorator / cơ chế | Vai trò |
|------|-------------------|---------|
| **Middleware** | `NestModule.configure()`, class implement `NestMiddleware` | Xử lý sớm: log, gán `req.user`, `next()`. Không biết về route handler cụ thể dễ như Guard. |
| **Guard** (`CanActivate`) | `@UseGuards()` | **Authorization / authentication** (được chạy sau middleware, trước interceptor/pipe). Trả `true/false` hoặc throw. |
| **Interceptor** (`NestInterceptor`) | `@UseInterceptors()` | Bọc quanh handler: **transform response**, **timeout**, **cache**, ghi log. |
| **Pipe** (`PipeTransform`) | `@UsePipes()`, hoặc tham số `@Body(ValidationPipe)` | **Transformation** và **validation** input (class-validator thường dùng với `ValidationPipe`). |
| **Exception Filter** (`ExceptionFilter`) | `@UseFilters()`, hoặc global | Bắt exception, **định dạng lỗi** thống nhất (JSON lỗi, mã HTTP). |

---

## 4. Các khái niệm kiến trúc bổ trợ

| Loại | Ý nghĩa |
|------|---------|
| **Custom decorators** (`createParamDecorator`) | Gói logic đọc từ `request` (ví dụ `@User()`, `@Roles()`). |
| **Dynamic module** | Module cấu hình runtime (`forRoot`, `forRootAsync`, `register`) — hay dùng cho database, Redis, config. |
| **Global module** (`@Global()`) | Module chỉ import một lần, providers dùng khắp app. |
| **Lifecycle hooks** | `OnModuleInit`, `OnApplicationBootstrap`, `OnModuleDestroy`… cho khởi tạo / dọn tài nguyên. |

---

## 5. Tầng ứng dụng thực tế (thường gặp)

Không bắt buộc bởi framework, nhưng hay gặp trong dự án:

- **Configuration**: `@nestjs/config`, biến môi trường.
- **Database**: TypeORM, Prisma, Mongoose — **Repository / Data access** tách khỏi service thuần.
- **Microservices**: Transport (TCP, Redis, NATS, Kafka…), **message patterns**.
- **GraphQL / WebSockets**: Resolver, Gateway — vẫn dùng chung modules + providers + guards/pipes.
- **Scheduling / Queues**: `@nestjs/schedule`, Bull — worker như một “process” riêng vẫn theo module Nest.

---

## 6. Thứ tự thực thi (nhớ lại nhanh)

```
Request
  → Middleware
  → Guards
  → Interceptors (pre-controller)
  → Pipes
  → Controller method
  → Service (providers)
  → Interceptors (post-controller)
  → Response hoặc Exception Filter
```

---

## 7. Gợi ý lộ trình học

1. **Module + Controller + Injectable service** và cách `providers` / `exports`.
2. **DTO + ValidationPipe** (class-validator / class-transformer).
3. **Guard** (JWT, roles).
4. **Exception filter** toàn cục.
5. **Interceptor** (logging, map response).
6. **Dynamic module** với Config/Database.

---

## Liên hệ tài liệu khác trong thư mục

- `giao-trinh-nestjs-tu-hoc.md` — giáo trình module 0–12 + code mẫu theo docs.
- `giao-trinh-nestjs-modules/` — [cùng giáo trình, mỗi module một file](giao-trinh-nestjs-modules/00-README-index.md).
- `tong-hop-noi-dung-ask.md` — mục lục nội dung đã tích hợp từ Q&A.

---

*Tài liệu tham khảo chính thức: [NestJS Documentation — Overview](https://docs.nestjs.com/) (Fundamentals, Techniques, GraphQL, Microservices tùy nhu cầu).*
