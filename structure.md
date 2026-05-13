# AI English Coach — NestJS + TypeORM + Hexagonal
## Solo Dev Build Guide (Phiên bản kiến trúc backend hexagonal)

*Tài liệu kỹ thuật cho dev solo, backend NestJS + frontend Next.js riêng biệt*

---

## PHẦN 0 — HEXAGONAL ARCHITECTURE LÀ GÌ (NGẮN GỌN)

Hexagonal Architecture (a.k.a. **Ports & Adapters**, Alistair Cockburn 2005) chia code thành 2 vùng:

- **Domain (lõi)**: business logic thuần — entity, use case, rule. **Không biết gì** về Postgres/OpenAI/HTTP.
- **Adapters (vỏ)**: implementation cụ thể của tech bên ngoài.

Hai vùng giao tiếp qua **Ports** = interface (hoặc abstract class) do domain định nghĩa:

| Loại port | Vai trò | Ai gọi → ai implement | Ví dụ |
|---|---|---|---|
| **Inbound (Driving)** | API của lõi, để bên ngoài driver | Controller gọi → Use Case implement | `CreateSubmissionUseCase` |
| **Outbound (Driven)** | Dependency của lõi với hạ tầng | Use Case gọi → Repository/External impl | `UserErrorRepository`, `LlmTaggingPort` |

**Hệ quả thực tế cho dự án này**:
- Đổi `OpenAI → Anthropic Claude`: chỉ tạo `ClaudeLlmAdapter`, không sờ vào use case.
- Đổi `PostgreSQL → Mongo`: tạo `MongoUserErrorRepository`, lại 1 dòng `useClass` trong module.
- Test use case mà không cần DB hay API key thật → mock port → fast unit test.

**Cảnh báo solo dev**: hexagonal **đắt** (boilerplate gấp 1.5–2 lần CRUD). Chấp nhận trade-off này vì sản phẩm có **>5 external services** (OpenAI, Anthropic, Azure Speech, ElevenLabs, Stripe, Clerk) — đây chính là use case hexagonal đẻ ra để giải.

---

## PHẦN 1 — TECH STACK CHỐT

### Backend (NestJS)

| Layer | Lựa chọn | Lý do |
|---|---|---|
| Framework | **NestJS 11** | DI container chính là enabler hexagonal |
| Language | **TypeScript 5.x** | strict mode bật, no `any` |
| ORM | **TypeORM 0.3.x** | Native NestJS support, decorators sạch |
| Migration | **TypeORM migrations** (typeorm-ts-node-commonjs) | Version control schema |
| DB | **PostgreSQL 16** + **pgvector** | Production-grade, embedding sẵn |
| Cache/Queue | **Redis** + **BullMQ** | NestJS có `@nestjs/bullmq` chính chủ |
| Auth | **Passport JWT** verify Clerk JWKS | Clerk handle login frontend, backend chỉ verify token |
| Validation | **class-validator** + **class-transformer** | DTO validation |
| API docs | **@nestjs/swagger** | Auto OpenAPI |
| Config | **@nestjs/config** + **Joi** validation | Type-safe env |
| Logger | **nestjs-pino** | Structured log, perf tốt |
| Error tracking | **@sentry/nestjs** | Standard |
| Testing | **Jest** + **supertest** | Bundled |
| HTTP client | **axios** + interceptors | Cho OpenAI/Azure/ElevenLabs |
| File upload | **@nestjs/platform-express** + **multer-s3** | R2-compatible |

### Frontend (Next.js)

| Layer | Lựa chọn |
|---|---|
| Framework | **Next.js 15 App Router** |
| Style | **Tailwind 4** + **shadcn/ui** |
| State | React Query (`@tanstack/react-query`) cho server state, Zustand cho client |
| Auth | **Clerk Next.js SDK** |
| Forms | react-hook-form + Zod |
| Animation | Framer Motion |
| API client | **openapi-typescript** generate từ Swagger NestJS → fully typed |

### Infrastructure

| Service | Provider | Cost/mo (100 users) |
|---|---|---|
| DB | **Neon** Postgres (pgvector built-in) | ~$19–29 |
| Cache/Queue | **Upstash Redis** | ~$5–10 |
| Backend host | **Railway** hoặc **Render** | ~$10–20 |
| Frontend host | **Vercel** | $0 (Pro $20 sau launch) |
| Object storage | **Cloudflare R2** (zero egress) | ~$0–5 |
| Auth | **Clerk** | $0 free tier <10k MAU |
| Email | **Resend** | $0 free <3k/mo |
| Monitoring | Sentry + PostHog | $0 free tier |
| LLM | OpenAI + Anthropic | ~$200 |
| Speech | Azure Speech + OpenAI Whisper | ~$50 |
| TTS | OpenAI TTS (sau ElevenLabs) | ~$20 |
| **Total** | — | **~$340–430/mo** |

---

## PHẦN 2 — MONOREPO STRUCTURE

Đề xuất **Turborepo monorepo** (npm/pnpm workspaces) — solo dev quản 1 repo dễ hơn 2.

