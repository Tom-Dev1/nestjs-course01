# Module 0 — Chuẩn bị & chạy app đầu tiên

← [Mục lục](00-README-index.md) · [Module 1 →](module-01-controllers-routing.md)

---

## Mục tiêu

- Hiểu Nest là framework Node **modular + DI (IoC)**.
- Tạo project, chạy `start`, biết `AppModule` là **module gốc** của cây DI.

## Nguyên lý hoạt động

1. **`NestFactory.create(AppModule)`** khởi tạo **ứng dụng**: đọc metadata từ decorator (`@Module`, `@Controller`, `@Injectable`…), dựng **dependency graph**, đăng ký router HTTP (mặc định Express).
2. **`bootstrap()` là async** vì `create()` và `listen()` là bất đồng bộ (I/O, khởi tạo adapter).
3. **`listen(port)`** gắn server vào cổng; request sau đó đi qua pipeline Nest (middleware → guards → … → controller).

Đằng sau: TypeScript **decorator** + `reflect-metadata` để runtime biết “class nào là controller, method nào là GET” — không cần bạn tự `app.get('/path', fn)` như Express thuần.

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

## Ví dụ — tạo project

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

**Giải thích nhanh:** `create` dựng container và router; `listen` mở cổng TCP. Có thể thêm `app.enableShutdownHooks()` trước `listen`.

## Checklist

- [ ] Tạo project bằng CLI
- [ ] Chạy được endpoint mặc định
- [ ] Đọc xong First steps; hiểu IoC là gì
