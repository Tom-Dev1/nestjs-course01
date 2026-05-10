# Kiến trúc backend mở rộng & scale khi project lớn

Tài liệu tóm lược các **hướng tổ chức và vận hành** backend (kể cả NestJS) khi codebase và traffic tăng — không thay thế sách chuyên sâu, nhưng giúp bạn **đặt đúng câu hỏi** khi thiết kế.

---

## 1. Từ nhỏ đến lớn: lộ trình thường gặp

1. **Monolith rõ module** — một deploy, chia domain bằng module/folder, contract nội bộ rõ.
2. **Modular monolith** — ranh giới domain “cứng” hơn (forbidden imports chéo domain), chuẩn bị tách service.
3. **Tách service theo nhu cầu** — chỉ tách khi có lý do (scale độc lập, team, compliance, release cycle).
4. **Hạ tầng phân tán** — load balancing, queue, cache, read replica, observability chuẩn hóa.

Tránh tách microservice quá sớm khi domain và contract API chưa ổn định.

---

## 2. Phân tầng trong một service (clean-ish)

| Tầng | Trách nhiệm | Gợi ý |
|------|-------------|--------|
| **HTTP / transport** | Controller, DTO, validation, status code | Mỏng; không chứa rule nghiệp vụ phức tạp |
| **Application / use case** | Orchestration: “đặt hàng”, “đăng ký” | Một luồng gọi nhiều domain |
| **Domain** | Entity, rule, invariant | Ít phụ thuộc framework |
| **Infrastructure** | DB, Redis, HTTP client, message bus | Implement interface domain/application cần |

NestJS không ép DDD/DU full, nhưng **tách `Controller` → `Service`/`UseCase` → `Repository`** đã giúp project lớn đỡ “dính” cửa ra vào HTTP.

---

## 3. Ranh giới domain & dependency

- **Quy tắc import**: module A không import implementation chi tiết của module B — chỉ qua **interface** hoặc **event**.
- **Shared kernel**: DTO/event chung phải phiên bản hóa; tránh “god package” chứa mọi thứ.
- **API public vs internal**: contract REST/gRPC **versioning** (`/v1`, hoặc header) để không chặn client khi đổi nội bộ.

---

## 4. Dữ liệu & consistency

- **Một DB** (monolith): đơn giản transaction ACID; cần **schema migration** có kế hoạch (expand/contract).
- **DB per service** (microservices): không join SQL chéo service; consistency qua **Saga / outbox / eventual consistency**.
- **Read scaling**: read replica, cache (Redis), hoặc **CQRS** (read model riêng) khi đọc nặng và chấp nhận độ trễ.
- **Idempotency**: payment, webhook — key idempotency + lưu trạng thái xử lý.

---

## 5. Giao tiếp giữa các phần

| Kiểu | Khi nào | Lưu ý |
|------|---------|--------|
| **HTTP REST / gRPC** | Gọi đồng bộ, cần câu trả lời ngay | Timeout, retry có giới hạn, circuit breaker |
| **Message queue / event bus** | Giảm coupling, xử lý nền, burst | At-least-once → handler **idempotent** |
| **WebSocket / SSE** | Push realtime | Tách gateway; scale connection (sticky session hoặc pub/sub Redis) |

---

## 6. Scale ngang (horizontal scaling)

- Ứng dụng **stateless**: session/token ở client hoặc Redis; không phụ thuộc RAM một máy.
- **Load balancer** + nhiều instance; **health check** tách “sống” và “sẵn sàng nhận traffic”.
- **Connection pool** DB; tránh mở quá nhiều kết nối khi scale instance.

---

## 7. Hiệu năng & độ trễ

- **Caching**: TTL, cache-aside; cẩn thận **invalidate** và dữ liệu cá nhân hoá.
- **N+1 query**: eager/lazy hợp lý, batch, DataLoader pattern khi GraphQL.
- **Giới hạn payload**: pagination, field selection; không trả list không giới hạn.
- **Async xử lý nặng**: queue worker — API trả nhanh, job xử lý sau.

---

## 8. Bảo mật & tuân thủ

- **Defense in depth**: TLS, WAF/gateway, auth ở app (JWT/OAuth), authorization theo resource.
- **Least privilege**: DB user, IAM, secret rotation; không commit secret.
- **Rate limiting**, **input validation** mọi lối vào (body, query, header).
- **Audit log** cho thao tác nhạy cảm; PII **tối thiểu** và mã hóa khi lưu.

---

## 9. Quan sát & vận hành (production)

- **Logging có cấu trúc** + **correlation id** xuyên suốt request.
- **Metrics** (latency, error rate, saturation) và **alerting** trên SLO.
- **Distributed tracing** khi nhiều hop (OpenTelemetry).
- **Runbook / on-call**: deploy có rollback; migration an toàn.

---

## 10. Gắn với NestJS (thực hành nhanh)

- **Module = ranh giới deploy logic** trong monolith; `imports`/`exports` có chủ đích.
- **Global module** chỉ cho infra dùng khắp nơi (Config, Logger) — đừn lạm dụng.
- **Dynamic module** (`forRoot` / `forRootAsync`) cho DB, Redis — cấu hình theo env.
- Chuẩn bị microservice: transport + **shared contract**; không copy-paste DTO lung tung.
- **Bull / Schedule / Microservices** là “kiểu process” khác — cân nhắc deploy và scale riêng.

---

## 11. Kiến trúc & pattern bổ sung (ngoài Hexagonal)

