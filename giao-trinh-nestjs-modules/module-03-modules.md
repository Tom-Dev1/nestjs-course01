# Module 3 — Modules (imports / exports / global)

← [Module 2](module-02-providers-di.md) · [Mục lục](00-README-index.md) · [Module 4 →](module-04-middleware-pipeline.md)

---

## Mục tiêu

- `imports` / `exports`; `@Global()` khi **thực sự** cross-cutting.

## Nguyên lý hoạt động

- **`@Module`** metadata định nghĩa **phạm vi đóng gói**: controller / provider nào thuộc module nào.
- **`imports`:** module khác được “gắn” vào context DI hiện tại (để dùng provider export).
- **`@Global()`:** module import một lần ở root, provider export có mặt khắp nơi — **lạm dụng** sẽ làm dependency ẩn, khó trace graph.

## Khái niệm cặn kẽ

- **Feature module:** một bounded feature (users, orders).
- **Shared module:** chỉ export util; tránh phình thành “god module”.

## Lưu ý & pitfall

- **Static / eager load:** mặc định tả hết module khi boot (có lazy module cho use case đặc biệt).
- **Circular import file TS** (đặc biệt `index.ts` barrel): dễ gây lỗi khó hiểu — cẩn trọng với barrel.

## Mẹo & trick (tổng hợp)

- Dùng **Devtools** (doc) để visualize graph khi debug dependency.
- Dynamic module `forRoot` cho infra (Config, DB) — Module 10.

## Tài liệu

- [Modules](https://docs.nestjs.com/modules)

## Code mẫu — AppModule import feature

```typescript
import { Module } from '@nestjs/common';
import { CatsModule } from './cats/cats.module';

@Module({
  imports: [CatsModule],
})
export class AppModule {}
```

**Giải thích:** `AppModule` là root; `CatsModule` mang theo controller + service của tính năng “cats”. Cách tổ chức này giúp thêm/xóa feature bằng cách thêm/bỏ `imports`.

## Checklist

- [ ] `imports` / `exports` đúng nhu cầu
- [ ] Chỉ `@Global()` cho vài module (config, logger…)
