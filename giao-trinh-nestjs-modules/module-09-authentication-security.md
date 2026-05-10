# Module 9 — Authentication & Security

← [Module 8](module-08-openapi-cors-versioning.md) · [Mục lục](00-README-index.md) · [Module 10 →](module-10-dynamic-scope-lifecycle.md)

---

## Mục tiêu

- Auth (Passport/JWT thường gặp), phân quyền, hash password đúng cách.

## Nguyên lý hoạt động

- **Strategy** (Passport) xác thực credential → **Guard** gắn route.
- **JWT** stateless — cân nhắc refresh token, revoke, clock skew.

## Lưu ý & pitfall

- **JWT secret** trong env; có kế hoạch rotate nếu cần.
- **Brute force:** rate limit endpoint login (`@nestjs/throttler`).
- **RBAC:** decorator `@Roles` + guard (doc Authorization).

## Mẹo & trick (tổng hợp)

- `@Public()` cho health / webhook thay vì tắt guard global.
- **bcrypt/argon2 async**, không dùng `hashSync` trên luồng request nhiều người.

## Tài liệu

- [Authentication](https://docs.nestjs.com/security/authentication)
- [Authorization](https://docs.nestjs.com/security/authorization)
- [Encryption & Hashing](https://docs.nestjs.com/security/encryption-and-hashing)

## Code mẫu — ý tưởng flow (theo doc)

Luồng điển hình (chi tiết từng bước trong doc):

1. `AuthModule` import `JwtModule.register({ secret: ... })`.
2. `JwtStrategy` validate payload.
3. `@UseGuards(AuthGuard('jwt'))` trên controller hoặc global `APP_GUARD`.

```typescript
// Ví dụ guard JWT trên route (pseudo — làm đầy đủ theo doc Authentication)
import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Controller('profile')
export class ProfileController {
  @UseGuards(AuthGuard('jwt'))
  @Get()
  getProfile() {
    return { ok: true };
  }
}
```

> Copy đúng `AuthModule`, `UsersService`, strategy từ [hướng dẫn chính thức](https://docs.nestjs.com/security/authentication) vì có nhiều file phụ thuộc.

## Checklist

- [ ] Hash password async
- [ ] Guard JWT + refresh nếu cần
- [ ] RBAC khi có nhiều vai trò
