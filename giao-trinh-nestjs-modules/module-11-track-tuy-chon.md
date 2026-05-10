# Module 11 — Track tùy chọn (GraphQL, WebSocket, Microservice, Queue, Schedule, Cache)

← [Module 10](module-10-dynamic-scope-lifecycle.md) · [Mục lục](00-README-index.md) · [Module 12 →](module-12-testing-van-hanh.md)

---

## Nguyên lý chung

- Mỗi transport là **adapter** khác: **service/use case** có thể tái sử dụng; **entry point** khác (resolver, gateway, consumer).

## Lưu ý

| Chủ đề | Ghi nhớ |
|--------|---------|
| WebSocket | Scale cần sticky hoặc pub/sub (Redis) khi nhiều instance |
| Queue | Consumer **idempotent**; retry + DLQ |
| Microservice | Version message; timeout; idempotent handler |
| Cache | TTL + invalidation; dữ liệu per-user cẩn thận cache |

## Tài liệu

| Chủ đề | Docs |
|--------|------|
| GraphQL | [GraphQL](https://docs.nestjs.com/graphql/quick-start) |
| WebSockets | [WebSockets](https://docs.nestjs.com/websockets/gateways) |
| Microservices | [Microservices](https://docs.nestjs.com/microservices/basics) |
| Queues | [Queues](https://docs.nestjs.com/techniques/queues) |
| Scheduling | [Task scheduling](https://docs.nestjs.com/techniques/task-scheduling) |
| Caching | [Caching](https://docs.nestjs.com/techniques/caching) |

## Code mẫu — WebSocket tối thiểu (socket.io)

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

> Production: thu hẹp `cors.origin`, xác thực connection nếu cần.

## Checklist

- [ ] Chỉ học track đang cần — tránh ôm hết một lúc