```
ai-english-coach/
├── apps/
│   ├── api/                    # NestJS backend
│   │   ├── src/
│   │   ├── test/
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                    # Next.js frontend
│       ├── src/
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   ├── shared-types/           # Generated từ NestJS Swagger
│   ├── eslint-config/
│   └── tsconfig/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

**Lý do**: Swagger từ NestJS → generate TS types → frontend import từ `@repo/shared-types` → end-to-end type safety mà không tốn công.

---

## PHẦN 3 — HEXAGONAL FOLDER LAYOUT CHO NESTJS

### Pattern chốt (Brocoders boilerplate style — pragmatic, không over-engineer)

Mỗi **bounded context** = 1 folder trong `src/modules/`. Cấu trúc bên trong nhất quán:

```
apps/api/src/modules/{context}/
├── domain/                              # 🟢 LÕI — không import NestJS, không import TypeORM
│   ├── {entity}.ts                      # Domain entity (POCO class)
│   ├── value-objects/
│   │   └── cefr-level.vo.ts
│   └── exceptions/
│       └── error-not-found.exception.ts
│
├── application/                         # 🟡 USE CASES — orchestrate domain
│   ├── ports/
│   │   ├── inbound/                     # API của module
│   │   │   └── tag-errors.use-case.ts   # abstract class
│   │   └── outbound/                    # Dependency contracts
│   │       ├── {entity}.repository.ts   # abstract class
│   │       └── llm-tagging.port.ts      # abstract class
│   ├── use-cases/
│   │   └── tag-errors.service.ts        # implements inbound port
│   └── dto/                             # Internal DTOs (input/output use case)
│       └── tag-errors.input.ts
│
├── infrastructure/                      # 🔴 ADAPTERS — implementations
│   ├── persistence/
│   │   └── typeorm/
│   │       ├── entities/                # TypeORM entity (≠ domain entity)
│   │       │   └── {entity}.orm-entity.ts
│   │       ├── mappers/
│   │       │   └── {entity}.mapper.ts   # domain ↔ orm
│   │       ├── repositories/
│   │       │   └── {entity}.typeorm.repository.ts
│   │       └── typeorm-persistence.module.ts
│   ├── external/                        # External service adapters
│   │   ├── openai-llm.adapter.ts
│   │   └── anthropic-llm.adapter.ts
│   └── messaging/
│       └── {event}.publisher.ts
│
├── presentation/                        # 🔵 HTTP layer (driving adapter)
│   ├── controllers/
│   │   └── {context}.controller.ts
│   ├── dto/                             # HTTP request/response DTOs
│   │   ├── create-{x}.request.dto.ts
│   │   └── {x}.response.dto.ts
│   └── mappers/
│       └── {x}.http.mapper.ts
│
└── {context}.module.ts                  # Wire everything via DI
```

### Quy tắc imports (bắt buộc tuân thủ — solo dev dễ slip)

```
domain/         → KHÔNG import gì khác ngoài shared/domain
application/    → CHỈ import từ domain/ và application/ports/
infrastructure/ → CÓ THỂ import domain/, application/ports/, NestJS, TypeORM
presentation/   → CÓ THỂ import application/ports/inbound (gọi use case)
```

**Mẹo enforce**: thêm ESLint rule `no-restricted-imports` chặn `domain/**/*` import từ `@nestjs/*`, `typeorm`. Build sẽ fail nếu vi phạm.

---

## PHẦN 4 — VÍ DỤ CỤ THỂ: BOUNDED CONTEXT "ERROR JOURNAL"

Đây là module quan trọng nhất (moat). Mình code hết để bạn có template copy cho 6 module khác.

### 4.1 Domain Layer (`modules/error-journal/domain/`)

**`domain/user-error.ts`** — domain entity (POCO, không decorator)

```typescript
import { randomUUID } from 'crypto';

export type MasteryLevel = 'unseen' | 'learning' | 'reviewing' | 'mastered';

export class UserError {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly taxonomyId: string,
    public occurrenceCount: number,
    public firstSeenAt: Date,
    public lastSeenAt: Date,
    public lastReviewedAt: Date | null,
    public masteryLevel: MasteryLevel,
    public fsrsStability: number | null,
    public fsrsDifficulty: number | null,
    public fsrsDueAt: Date | null,
    public fsrsReps: number,
    public fsrsLapses: number,
  ) {}

  static createNew(props: {
    userId: string;
    taxonomyId: string;
    detectedAt: Date;
  }): UserError {
    return new UserError(
      randomUUID(),
      props.userId,
      props.taxonomyId,
      1,
      props.detectedAt,
      props.detectedAt,
      null,
      'learning',
      null,
      null,
      props.detectedAt, // due immediately
      0,
      0,
    );
  }

  // Business rule: nếu lỗi xuất hiện lại, tăng count + reset mastery
  recordOccurrence(detectedAt: Date): void {
    this.occurrenceCount += 1;
    this.lastSeenAt = detectedAt;
    if (this.masteryLevel === 'mastered') {
      this.masteryLevel = 'reviewing'; // demoted
      this.fsrsLapses += 1;
    }
  }

  applyReviewResult(props: {
    newStability: number;
    newDifficulty: number;
    nextDueAt: Date;
    rating: 'again' | 'hard' | 'good' | 'easy';
    reviewedAt: Date;
  }): void {
    this.fsrsStability = props.newStability;
    this.fsrsDifficulty = props.newDifficulty;
    this.fsrsDueAt = props.nextDueAt;
    this.lastReviewedAt = props.reviewedAt;
    this.fsrsReps += 1;
    if (props.rating === 'again') this.fsrsLapses += 1;

    // Master sau 5 reps với stability > 21 days
    if (this.fsrsReps >= 5 && props.newStability > 21) {
      this.masteryLevel = 'mastered';
    } else if (this.fsrsReps > 0) {
      this.masteryLevel = 'reviewing';
    }
  }
}
```

### 4.2 Application Layer — Ports & Use Cases

**`application/ports/outbound/user-error.repository.ts`** — outbound port

```typescript
import { UserError } from '../../../domain/user-error';

export abstract class UserErrorRepository {
  abstract findByUserAndTaxonomy(
    userId: string,
    taxonomyId: string,
  ): Promise<UserError | null>;

  abstract findDueForReview(userId: string, limit: number): Promise<UserError[]>;

  abstract save(userError: UserError): Promise<void>;

  abstract listByUser(userId: string, options: {
    masteryLevel?: string;
    limit: number;
    offset: number;
  }): Promise<UserError[]>;
}
```

> **Tại sao abstract class thay vì interface?** TypeScript interface bị erase ở compile time → không inject được. Abstract class survive → dùng làm DI token thẳng: `@Inject(UserErrorRepository)`. Cleaner hơn Symbol token. **Đây là pattern chuẩn Brocoders.**

**`application/ports/outbound/llm-tagging.port.ts`** — port cho LLM

```typescript
export interface TaggedError {
  taxonomyCode: string;
  wrongText: string;
  correctText: string;
  contextBefore: string;
  contextAfter: string;
  positionStart: number;
  positionEnd: number;
  explanationVi: string;
  confidence: number;
}

export abstract class LlmTaggingPort {
  abstract tagErrorsInText(input: {
    text: string;
    userCefrLevel: string;
    submissionType: 'writing' | 'speaking_transcript';
  }): Promise<TaggedError[]>;
}
```

**`application/ports/inbound/tag-errors-from-submission.use-case.ts`**

```typescript
export interface TagErrorsFromSubmissionInput {
  submissionId: string;
  userId: string;
  text: string;
  userCefrLevel: string;
  submissionType: 'writing' | 'speaking_transcript';
  detectedAt: Date;
}

export interface TagErrorsFromSubmissionOutput {
  totalTagged: number;
  newUserErrorIds: string[];
  reoccurredUserErrorIds: string[];
}

export abstract class TagErrorsFromSubmissionUseCase {
  abstract execute(
    input: TagErrorsFromSubmissionInput,
  ): Promise<TagErrorsFromSubmissionOutput>;
}
```

**`application/use-cases/tag-errors-from-submission.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { UserError } from '../../domain/user-error';
import { UserErrorRepository } from '../ports/outbound/user-error.repository';
import { ErrorOccurrenceRepository } from '../ports/outbound/error-occurrence.repository';
import { LlmTaggingPort } from '../ports/outbound/llm-tagging.port';
import { ErrorTaxonomyRepository } from '../ports/outbound/error-taxonomy.repository';
import {
  TagErrorsFromSubmissionUseCase,
  TagErrorsFromSubmissionInput,
  TagErrorsFromSubmissionOutput,
} from '../ports/inbound/tag-errors-from-submission.use-case';

@Injectable()
export class TagErrorsFromSubmissionService
  implements TagErrorsFromSubmissionUseCase
{
  constructor(
    private readonly userErrorRepo: UserErrorRepository,
    private readonly occurrenceRepo: ErrorOccurrenceRepository,
    private readonly taxonomyRepo: ErrorTaxonomyRepository,
    private readonly llm: LlmTaggingPort,
  ) {}

  async execute(
    input: TagErrorsFromSubmissionInput,
  ): Promise<TagErrorsFromSubmissionOutput> {
    // 1. LLM tag
    const tagged = await this.llm.tagErrorsInText({
      text: input.text,
      userCefrLevel: input.userCefrLevel,
      submissionType: input.submissionType,
    });

    const newIds: string[] = [];
    const reoccurredIds: string[] = [];

    for (const t of tagged) {
      // 2. Resolve taxonomy
      const taxonomy = await this.taxonomyRepo.findByCode(t.taxonomyCode);
      if (!taxonomy) continue; // skip unknown

      // 3. Upsert UserError
      let userError = await this.userErrorRepo.findByUserAndTaxonomy(
        input.userId,
        taxonomy.id,
      );

      if (!userError) {
        userError = UserError.createNew({
          userId: input.userId,
          taxonomyId: taxonomy.id,
          detectedAt: input.detectedAt,
        });
        newIds.push(userError.id);
      } else {
        userError.recordOccurrence(input.detectedAt);
        reoccurredIds.push(userError.id);
      }

      await this.userErrorRepo.save(userError);

      // 4. Log occurrence
      await this.occurrenceRepo.save({
        userErrorId: userError.id,
        submissionId: input.submissionId,
        wrongText: t.wrongText,
        correctText: t.correctText,
        contextBefore: t.contextBefore,
        contextAfter: t.contextAfter,
        positionStart: t.positionStart,
        positionEnd: t.positionEnd,
        aiExplanation: t.explanationVi,
        source: input.submissionType === 'writing' ? 'writing' : 'speaking',
        confidence: t.confidence,
        detectedAt: input.detectedAt,
      });
    }

    return {
      totalTagged: tagged.length,
      newUserErrorIds: newIds,
      reoccurredUserErrorIds: reoccurredIds,
    };
  }
}
```

**Lưu ý**: service này **hoàn toàn pure** — không biết PostgreSQL, không biết OpenAI. Test unit chỉ cần mock 4 dependencies. Đây chính là sức mạnh hexagonal.

### 4.3 Infrastructure — TypeORM Adapter

**`infrastructure/persistence/typeorm/entities/user-error.orm-entity.ts`**

```typescript
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  Unique,
} from 'typeorm';

@Entity({ name: 'user_errors' })
@Unique(['userId', 'taxonomyId'])
@Index('idx_user_errors_due', ['userId', 'fsrsDueAt'])
export class UserErrorOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'taxonomy_id', type: 'uuid' })
  taxonomyId: string;

  @Column({ name: 'occurrence_count', type: 'int', default: 1 })
  occurrenceCount: number;

  @Column({ name: 'first_seen_at', type: 'timestamptz' })
  firstSeenAt: Date;

  @Column({ name: 'last_seen_at', type: 'timestamptz' })
  lastSeenAt: Date;

  @Column({ name: 'last_reviewed_at', type: 'timestamptz', nullable: true })
  lastReviewedAt: Date | null;

  @Column({
    name: 'mastery_level',
    type: 'varchar',
    length: 20,
    default: 'learning',
  })
  masteryLevel: string;

  @Column({ name: 'fsrs_stability', type: 'real', nullable: true })
  fsrsStability: number | null;

  @Column({ name: 'fsrs_difficulty', type: 'real', nullable: true })
  fsrsDifficulty: number | null;

  @Column({ name: 'fsrs_due_at', type: 'timestamptz', nullable: true })
  fsrsDueAt: Date | null;

  @Column({ name: 'fsrs_reps', type: 'int', default: 0 })
  fsrsReps: number;

  @Column({ name: 'fsrs_lapses', type: 'int', default: 0 })
  fsrsLapses: number;
}
```

**`infrastructure/persistence/typeorm/mappers/user-error.mapper.ts`**

```typescript
import { UserError, MasteryLevel } from '../../../domain/user-error';
import { UserErrorOrmEntity } from '../entities/user-error.orm-entity';

export class UserErrorMapper {
  static toDomain(orm: UserErrorOrmEntity): UserError {
    return new UserError(
      orm.id,
      orm.userId,
      orm.taxonomyId,
      orm.occurrenceCount,
      orm.firstSeenAt,
      orm.lastSeenAt,
      orm.lastReviewedAt,
      orm.masteryLevel as MasteryLevel,
      orm.fsrsStability,
      orm.fsrsDifficulty,
      orm.fsrsDueAt,
      orm.fsrsReps,
      orm.fsrsLapses,
    );
  }

  static toOrm(domain: UserError): UserErrorOrmEntity {
    const orm = new UserErrorOrmEntity();
    orm.id = domain.id;
    orm.userId = domain.userId;
    orm.taxonomyId = domain.taxonomyId;
    orm.occurrenceCount = domain.occurrenceCount;
    orm.firstSeenAt = domain.firstSeenAt;
    orm.lastSeenAt = domain.lastSeenAt;
    orm.lastReviewedAt = domain.lastReviewedAt;
    orm.masteryLevel = domain.masteryLevel;
    orm.fsrsStability = domain.fsrsStability;
    orm.fsrsDifficulty = domain.fsrsDifficulty;
    orm.fsrsDueAt = domain.fsrsDueAt;
    orm.fsrsReps = domain.fsrsReps;
    orm.fsrsLapses = domain.fsrsLapses;
    return orm;
  }
}
```

**`infrastructure/persistence/typeorm/repositories/user-error.typeorm.repository.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { UserError } from '../../../../domain/user-error';
import { UserErrorRepository } from '../../../../application/ports/outbound/user-error.repository';
import { UserErrorOrmEntity } from '../entities/user-error.orm-entity';
import { UserErrorMapper } from '../mappers/user-error.mapper';

@Injectable()
export class UserErrorTypeOrmRepository implements UserErrorRepository {
  constructor(
    @InjectRepository(UserErrorOrmEntity)
    private readonly repo: Repository<UserErrorOrmEntity>,
  ) {}

  async findByUserAndTaxonomy(
    userId: string,
    taxonomyId: string,
  ): Promise<UserError | null> {
    const orm = await this.repo.findOne({ where: { userId, taxonomyId } });
    return orm ? UserErrorMapper.toDomain(orm) : null;
  }

  async findDueForReview(userId: string, limit: number): Promise<UserError[]> {
    const orms = await this.repo.find({
      where: {
        userId,
        fsrsDueAt: LessThanOrEqual(new Date()),
        masteryLevel: 'reviewing', // or 'learning'
      },
      take: limit,
      order: { fsrsDueAt: 'ASC' },
    });
    return orms.map(UserErrorMapper.toDomain);
  }

  async save(userError: UserError): Promise<void> {
    const orm = UserErrorMapper.toOrm(userError);
    await this.repo.save(orm);
  }

  async listByUser(
    userId: string,
    options: { masteryLevel?: string; limit: number; offset: number },
  ): Promise<UserError[]> {
    const orms = await this.repo.find({
      where: {
        userId,
        ...(options.masteryLevel && { masteryLevel: options.masteryLevel }),
      },
      take: options.limit,
      skip: options.offset,
      order: { lastSeenAt: 'DESC' },
    });
    return orms.map(UserErrorMapper.toDomain);
  }
}
```

### 4.4 Infrastructure — External LLM Adapter

**`infrastructure/external/openai-llm-tagging.adapter.ts`**

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { LlmTaggingPort, TaggedError } from '../../application/ports/outbound/llm-tagging.port';

@Injectable()
export class OpenAiLlmTaggingAdapter implements LlmTaggingPort {
  private readonly logger = new Logger(OpenAiLlmTaggingAdapter.name);
  private readonly client: OpenAI;

  constructor(private readonly config: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.config.getOrThrow('OPENAI_API_KEY'),
    });
  }

  async tagErrorsInText(input: {
    text: string;
    userCefrLevel: string;
    submissionType: 'writing' | 'speaking_transcript';
  }): Promise<TaggedError[]> {
    const systemPrompt = `Bạn là AI English Coach chuyên giúp người Việt học tiếng Anh.
Nhiệm vụ: phát hiện và phân loại lỗi trong văn bản theo error taxonomy đã được định nghĩa.
Trình độ học viên: ${input.userCefrLevel}. Loại submission: ${input.submissionType}.
Trả về JSON array TaggedError[] strict format.`;

    const response = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: input.text },
      ],
      temperature: 0.2,
    });

    try {
      const raw = response.choices[0].message.content ?? '{"errors":[]}';
      const parsed = JSON.parse(raw);
      return parsed.errors ?? [];
    } catch (err) {
      this.logger.error('Failed to parse LLM response', err);
      return [];
    }
  }
}
```

**`infrastructure/external/anthropic-llm-tagging.adapter.ts`** — alternative (cùng port)

```typescript
@Injectable()
export class AnthropicLlmTaggingAdapter implements LlmTaggingPort {
  // ... implementation dùng @anthropic-ai/sdk, return cùng shape
}
```

→ **Đổi vendor**: 1 dòng `useClass` trong module. Đây là payoff của hexagonal.

### 4.5 Presentation — Controller

**`presentation/controllers/submissions.controller.ts`**

```typescript
import {
  Body,
  Controller,
  Inject,
  Post,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ClerkAuthGuard } from '../../../../shared/auth/clerk-auth.guard';
import { CreateSubmissionRequestDto } from '../dto/create-submission.request.dto';
import { CreateSubmissionResponseDto } from '../dto/create-submission.response.dto';
import { CreateSubmissionUseCase } from '../../application/ports/inbound/create-submission.use-case';

@ApiTags('Submissions')
@ApiBearerAuth()
@UseGuards(ClerkAuthGuard)
@Controller('submissions')
export class SubmissionsController {
  constructor(
    private readonly createSubmission: CreateSubmissionUseCase,
  ) {}

  @Post()
  async create(
    @Req() req: { userId: string },
    @Body() body: CreateSubmissionRequestDto,
  ): Promise<CreateSubmissionResponseDto> {
    const result = await this.createSubmission.execute({
      userId: req.userId,
      type: body.type,
      prompt: body.prompt,
      userResponse: body.userResponse,
      audioUrl: body.audioUrl,
    });
    return {
      submissionId: result.submissionId,
      status: result.status,
    };
  }
}
```

### 4.6 Module Wiring

**`error-journal.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';

// Domain → Application
import { TagErrorsFromSubmissionUseCase } from './application/ports/inbound/tag-errors-from-submission.use-case';
import { TagErrorsFromSubmissionService } from './application/use-cases/tag-errors-from-submission.service';

// Ports
import { UserErrorRepository } from './application/ports/outbound/user-error.repository';
import { ErrorOccurrenceRepository } from './application/ports/outbound/error-occurrence.repository';
import { ErrorTaxonomyRepository } from './application/ports/outbound/error-taxonomy.repository';
import { LlmTaggingPort } from './application/ports/outbound/llm-tagging.port';

// Adapters
import { UserErrorOrmEntity } from './infrastructure/persistence/typeorm/entities/user-error.orm-entity';
import { ErrorOccurrenceOrmEntity } from './infrastructure/persistence/typeorm/entities/error-occurrence.orm-entity';
import { ErrorTaxonomyOrmEntity } from './infrastructure/persistence/typeorm/entities/error-taxonomy.orm-entity';
import { UserErrorTypeOrmRepository } from './infrastructure/persistence/typeorm/repositories/user-error.typeorm.repository';
import { ErrorOccurrenceTypeOrmRepository } from './infrastructure/persistence/typeorm/repositories/error-occurrence.typeorm.repository';
import { ErrorTaxonomyTypeOrmRepository } from './infrastructure/persistence/typeorm/repositories/error-taxonomy.typeorm.repository';
import { OpenAiLlmTaggingAdapter } from './infrastructure/external/openai-llm-tagging.adapter';

// Presentation
import { ErrorJournalController } from './presentation/controllers/error-journal.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserErrorOrmEntity,
      ErrorOccurrenceOrmEntity,
      ErrorTaxonomyOrmEntity,
    ]),
    BullModule.registerQueue({ name: 'error-tagging' }),
  ],
  controllers: [ErrorJournalController],
  providers: [
    // Inbound use cases (the implementations)
    {
      provide: TagErrorsFromSubmissionUseCase,
      useClass: TagErrorsFromSubmissionService,
    },
    // Outbound port → adapter bindings
    { provide: UserErrorRepository, useClass: UserErrorTypeOrmRepository },
    {
      provide: ErrorOccurrenceRepository,
      useClass: ErrorOccurrenceTypeOrmRepository,
    },
    {
      provide: ErrorTaxonomyRepository,
      useClass: ErrorTaxonomyTypeOrmRepository,
    },
    { provide: LlmTaggingPort, useClass: OpenAiLlmTaggingAdapter },
  ],
  exports: [
    TagErrorsFromSubmissionUseCase, // expose to other modules
  ],
})
export class ErrorJournalModule {}
```

> Module này = **bản đồ tất cả ports → adapters**. Đổi adapter chỉ ở đây.

---

## PHẦN 5 — BOUNDED CONTEXTS MAP (7 modules)

Map 7 module ERD trước → 7 NestJS modules:

```
apps/api/src/modules/
├── identity/                  # users, profiles, onboarding, goals, streaks
├── error-taxonomy/            # error_categories, error_taxonomy (seed/admin)
├── error-journal/             # user_errors, error_occurrences, submissions
├── lessons/                   # micro_lessons, lesson_exercises, progress
├── srs-review/                # review_cards, review_history, sessions
├── roleplay/                  # scenarios, sessions, turns, feedback
├── pronunciation/             # phonemes, attempts, phoneme_scores
└── billing/                   # plans, subscriptions, invoices, usage
```

**Quan hệ giữa modules (dependency direction)**:

```mermaid
graph TD
    Identity[identity] 
    Taxonomy[error-taxonomy]
    Journal[error-journal]
    Lessons[lessons]
    SRS[srs-review]
    Roleplay[roleplay]
    Pron[pronunciation]
    Billing[billing]

    Journal --> Taxonomy
    Journal --> Identity
    Lessons --> Taxonomy
    SRS --> Journal
    SRS --> Lessons
    Roleplay --> Identity
    Roleplay --> Journal
    Pron --> Identity
    Pron --> Journal
    Billing --> Identity

    style Identity fill:#1e293b,color:#fff
    style Taxonomy fill:#7c3aed,color:#fff
    style Journal fill:#dc2626,color:#fff
    style Lessons fill:#0891b2,color:#fff
    style SRS fill:#0d9488,color:#fff
    style Roleplay fill:#c026d3,color:#fff
    style Pron fill:#db2777,color:#fff
    style Billing fill:#059669,color:#fff
```

**Quy tắc cross-module communication**: chỉ qua **exported inbound use cases**, không bao giờ import entity/repository của module khác. Ví dụ `roleplay.module` muốn thêm lỗi vào journal → gọi `TagErrorsFromSubmissionUseCase` đã expose.

---

## PHẦN 6 — AUTH FLOW (Clerk frontend ↔ NestJS backend)

```mermaid
sequenceDiagram
    participant U as User Browser
    participant W as Next.js (Vercel)
    participant C as Clerk
    participant API as NestJS Backend
    participant DB as Postgres

    U->>W: Login UI (Clerk components)
    W->>C: Auth flow
    C-->>W: Session JWT (signed by Clerk)
    W->>API: API call with Authorization: Bearer {clerk_jwt}
    API->>API: ClerkAuthGuard verify JWT via JWKS
    Note over API: Cache JWKS public keys 24h
    API->>DB: Sync user (upsert by clerk_user_id)
    API-->>W: 200 OK + data
    W-->>U: render
```

**`shared/auth/clerk-auth.guard.ts`**

```typescript
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken } from '@clerk/backend';

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) throw new UnauthorizedException();

    const token = auth.slice(7);
    try {
      const session = await verifyToken(token, {
        secretKey: this.config.getOrThrow('CLERK_SECRET_KEY'),
      });
      req.userId = session.sub; // clerk user id
      req.session = session;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
```

Sau decode JWT → `identity.module` đảm bảo có row `users` với `clerk_user_id = session.sub` (upsert on first request).

---

## PHẦN 7 — BACKGROUND JOBS (BullMQ)

Tag lỗi LLM = 2–5s → KHÔNG chạy sync. Dùng BullMQ.

**`error-journal/infrastructure/queue/tag-errors.processor.ts`**

```typescript
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Inject } from '@nestjs/common';
import { TagErrorsFromSubmissionUseCase } from '../../application/ports/inbound/tag-errors-from-submission.use-case';

@Processor('error-tagging', { concurrency: 4 })
export class TagErrorsProcessor extends WorkerHost {
  constructor(
    private readonly tagUseCase: TagErrorsFromSubmissionUseCase,
  ) {
    super();
  }

  async process(job: Job<{ submissionId: string; userId: string; text: string; cefr: string; type: 'writing' | 'speaking_transcript' }>) {
    return await this.tagUseCase.execute({
      submissionId: job.data.submissionId,
      userId: job.data.userId,
      text: job.data.text,
      userCefrLevel: job.data.cefr,
      submissionType: job.data.type,
      detectedAt: new Date(),
    });
  }
}
```

**Submission controller enqueue:**

```typescript
@Post()
async create(@Req() req, @Body() body: CreateSubmissionRequestDto) {
  const submission = await this.createSubmission.execute({ ... });
  // Fire-and-forget LLM tagging
  await this.tagQueue.add('tag-errors', {
    submissionId: submission.id,
    userId: req.userId,
    text: submission.userResponse,
    cefr: req.session.cefr ?? 'B1',
    type: body.type,
  });
  return { submissionId: submission.id, status: 'pending_tagging' };
}
```

**Job lifecycle event** → WebSocket/SSE notify frontend khi tagging xong → re-fetch error journal.

---

## PHẦN 8 — UNIT TEST KIỂU HEXAGONAL (the payoff)

**Test pure logic không cần Postgres, không cần OpenAI:**

```typescript
import { Test } from '@nestjs/testing';
import { TagErrorsFromSubmissionService } from './tag-errors-from-submission.service';
import { UserErrorRepository } from '../ports/outbound/user-error.repository';
import { ErrorOccurrenceRepository } from '../ports/outbound/error-occurrence.repository';
import { ErrorTaxonomyRepository } from '../ports/outbound/error-taxonomy.repository';
import { LlmTaggingPort } from '../ports/outbound/llm-tagging.port';

describe('TagErrorsFromSubmissionService', () => {
  let service: TagErrorsFromSubmissionService;
  let userErrorRepo: jest.Mocked<UserErrorRepository>;
  let llm: jest.Mocked<LlmTaggingPort>;

  beforeEach(async () => {
    const mod = await Test.createTestingModule({
      providers: [
        TagErrorsFromSubmissionService,
        { provide: UserErrorRepository, useValue: { findByUserAndTaxonomy: jest.fn(), save: jest.fn() } },
        { provide: ErrorOccurrenceRepository, useValue: { save: jest.fn() } },
        { provide: ErrorTaxonomyRepository, useValue: { findByCode: jest.fn() } },
        { provide: LlmTaggingPort, useValue: { tagErrorsInText: jest.fn() } },
      ],
    }).compile();
    service = mod.get(TagErrorsFromSubmissionService);
    userErrorRepo = mod.get(UserErrorRepository);
    llm = mod.get(LlmTaggingPort);
  });

  it('creates new UserError on first occurrence', async () => {
    llm.tagErrorsInText.mockResolvedValue([
      { taxonomyCode: 'GRAM_PAST_IRREG', wrongText: 'goed', correctText: 'went', /*...*/ } as any,
    ]);
    (taxonomyRepo.findByCode as jest.Mock).mockResolvedValue({ id: 'tax-1' });
    userErrorRepo.findByUserAndTaxonomy.mockResolvedValue(null);

    const out = await service.execute({
      submissionId: 'sub-1', userId: 'u-1', text: 'I goed there',
      userCefrLevel: 'B1', submissionType: 'writing', detectedAt: new Date(),
    });

    expect(out.newUserErrorIds).toHaveLength(1);
    expect(userErrorRepo.save).toHaveBeenCalled();
  });
});
```

Test chạy <50ms. Không Postgres. Không OpenAI bill. Solo dev có thể TDD thật sự.

---

## PHẦN 9 — UPDATED ROADMAP (NestJS Hexagonal Overhead)

Hexagonal **thêm ~30–40% time** vs CRUD-style → điều chỉnh:

### V0.1 — Closed Alpha (Tuần 1–6, +2 tuần buffer)

| Tuần | Việc |
|---|---|
| 1 | Repo setup: monorepo Turbo, NestJS + Next.js scaffold, Neon DB, Clerk wiring |
| 2 | `identity` + `error-taxonomy` modules; seed 50 taxonomy entries |
| 3 | `error-journal` module domain + ports + TypeORM adapters |
| 4 | LLM tagging adapter (OpenAI) + BullMQ; first end-to-end submission flow |
| 5 | Next.js onboarding page (3 writing prompts) + error profile UI |
| 6 | Daily loop v0 (writing-only) + simple SRS picker; deploy closed alpha |

### V0.5 — Public Beta (Tuần 7–14)

| Tuần | Việc |
|---|---|
| 7–8 | `pronunciation` module: Azure Speech adapter + 6 priority phonemes |
| 9 | Speaking submission flow (Whisper → tag) |
| 10–11 | `roleplay` module + OpenAI Realtime adapter; 1 scenario (interview) |
| 12 | `billing` module + Stripe adapter + 7-day trial paywall |
| 13 | Streak/email notifications (Resend adapter) |
| 14 | Hardening, Sentry monitoring, deploy public beta |

### V1.0 — Paying Users (Tuần 15–22)

| Tuần | Việc |
|---|---|
| 15–16 | 2 roleplay scenarios thêm (standup, email reply) |
| 17–18 | `srs-review` module chuẩn FSRS với 3-stage exercises |
| 19 | "Why was I wrong?" deep explainer (Claude adapter) |
| 20 | Writing coach realtime (debounced API endpoint) |
| 21 | Referral, analytics dashboard nội bộ |
| 22 | Polish, performance tuning, marketing launch |

**Tổng**: 22 tuần (~5.5 tháng) thay vì 16 tuần cho Next.js full-stack. Đây là cái giá của hexagonal — bù lại bạn có codebase test được, dễ refactor về sau.

---

## PHẦN 10 — CHECKLIST TUẦN 1

```bash
# Tạo monorepo
pnpm dlx create-turbo@latest ai-english-coach
cd ai-english-coach

