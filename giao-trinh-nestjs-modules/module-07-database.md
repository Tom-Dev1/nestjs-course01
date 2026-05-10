# Module 7 — Database (TypeORM / Prisma)

← [Module 6](module-06-validation-serialization.md) · [Mục lục](00-README-index.md) · [Module 8 →](module-08-openapi-cors-versioning.md)

---

## Mục tiêu

- Kết nối DB qua module; **migration** production; **không** `synchronize: true` trên prod.

## Nguyên lý hoạt động

- **TypeORM `forRoot`:** một connection pool cho app; feature dùng `TypeOrmModule.forFeature([Entity])`.
- **Repository / DataSource:** truy vấn qua ORM; có thể bọc trong port/adapter (xem `AI-HEXAGONAL-NEST-SPEC.md`).

## Khái niệm cặn kẽ

- **Transaction:** TypeORM `QueryRunner`, Prisma `$transaction` — chọn một style nhất quán trong team.

## Lưu ý & pitfall

- **`synchronize: true`:** tiện dev, **nguy hiểm** prod.
- **SQL injection:** parameterized query; raw SQL cẩn thận.
- Tránh **bcrypt sync** trên request hot path.

## Mẹo & trick (tổng hợp)

- Method repository nhỏ, single responsibility.
- `@nestjs/terminus` healthcheck DB trên production.

## Tài liệu

- [Database](https://docs.nestjs.com/techniques/database)
- [Prisma](https://docs.nestjs.com/recipes/prisma)

## Code mẫu — TypeORM root (ý tưởng)

```typescript
import { TypeOrmModule } from '@nestjs/typeorm';

TypeOrmModule.forRoot({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'user',
  password: 'pass',
  database: 'db',
  entities: [],
  synchronize: false,
});
```

## Code mẫu — Feature module với entity

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
```

> Kiến trúc Hexagonal: entity “thuần domain” tách khỏi `@Entity()` nếu team yêu cầu — xem spec trong repo.

## Checklist

- [ ] Migration cho production
- [ ] Pool / timeout theo môi trường
