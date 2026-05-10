# Module 6 — Validation & Serialization

← [Module 5](module-05-configuration.md) · [Mục lục](00-README-index.md) · [Module 7 →](module-07-database.md)

---

## Mục tiêu

- `class-validator` + `class-transformer` + **`ValidationPipe`** — hợp đồng input ở boundary.

## Nguyên lý hoạt động

- **`ValidationPipe`** đọc metadata `class-validator` trên **class DTO** (interface TypeScript **không** đủ).
- **`transform: true`:** plain JSON → instance class → nested validation hoạt động đúng.
- **`whitelist: true`:** xóa field không khai báo trên DTO → giảm mass assignment.

## Khái niệm cặn kẽ

- **`forbidNonWhitelisted`:** field thừa → 400 (chính sách strict).
- **Nested DTO:** `@ValidateNested()` + `@Type(() => ChildDto)` từ `class-transformer` — **thiếu `@Type()` thì validator con không chạy** (lỗi rất phổ biến).

## Lưu ý & pitfall

- **`emitDecoratorMetadata`** trong `tsconfig` — kiểm tra doc nếu decorator “không ăn”.
- Thiếu `transform: true` → kiểu vẫn là string / plain object.

## Mẹo & trick (tổng hợp)

- DTO **riêng** Create vs Update (partial / `PickType`).
- `transformOptions.enableImplicitConversion` — tiện nhưng cần hiểu ép kiểu ngầm.

## Tài liệu

- [Validation](https://docs.nestjs.com/techniques/validation)
- [Serialization](https://docs.nestjs.com/techniques/serialization)

```bash
npm install class-validator class-transformer
```

## Code mẫu — DTO

```typescript
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
```

## Code mẫu — Global pipe (nên đặt trong `main.ts`)

```typescript
import { ValidationPipe } from '@nestjs/common';

app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

## Code mẫu — Nested (tối thiểu)

```typescript
import { Type } from 'class-transformer';
import { IsNotEmpty, ValidateNested } from 'class-validator';

class AddressDto {
  @IsNotEmpty()
  city: string;
}

export class CreateProfileDto {
  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;
}
```

## Checklist

- [ ] Global `ValidationPipe` với whitelist
- [ ] Nested: `@Type()` + `@ValidateNested`
- [ ] `@Exclude` / class-serializer khi cần ẩn field response
