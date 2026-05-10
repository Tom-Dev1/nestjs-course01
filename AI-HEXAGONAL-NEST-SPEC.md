# Spec triển khai Hexagonal Architecture trong NestJS (cho AI & scale sau)

Tài liệu **định nghĩa cụ thể** cách tổ chức code NestJS theo Ports & Adapters, dùng làm **rule / system prompt** cho AI và cho team — ưu tiên **nhất quán**, **ranh giới rõ**, **scale sau ít đụng lõi nghiệp vụ**.

Liên quan: `nestjs-hexagonal-tai-lieu.md` (link lý thuyết & tham khảo).

---

## 1. Mục tiêu

- **Ranh giới cứng**: `domain` + `application` **không** import implementation infra cụ thể (TypeORM entity truy cập trực tiếp trong use case, `HttpService`, SDK bên thứ ba).
- **Đổi infra** (DB, vendor, queue) chủ yếu bằng cách **đổi adapter + wiring Module**, không sửa rule nghiệp vụ trong use case.
- **Scale sau**: tách bounded context, thêm async/outbox, read replica — **ports** giữ hợp đồng; adapter mới hoặc client thay thế.

**Không bắt buộc**: full DDD từ đầu; có thể **DDD-lite** (entity + port + use case).

---

## 2. Quy tắc phụ thuộc (bắt buộc)

| Cho phép | Cấm |
|----------|-----|
| `presentation` → `application` → `domain` | `domain` / `application` import từ `infrastructure` |
| `infrastructure` **implement** interface/abstract do `application` hoặc `domain` định nghĩa | `domain` phụ thuộc Nest (`@Injectable` trên entity thuần — nếu tránh được thì tốt) |
| Framework (decorator) tập trung ở **presentation** và **infrastructure wiring** |Controller inject trực tiếp repository ORM (trừ prototype; production spec: **cấm**) |

**Chiều tóm tắt**:

```text
inbound adapter (Controller) → use case → ports ← outbound adapter (DB, HTTP, queue)
                                    ↓
                                 domain
```

---

## 3. Cấu trúc thư mục chuẩn (theo feature / bounded context)

Mỗi feature một folder; bên trong:

```text
src/
  users/
    users.module.ts
    presentation/                 # inbound adapters
      users.controller.ts
      dto/                          # request/response, class-validator
    application/
      create-user.use-case.ts
      ports/
        user.repository.port.ts
        password-hasher.port.ts
    domain/
      user.entity.ts                # nghiệp vụ thuần, không ORM
      errors.ts                     # domain error / code (tùy chọn)
    infrastructure/                 # outbound adapters ONLY
      persistence/
        typeorm-user.repository.ts   # implements UserRepositoryPort
        user.orm-entity.ts           # optional: entity ORM riêng
        user.mapper.ts               # ORM ↔ domain
      crypto/
        bcrypt-password-hasher.ts
```

**Quy tắc ORM**:

- **Entity domain** (`User`) không phải decorator TypeORM trừ khi team chấp nhận leak framework vào domain.
- **ORM entity** đặt trong `infrastructure`; **mapper** chuyển sang domain.

---

## 4. Port (contract)

- **Tên**: thống nhất `XxxPort` hoặc `XxxRepository` (interface) trong toàn repo.
- **Vị trí**: `application/ports/` (hoặc `domain/ports/` nếu coi repository là domain concern).
- **Chữ ký**: dùng **primitive** hoặc **domain type**; **không** nhận `Request`/`Response`, **không** nhận DTO HTTP.

Ví dụ minh họa:

```typescript
// application/ports/user.repository.port.ts
import { User } from '../../domain/user.entity';

export interface UserRepositoryPort {
  save(user: User): Promise<void>;
  findByEmail(email: string): Promise<User | null>;
}
```

---

## 5. Use case (application)