> **Nguồn:** tích hợp nội dung Q&A — Hexagonal (**Ports & Adapters**) tách domain khỏi infra; phần dưới là các **mô hình mở rộng hệ thống** thường **kết hợp** với Hexagonal.

### 11.1. Modular monolith

- Một deploy, module/bounded context có **ranh giới rõ**, hạn chế import chéo; ưu tiên **hợp đồng** (interface/event) thay vì gọi implementation trực tiếp.
- Phù hợp team nhỏ–vừa, cần velocity, vẫn chuẩn bị tách service sau.
- Trong Nest: mỗi module có thể vẫn tổ chức ports/adapters nội bộ (xem `AI-HEXAGONAL-NEST-SPEC.md`).

### 11.2. Microservices / service theo domain

- Tách deploy và thường **DB riêng** theo domain; giao tiếp **sync (HTTP/gRPC)** hoặc **async (event)**.
- Hiệu quả khi scale độc lập, team độc lập, compliance/blast radius tách vùng.
- Rủi ro nếu làm sớm: transaction phân tán, debug phức tạp, contract lệch version, chi phí vận hành. Thường đi sau modular monolith hoặc khi boundary đã ổn.

### 11.3. Event-driven & transactional outbox

- Module phát **domain event**; bên khác consume → giảm coupling, scale xử lý nền (queue, worker).
- **Transactional outbox**: ghi business data + bảng outbox trong **cùng transaction** → tránh mất event — quan trọng cho **an toàn dữ liệu** khi async.
- Tham khảo hướng dẫn tổ chức lớn có nhắc CQRS/event khi phân rã hệ thống: [AWS — decompose monoliths với CQRS & event sourcing](https://docs.aws.amazon.com/prescriptive-guidance/latest/patterns/decompose-monoliths-into-microservices-by-using-cqrs-and-event-sourcing.html).

### 11.4. CQRS (và Event Sourcing — tùy chọn)

- Tách **command (ghi)** và **query (đọc)** — có thể tách model, DB, **scale độc lập**.
- Phù hợp đọc rất nặng, dashboard/search, read model denormalized.
- Trade-off: phức tạp vận hành, **eventual consistency**; không áp dụng “full-app” nếu chưa có nhu cầu thật.
- Hexagonal: `CommandPort` / `QueryPort` với adapter read/write khác nhau.

### 11.5. BFF (Backend for Frontend)

- Lớp API **theo client** (web/mobile) gom nhiều service, auth/session phù hợp UI, giảm số round-trip từ browser.
- Giúp scale theo surface và giảm lộ logic nhạy cảm ra client.

### 11.6. API Gateway / edge

- Auth, rate limit, routing, versioning, WAF — tách khỏi service nghiệp vụ.
- An toàn và vận hành khi số service tăng; không thay thế thiết kế domain bên trong.

### 11.7. Strangler Fig

- Thay dần monolith bằng service mới sau gateway/proxy — giảm **big bang**, chuyển tiếp rủi ro thấp hơn.

### 11.8. Vertical slice

- Gom theo **tính năng** (controller + use case + persistence trong một “slice” trong boundary module) — onboarding nhanh, ít “xuyên tầng” vô nghĩa.
- Không mâu thuẫn Hexagonal: slice vẫn có thể có `presentation` / `application` / `domain` / `infrastructure` bên trong.

### 11.9. Runtime & hiệu năng (không chỉ “tên kiến trúc”)

- Worker, queue, **idempotent** consumer, backpressure, timeout/retry có kiểm soát.
- Cache (Redis), read replica, connection pool — thường cải thiện latency rõ hơn chỉ thêm pattern học thuật.

### 11.10. An toàn & tốc độ phát triển kèm theo

- **Contract:** OpenAPI/Protobuf; consumer-driven contract (vd. Pact) khi nhiều team.
- **Observability:** tracing (OpenTelemetry), correlation id, SLO.
- **Lint ranh giới:** eslint-plugin boundaries hoặc quy ước import để module không “vỡ” trên giấy.

### 11.11. Chọn nhanh theo bối cảnh

| Ưu tiên | Cân nhắc |
|--------|----------|
| Mới, 1 team, cần velocity | Modular monolith + Hexagonal trong module; event nội bộ nhẹ nếu cần |
| Read nặng, dashboard | CQRS **cục bộ** (một bounded context) |
| Nhiều client, nhiều kiểu API | BFF + gateway |
| Nhiều service / async | Event-driven + **outbox**, handler idempotent |
| Tách dần từ monolith | Strangler + ranh giới module đã rõ |

**Lưu ý:** chọn pattern theo **đau thật** (traffic, team, compliance) — tránh over-engineering làm giảm an toàn triển khai và tốc độ ship.

---

## 12. Đọc thêm (hướng đào sâu)

- *Building Microservices* (Sam Newman) — ranh giới service và hạ tầng.
- *Designing Data-Intensive Applications* (Martin Kleppmann) — consistency, replication, stream.
- Tài liệu chính thức [NestJS](https://docs.nestjs.com/) — Techniques, Microservices, GraphQL tùy hướng.

---

*Tài liệu này bổ sung cho `hoc-nestjs-kien-truc.md` (các thành phần framework); file này tập trung **kiến trúc tổng thể và scale** khi hệ thống lớn. Mục 11 tích hợp nội dung Q&A về kiến trúc bổ sung — xem thêm `tong-hop-noi-dung-ask.md`.*
