# Module 1 — Controllers & routing

← [Module 0](module-00-chuan-bi-va-bootstrap.md) · [Mục lục](00-README-index.md) · [Module 2 →](module-02-providers-di.md)

---

## Mục tiêu

- Map **method + path** HTTP → handler; đọc param, query, body, header.

## Nguyên lý hoạt động

- **`@Controller('prefix')`** gắn cả class vào router; mỗi `@Get()`, `@Post()`… đăng ký một route.
- **Thứ tự khai báo route có ý nghĩa:** route **cụ thể** (vd. `debug/ua`) nên khai báo **trước** route param (`:id`) nếu cùng level, tránh `:id` “nuốt” segment tĩnh (sai thì đổi thứ tự hoặc đổi path).
- **Return value:** object/array → Nest serialize JSON; `string` → text; có thể dùng `@Res()` để tự ghi response (khi đó **defaults** của Nest có thể bị bỏ qua — đọc doc “Request object”).

## Khái niệm cặn kẽ

- **`@Param('id')`:** lấy từ path; luôn là string từ HTTP — cần số thì parse + validate (Pipe).
- **`@Query`:** key-value URL; optional rất thường gặp.
- **`@Body()`:** parse JSON body (body-parser của adapter).
- **`@HttpCode`:** mặc định POST thường 201 nếu empty ở một số version — chủ động set cho API nhất quán.

## Lưu ý & pitfall

- **Fat controller:** nhét logic nghiệp vụ, pricing, rule DB vào controller → khó test, khó reuse; chuyển sang service/use case.
- **Không validate body inline** kiểu `{ name: string }` trong production — dùng DTO + `ValidationPipe` (Module 6).

## Mẹo & trick (tổng hợp)

- Dùng **versioning** (Module 8) sớm nếu API public.
- `@Header()` / `@Redirect()` khi cần response đặc biệt.

## Tài liệu

- [Controllers](https://docs.nestjs.com/controllers)

## Code mẫu — CRUD ánh xạ HTTP

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Headers,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

@Controller('cats')
export class CatsController {
  @Get()
  findAll(@Query('age') age?: string): string {
    return `List cats, filter age=${age ?? 'any'}`;
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return { id };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: { name: string }) {
    return { created: true, name: body.name };
  }

  @Get('debug/ua')
  ua(@Headers('user-agent') ua?: string) {
    return { userAgent: ua };
  }
}
```

> **Lưu ý routing:** trong ví dụ, `debug/ua` nên đứng **trước** `@Get(':id')` nếu cùng controller — nếu không `:id` có thể khớp nhầm `debug`. Đặt route tĩnh lên trước route động.

## Checklist

- [ ] `@Controller` prefix
- [ ] Hiểu thứ tự route tĩnh vs `:param`
- [ ] `@Param`, `@Query`, `@Body`, `@Headers`
- [ ] Tránh business logic dày trong controller