- **Một hành động nghiệp vụ chính** → một class/file: `CreateUserUseCase`, `PlaceOrderUseCase`.
- **Inject chỉ**: `ports` + (tuỳ chọn) domain factory/pure functions.
- **Không**: gọi `getRepository()` TypeORM, `axios` trực tiếp, `ConfigService` trong lõi — nếu cần config, inject qua **port** (ví dụ `ClockPort`, `ConfigServicePort` mỏng) hoặc truyền tham số từ adapter.

---

## 6. Presentation (inbound)

- **Controller** inject **use case**, gọi **một** use case cho một endpoint (trừ orchestration rất mỏng).
- **DTO**: validate ở boundary; map DTO → input domain/command trước khi gọi use case.
- **Lỗi**: map domain/application error → HTTP (trong controller hoặc `ExceptionFilter` thống nhất).

---

## 7. Infrastructure (outbound) & Nest `Module`

- Mọi port phải có **binding** trong `UsersModule` (hoặc module infra riêng import vào):

```typescript
{
  provide: USER_REPOSITORY_TOKEN, // hoặc Symbol / abstract class
  useClass: TypeOrmUserRepository,
}
```

- **Test**: module test dùng `useValue: mock` cho port.

---

## 8. DTO vs Domain

| | DTO | Domain |
|---|-----|--------|
| Vị trí | `presentation/dto` | `domain/` |
| Validation | `class-validator`, `ValidationPipe` | invariant trong constructor/factory |
| Đổi khi | version API công khai | rule nghiệp vụ |

**Cấm**: đưa optional field của API vào entity mà không qua quy tắc tạo entity.

---

## 9. Lỗi (để scale & filter thống nhất)

- **Domain**: lỗi có mã ổn định (`USER_EMAIL_TAKEN`) hoặc subclass `DomainError`.
- **Application**: throw domain error hoặc dùng `Result` type — **chọn một** phong cách cho cả repo.
- **Presentation**: map sang `409`, `404`, `422`… hoặc filter global.

---

## 10. Module Nest — export & coupling

- **Export** sang feature khác chỉ thứ **công khai** (facade, public use case type) — hạn chế export repository implementation.
- **Tránh** import chéo chỉ vì tiện; hai context tách biệt: ưu tiên **event** hoặc **HTTP/gRPC client** (adapter mới).

---

## 11. Checklist cho AI khi sinh / review code

1. File thuộc đúng tầng `presentation` | `application` | `domain` | `infrastructure`?
2. `application`/`domain` có import từ `infrastructure` hoặc file ORM/axios không?
3. Use case chỉ phụ thuộc **ports** + **domain**?
4. Controller có inject **repository cụ thể** không (nên là **use case**)?
5. Có mapper ORM ↔ domain khi dùng ORM entity riêng?
6. Port đã được **provide** trong `Module` tương ứng?
7. Tên use case và port có theo convention của repo?

---

## 12. Hướng scale sau (không phá lõi)

- **Tách service**: port cũ → adapter **HTTP/gRPC client**; use case giữ interface nội bộ nếu có thể.
- **Async / event**: thêm port `DomainEventPublisher` / `OutboxWriter`; infrastructure implement bằng Kafka/SQS/Bull.
- **Read nặng**: port `UserQueryPort` + adapter đọc replica/materialized view; không sửa `CreateUserUseCase` ngoài wiring.

---

## 13. System prompt ngắn (copy cho AI)

```text
Dự án NestJS tuân thủ Hexagonal: thư mục theo feature với presentation / application
(use case + ports) / domain / infrastructure. Application và domain không import
TypeORM, Mongoose, axios, SDK bên thứ ba. Controller chỉ gọi use case, không inject
repository cụ thể. Infrastructure implement ports và đăng ký trong Module bằng token.
Mỗi endpoint chính gắn một use case. ORM entity nằm infrastructure; domain entity
thuần; có mapper khi cần.
```

---

*Tài liệu này là spec hành vi; chi tiết link học thêm: `nestjs-hexagonal-tai-lieu.md`, `backend-kien-truc-mo-rong-scale.md`, `giao-trinh-nestjs-tu-hoc.md`, `tong-hop-noi-dung-ask.md`.*