# Backend
cd apps && nest new api --package-manager pnpm --skip-git
cd api
pnpm add @nestjs/typeorm typeorm pg \
  @nestjs/config joi \
  @nestjs/swagger \
  @nestjs/bullmq bullmq ioredis \
  @nestjs/passport passport passport-jwt \
  @clerk/backend \
  class-validator class-transformer \
  nestjs-pino pino-http \
  @sentry/nestjs \
  openai @anthropic-ai/sdk

# Dev deps
pnpm add -D @types/passport-jwt typeorm-ts-node-commonjs

# Frontend
cd ../ && pnpm dlx create-next-app@latest web --typescript --tailwind --app --src-dir
cd web
pnpm add @clerk/nextjs @tanstack/react-query zustand \
  react-hook-form @hookform/resolvers zod \
  framer-motion lucide-react \
  openapi-typescript openapi-fetch
```

**Hoàn tất tuần 1 khi**:
- [x] `pnpm dev` chạy cả 2 apps song song
- [x] `apps/api/src/modules/identity/` có đủ 5 folder hexagonal
- [x] Clerk login Next.js, gọi `/api/identity/me` → backend verify JWT → trả về user record từ DB
- [x] TypeORM migration đầu tiên có 3 bảng: `users`, `user_profiles`, `error_categories`
- [x] Swagger UI ở `localhost:3001/docs` thấy 1 endpoint
- [x] Một unit test pass với mock repository

---

## PHẦN 11 — CÁC PITFALL HAY GẶP

| Pitfall | Triệu chứng | Fix |
|---|---|---|
| **Domain entity = TypeORM entity** | Decorator `@Entity` rò sang domain | Tách 2 class + mapper. Không lười. |
| **Service inject `Repository<X>` trực tiếp** | Đặt TypeORM repo vào `application/` | Service chỉ inject abstract class (port). Adapter ở infrastructure. |
| **Use case nuốt nhiều concern** | Service 500 dòng | Tách: 1 use case = 1 user goal. Nếu cần dùng nhiều use cases → orchestrator use case gọi sub-use cases. |
| **Import cross-module entity** | `import { UserOrmEntity } from '../../identity/...'` | Cấm. Module chỉ import từ `exports` của module kia (use case). |
| **Circular dependency** | NestJS crash khi boot | Dùng `forwardRef()` hoặc tách bounded context lại |
| **Abstract class without `abstract` keyword** | DI inject `undefined` | `export abstract class FooPort {}` — keyword `abstract` quan trọng |
| **Quên register adapter trong module providers** | `Cannot resolve dependencies of FooService` | Mỗi port phải có `{ provide: PortClass, useClass: AdapterClass }` |
| **Đặt prompt LLM thẳng trong use case** | Use case nhiễm "LLM concern" | Prompt thuộc adapter (`infrastructure/external/openai-*.adapter.ts`). Port chỉ định "tag errors" không định "dùng prompt gì". |

---

## KẾT LUẬN NHANH

Hexagonal cho dự án này **đáng** vì 5 lý do cụ thể:

1. **Đổi vendor LLM dễ**: OpenAI hôm nay, Claude tuần sau, Gemini tháng sau → đổi 1 dòng module.
2. **Test pure logic không tốn API bill**: unit test 1.000 lần không tốn $1.
3. **Khi pivot pricing/feature flag**, billing module isolated không kéo bug sang core.
4. **Frontend Next.js + Backend NestJS tách rời**: scale độc lập, hire dev mới chỉ vào 1 phần.
5. **CodeBase dài hạn**: 6 tháng nữa quay lại không hiểu code mình viết — hexagonal forced structure giúp đỡ đau não.

Trade-off rõ: **+30% boilerplate, +2 tuần roadmap**. Solo dev chấp nhận nếu xác định build sản phẩm 12+ tháng.

---

*Tiếp theo bạn cần: **(a)** Sample full code 1 module hoàn chỉnh (zip), **(b)** Seed prompts cho 50 error taxonomy, **(c)** Docker Compose local dev setup, hay **(d)** GitHub Actions CI?*