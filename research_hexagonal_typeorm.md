# Nghiên cứu triển khai Hexagonal Architecture + TypeORM

*Tài liệu tổng hợp cách kết hợp **Ports & Adapters** với **TypeORM** (0.3.x) trong backend TypeScript — có thể dùng độc lập hoặc trong NestJS. Bổ sung cho `structure.md`, `structure2.md`; không thay thế tutorial code đầy đủ trong các file đó.*

**Ngày:** 13/05/2026

---

## 1. Mục đích và phạm vi

- **Hexagonal (Ports & Adapters)**: lõi ứng dụng (domain + use case) **không phụ thuộc** framework HTTP, ORM, vendor API.
- **TypeORM**: công cụ **driven adapter** — map bảng PostgreSQL ↔ object, migration, transaction.

Phạm vi bài này: **cách đặt TypeORM vào lớp infrastructure**, hợp đồng **outbound ports**, **mapper**, **transaction**, **CQRS-lite đọc**, và **sai lầm thường gặp**. NestJS chỉ xuất hiện ở mục wiring vì đây là stack phổ biến nhất với TypeORM trong hệ sinh thái Node.

---

## 2. Vì sao ghép Hexagonal với TypeORM

| Vấn đề | Cách Hexagonal + TypeORM xử lý |
|--------|--------------------------------|
| Đổi DB / ORM sau này | Use case chỉ biết `UserRepository` (port); đổi `TypeOrmUserRepository` → adapter khác. |
| Test use case nhanh | Mock port, không cần Postgres. |
| TypeORM “lan” vào domain | Cấm import `typeorm` ở `domain/`; entity persistence nằm riêng, map sang domain. |
| Query phức tạp vs aggregate | Write qua repository + domain; read có thể **bypass** aggregate (CQRS-lite) qua port đọc riêng. |

Trade-off: nhiều file hơn (entity ORM, mapper, adapter). Phù hợp khi có **nhiều integration bên ngoài** (LLM, Stripe, queue) — đúng với các spec English Coach trong repo.

---

## 3. Luồng phụ thuộc (chuẩn)

```text
presentation (HTTP/CLI/Worker)  →  application (use case)  →  domain
                                        │  ↑
                                        │  └── chỉ gọi qua outbound PORT (interface/abstract)
infrastructure/typeorm  IMPLEMENT port  →  được inject vào use case khi compose app
```

- **Inbound port**: contract mà controller/job gọi vào (ví dụ `TagErrorsUseCase`).
- **Outbound port**: contract lõi cần từ thế giới bên ngoài (`UserErrorRepository`, `LlmTaggingPort`).

**Quy tắc**: `domain/` và `application/` **không** import `typeorm`, `@nestjs/typeorm`, hay implementation cụ thể.

