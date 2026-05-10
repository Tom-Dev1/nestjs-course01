# Module 12 — Testing & vận hành

← [Module 11](module-11-track-tuy-chon.md) · [Mục lục](00-README-index.md)

---

## Nguyên lý

- **Unit:** `TestingModule` + mock provider (`useValue`, `useFactory`).
- **E2E:** `NestFactory` / `createNestApplication` + supertest.
- **Graceful shutdown:** `enableShutdownHooks()` + SIGTERM khi rolling deploy.
- **Fastify adapter** khi cần throughput (doc Performance).

## Lưu ý

- E2E chậm — tách CI job; DB test riêng (container/sqlite).

## Tài liệu

- [Testing](https://docs.nestjs.com/fundamentals/testing)
- [Performance (Fastify)](https://docs.nestjs.com/techniques/performance)
- [Graceful shutdown](https://docs.nestjs.com/fundamentals/lifecycle-events#application-shutdown)

## Code mẫu — unit test service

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

## Code mẫu — mock dependency

```typescript
const moduleRef = await Test.createTestingModule({
  providers: [
    CatsService,
    {
      provide: 'CACHE',
      useValue: { get: jest.fn(), set: jest.fn() },
    },
  ],
}).compile();
```

## Code mẫu — `main.ts` shutdown hook

```typescript
const app = await NestFactory.create(AppModule);
app.enableShutdownHooks();
await app.listen(3000);
```

## Checklist

- [ ] Mock dependency với `useValue` / `useFactory`
- [ ] `enableShutdownHooks` trên môi trường orchestrated
