# Hexagonal Architecture trong NestJS — Tài liệu tham khảo

Tài liệu tóm tắt **kiến trúc lục giác (Ports & Adapters)**, cách ánh xạ sang NestJS, **nguồn đọc chính thức / cộng đồng**, và **các pattern gần giống**.

---

## 1. Bản chất Hexagonal (Ports & Adapters)

**Hexagonal Architecture** do Alistair Cockburn đề xuất; còn gọi **Ports & Adapters**.

- **Lõi ứng dụng** (domain + luồng nghiệp vụ / use case) **không phụ thuộc** framework, DB, HTTP client, queue, file system.
- **Port**: hợp đồng giao tiếp — thường là **interface** hoặc **abstract class** (trong TypeScript/Nest hay dùng interface + token DI, hoặc abstract class để inject trực tiếp).
- **Adapter**: phần triển khai cụ thể — nối port với “thế giới bên ngoài”.

Lợi ích chính: đổi **PostgreSQL ↔ MongoDB**, đổi REST ↔ queue, **test use case** bằng mock adapter mà không chạm HTTP/DB thật.

---

## 2. Ánh xạ sang NestJS

| Vai trò | Trong Hexagonal | Ví dụ trong NestJS |
|--------|------------------|---------------------|
| **Driving / Inbound** | Đưa lệnh vào app | `Controller`, GraphQL `Resolver`, Microservice `MessagePattern`, consumer Bull |
| **Ứng dụng / Domain** | Rule, orchestration use case | Service / “use-case” class chỉ inject **port**, không import TypeORM entity repository cụ thể |
| **Driven / Outbound** | DB, HTTP ra ngoài, email | Class implement `IUserRepository`, `HttpAdapter`, `EmailSender` — đăng ký trong `Module` |

NestJS **không** đặt tên sẵn “hexagonal”; framework cung cấp **Module + Dependency Injection** — đủ để **đăng ký adapter** (`useClass`, `useFactory`, token string/symbol) và **thay implementation** theo môi trường.

---

## 3. Tài liệu nền tảng (lý thuyết, không gắn Nest)

- [Hexagonal architecture — Alistair Cockburn](https://alistair.cockburn.us/hexagonal-architecture/) — định nghĩa gốc ports & adapters.

Cùng “họ” ý tưởng tách domain khỏi infrastructure:

- **Clean Architecture** (Uncle Bob) — vòng dependency hướng vào domain.
- **Onion Architecture** (Jeffrey Palermo) — domain ở lõi, lớp ngoài là infra.

---

## 4. Tài liệu NestJS chính thức (hỗ trợ tổ chức & DI)

Docs không có chữ “Hexagonal” riêng, nhưng các mục sau trực tiếp phục vụ cách cắm adapter:

- [Introduction — Philosophy](https://docs.nestjs.com/) — ứng dụng modular, dễ test, loosely coupled.
- [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers) — `useClass`, token, factory; thay implementation.
- [Dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules) — `forRoot` / `forRootAsync` cho DB, config.
- [Modules](https://docs.nestjs.com/modules) và [Recipes — Modules](https://docs.nestjs.com/recipes/modules).
- [Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) — khi tách nhiều lớp cần tránh vòng import.

---

## 5. Ví dụ & boilerplate cộng đồng (có mô tả / code)

- [brocoders/nestjs-boilerplate — `docs/architecture.md`](https://github.com/brocoders/nestjs-boilerplate/blob/main/docs/architecture.md) — mô tả phân lớp và infrastructure.
- [tim-hub/nestjs-hexagonal-example](https://github.com/tim-hub/nestjs-hexagonal-example)
- [leip1493/poc-nestjs-ports-and-adapters](https://github.com/leip1493/poc-nestjs-ports-and-adapters)
- [nurmuhamadas/nestjs-hexagonal-architecture-example](https://github.com/nurmuhamadas/nestjs-hexagonal-architecture-example)

*(Đánh giá chất lượng từng repo khi dùng production: xem ngày cập nhật, test, mức độ phức tạp.)*

---

## 6. Kiến trúc tương tự — so sánh nhanh

| Pattern | Giống Hexagonal | Khác / ghi chú |
|---------|-----------------|----------------|
| **Ports & Adapters** | Gần như **đồng nghĩa** với Hexagonal | Tên gọi khác |
| **Clean Architecture** | Domain trung tâm, adapter ở ngoài | Nhiều vòng/lớp và từ vựng riêng (entities, use cases) |
| **Onion Architecture** | Lõi domain, infra bọc ngoài | Nhấn mạnh lớp và hướng phụ thuộc |
| **Layered 3 tầng** | Controller → Service → Repository | Đơn giản; cần **interface (port)** rõ nếu không service dễ “dính” ORM |
| **DDD (chiến thuật)** | Repository interface, aggregate | Hexagonal **không** bắt buộc đủ building block DDD |

Trong dự án Nest thực tế thường gọi là **Clean + Hexagonal** hoặc **DDD-lite**: interface trong domain/application, implementation trong `infrastructure/`.

---

## 7. Gợi ý cấu trúc thư mục (tham khảo)

Không có một chuẩn duy nhất; một layout thường gặp theo bounded context / feature:

```text
src/
  users/
    domain/           # entity, VO, errors (ít phụ thuộc framework)
    application/      # use cases, inject ports
    infrastructure/   # TypeORM/Mongoose adapter implement port
    presentation/     # controller, DTO (inbound adapter)
    users.module.ts
```

Hoặc gom `ports` trong `application`, `adapters` trong `infrastructure` — miễn **chiều phụ thuộc**: từ ngoài vào trong (infra → application → domain), không ngược lại.

---

## 8. Liên hệ với tài liệu khác trong thư mục

- `hoc-nestjs-kien-truc.md` — các **thành phần** Nest (Module, Guard, Pipe…).
- `backend-kien-truc-mo-rong-scale.md` — **scale** và tổ chức backend khi hệ thống lớn (gồm **mục 11** — pattern bổ sung ngoài Hexagonal).
- `AI-HEXAGONAL-NEST-SPEC.md` — **spec triển khai cụ thể** (rule + checklist + system prompt cho AI).
- `giao-trinh-nestjs-tu-hoc.md` — **giáo trình tự học** Nest từ docs (module 0–12 + code mẫu).
- `giao-trinh-nestjs-modules/` — [bản tách 1 module = 1 file](giao-trinh-nestjs-modules/00-README-index.md).
- `tong-hop-noi-dung-ask.md` — **mục lục** nội dung Ask đã ghép vào các file `.md`.

File này bổ sung **góc nhìn Hexagonal / Ports & Adapters** và **đường link** để đào sâu.