Tham chiếu lý thuyết: [Hexagonal architecture — Alistair Cockburn](https://alistair.cockburn.us/hexagonal-architecture/).

---

## 4. Hai mô hình dữ liệu: Domain vs ORM + Mapper

### 4.1 Tách class

| Mô hình | Vai trò | Ghi chú |
|---------|---------|--------|
| **Domain entity / aggregate** | Behavior + invariant nghiệp vụ | Không `@Entity`; có thể dùng VO, factory method |
| **ORM entity** | Shape bảng, decorator TypeORM, quan hệ `@ManyToOne`… | Đặt tên rõ: `UserErrorOrmEntity`, file `*.orm-entity.ts` |
| **Mapper** | `toDomain(orm)`, `toOrm(domain)` | Flatten VO ↔ cột; tránh logic nghiệp vụ trong mapper |

Khi MVP đơn giản, hai class có thể giống nhau; khi domain phồng lên (FSRS state, context VO), khoảng cách tăng — **mapper là điểm cố định** để không sửa use case.

### 4.2 ID và kiểu dữ liệu

- PK thường `uuid` string trong domain; cột `uuid` trong Postgres.
- Enum miền: có thể là union TypeScript trong domain; ORM lưu `varchar` hoặc PostgreSQL enum — map ở mapper.

---

## 5. Outbound port: Repository và TypeORM adapter

### 5.1 Port (application hoặc domain)

- Trong TypeScript + DI (Nest), thường dùng **`abstract class`** làm token inject (survive runtime), hoặc `interface` + token `Symbol`/string.
- Port mô tả **hành vi nghiệp vụ** (`findByUserAndTaxonomy`, `save`) — không expose `Repository<T>` hay `QueryBuilder`.

### 5.2 Adapter

- Class `UserErrorTypeOrmRepository implements UserErrorRepository`.
- Bên trong: `@InjectRepository(UserErrorOrmEntity)` hoặc `DataSource.getRepository(...)`.
- Mọi `find`/`save` đều **mapper** sang domain trước khi trả ra.

### 5.3 Specification và QueryBuilder

- Pattern: use case truyền `Specification<Aggregate>`; adapter **dispatch** theo loại spec (nhánh `if/else` hoặc visitor) để dựng `QueryBuilder`.
- Rủi ro: spec mới phải sửa adapter — chấp nhận được đến mức độ trung bình; alternative là Criteria object tường minh hơn interface generic.

Tham khảo code mẫu chi tiết: `structure2.md` (mục repository adapter + specification).

---

## 6. Transaction và Unit of Work (TypeORM)

### 6.1 API cốt lõi

- **`DataSource.transaction(async (manager) => { ... })`**: khối atomic; dùng `manager.getRepository(...)` trong callback.
- **`QueryRunner`**: kiểm soát thủ công `startTransaction` / `commit` / `rollback` khi cần nhiều bước xen kẽ.

### 6.2 Đặt transaction ở đâu trong Hexagonal?

| Lựa chọn | Ưu | Nhược |
|----------|-----|--------|
| **Use case** gọi port `UnitOfWork` / `TransactionRunner` | Lõi quyết định “boundary” nghiệp vụ | Cần abstract port không leak TypeORM |
| **Infrastructure service** bọc `DataSource.transaction` | Đơn giản | Phải đảm bảo mọi repo trong tx dùng cùng `EntityManager` |

Thực tế NestJS: thư viện **`typeorm-transactional`** (AsyncLocalStorage) cho phép decorator `@Transactional()` trên method — vẫn đặt ở **use case hoặc application service** nhưng implementation gắn TypeORM; cần **chấp nhận coupling nhẹ** tại lớp application hoặc bọc trong adapter `TransactionPort`.

Tài liệu: [TypeORM — Transactions](https://typeorm.io/docs/advanced-topics/transactions).

---

## 7. CQRS-lite: port đọc riêng

- **Write**: luồng aggregate → `save` qua repository + mapper (consistency, invariant).
- **Read**: port kiểu `ErrorJournalReadPort` implement bằng `DataSource.query(sql, params)` hoặc projection/query đơn giản → **DTO UI**, không hydrate aggregate.

Lợi ích: dashboard/listing nhanh, join nhiều bảng mà không “kéo” cả graph ORM vào domain.

Ví dụ trong repo: `structure2.md` — `ErrorJournalReadTypeOrmAdapter`.

---

## 8. Wiring với NestJS (@nestjs/typeorm)

- `TypeOrmModule.forRoot` / `forRootAsync` — một `DataSource` cho app.
- `TypeOrmModule.forFeature([UserErrorOrmEntity])` trong module bounded context.
- Trong `*.module.ts`: `{ provide: UserErrorRepository, useClass: UserErrorTypeOrmRepository }`.

Điều này khớp layout trong `structure.md` (folder `infrastructure/persistence/typeorm/`).

Tài liệu: [NestJS — Database / TypeORM](https://docs.nestjs.com/techniques/database).

---

## 9. Migration và schema

- TypeORM **migration** sinh từ thay đổi entity hoặc viết tay SQL — schema là “sự thật vật lý”.
- Domain có thể đi trước hoặc sau migration; quan trọng là **mapper** đồng bộ với cột.

Extension đặc biệt (vd. **pgvector**): khai báo trong migration SQL; entity có thể dùng cột `vector` hoặc raw query trong adapter tìm kiếm tương tự.

---

## 10. Anti-pattern và cảnh báo

| Anti-pattern | Hậu quả | Cách đúng |
|--------------|---------|-----------|
| Gắn `@Entity` lên domain class | Domain phụ thuộc TypeORM | Tách `*OrmEntity` |
| Controller inject `Repository<T>` | Bỏ qua port; khó test/đổi ORM | Inject inbound port / use case |
| Use case gọi `getRepository` trực tiếp | Vi phạm bounded infrastructure | Chỉ qua outbound port |
| Mapper chứa rule nghiệp vụ | Logic tách đôi, khó debug | Invariant trong aggregate |
| Một repository “god” cho mọi bảng | Vi phạm cohesion | Tách theo aggregate / bounded context |

---

## 11. Khi nào **không** cần Hexagonal đầy đủ

- Prototype một route CRUD trong vài giờ.
- Chuẩn hóa sau khi chứng minh product-market fit vẫn được — nhưng **tách ORM entity khỏi domain** từ sớm thường ít tốn hơn refactor muộn.

---

## 12. Checklist triển khai (tối thiểu)

1. Tạo `domain` entity/aggregate **không** import TypeORM.
2. Định nghĩa outbound port (repository / gateway).
3. Tạo `*OrmEntity` + migration tương ứng.
4. Viết mapper hai chiều, unit test mapper nếu logic không tầm thường.
5. Implement adapter `implements Port`, đăng ký trong module DI.
6. Use case chỉ phụ thuộc port; test mock port.
7. (Tuỳ chọn) Thêm read port + raw SQL cho màn hình danh sách.

---

## 13. Tài liệu tham khảo

| Nguồn | Nội dung |
|--------|----------|
| [Alistair Cockburn — Hexagonal](https://alistair.cockburn.us/hexagonal-architecture/) | Định nghĩa ports & adapters |
| [TypeORM — Documentation](https://typeorm.io/) | Entity, Repository, QueryBuilder, Transactions, Migrations |
| [NestJS — TypeORM](https://docs.nestjs.com/techniques/database) | `forRoot`, `forFeature`, inject repository |
| Trong repo: `structure.md`, `structure2.md` | Layout Nest + TypeORM + ví dụ Error Journal |
| Trong repo: `New folder/nestjs-hexagonal-tai-lieu.md` | Bối cảnh Nest, mapping layer |

---

*Kết luận: TypeORM phù hợp vai trò **adapter driven** trong Hexagonal — giữ domain thuần, cô lập persistence qua port + mapper + repository adapter là cách triển khai ổn định cho dự án dài hạn.*
