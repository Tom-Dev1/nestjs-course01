# Khóa NestJS — mục lục các module

Tài liệu được **tách theo từng file** từ `giao-trinh-nestjs-tu-hoc.md` (cùng nội dung: mục tiêu, nguyên lý, khái niệm, lưu ý, trick, code mẫu, checklist).

**Docs chính:** [docs.nestjs.com](https://docs.nestjs.com/)

---

## Lộ trình học

| Thứ tự | File | Nội dung |
|--------|------|----------|
| 0 | [module-00-chuan-bi-va-bootstrap.md](module-00-chuan-bi-va-bootstrap.md) | Chuẩn bị, IoC, `main.ts` |
| 1 | [module-01-controllers-routing.md](module-01-controllers-routing.md) | Controller, param, body, routing |
| 2 | [module-02-providers-di.md](module-02-providers-di.md) | Service, inject, singleton |
| 3 | [module-03-modules.md](module-03-modules.md) | imports/exports, `@Global()` |
| 4 | [module-04-middleware-pipeline.md](module-04-middleware-pipeline.md) | Middleware, Guard, Pipe, Interceptor |
| 5 | [module-05-configuration.md](module-05-configuration.md) | `ConfigModule`, env |
| 6 | [module-06-validation-serialization.md](module-06-validation-serialization.md) | DTO, `ValidationPipe` |
| 7 | [module-07-database.md](module-07-database.md) | TypeORM / Prisma |
| 8 | [module-08-openapi-cors-versioning.md](module-08-openapi-cors-versioning.md) | Swagger, version, CORS |
| 9 | [module-09-authentication-security.md](module-09-authentication-security.md) | Auth, JWT, RBAC |
| 10 | [module-10-dynamic-scope-lifecycle.md](module-10-dynamic-scope-lifecycle.md) | Dynamic module, scope, lifecycle, circular |
| 11 | [module-11-track-tuy-chon.md](module-11-track-tuy-chon.md) | GraphQL, WS, microservice, queue… |
| 12 | [module-12-testing-van-hanh.md](module-12-testing-van-hanh.md) | Testing, Fastify, shutdown |
| Phụ lục | [99-phu-luc-bang-tra-docs.md](99-phu-luc-bang-tra-docs.md) | Bảng tra URL docs |
| Tổng hợp | [../giao-trinh-nestjs-tu-hoc.md](../giao-trinh-nestjs-tu-hoc.md) | Bản gộp một file |

---

## Nguồn tham khảo ngoài doc (research)

| Nguồn | Nội dung rút ra |
|--------|------------------|
| [NestJS — Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) | `forwardRef`, `ModuleRef` |
| [LogRocket — Circular dependencies](https://blog.logrocket.com/avoid-circular-dependencies-nestjs) | refactor, barrel files |
| [Medium — practices at scale](https://medium.com/@connect.hashblock/10-nestjs-practices-to-avoid-at-scale-d8c0f12acc8e) | fat controller, sync hot path, validation |
| Cộng đồng ValidationPipe | `transform: true`, `@Type()` nested |
| [Encore — structure](https://encore.dev/articles/nestjs-project-structure-best-practices) | feature module, `@Global()` tiết kiệm |

Ưu tiên **doc chính thức** khi có mâu thuẫn với bài blog.

---

## Ôn kiến trúc (thư mục cha)

- `hoc-nestjs-kien-truc.md`
- `AI-HEXAGONAL-NEST-SPEC.md`
- `backend-kien-truc-mo-rong-scale.md`
- `tong-hop-noi-dung-ask.md`
