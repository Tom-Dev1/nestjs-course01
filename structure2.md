# AI English Coach — Hexagonal Architecture đầy đủ + TypeORM
## Vừa code vừa học các pattern backend nâng cao

*Build template: module `error-journal` với DDD Tactical Patterns, CQRS-lite, Domain Events, Outbox, Unit of Work*

---

## MỤC LỤC

1. **Pattern Catalog** — lý thuyết ngắn để đọc code
2. **Cấu trúc dự án** — folder layout đầy đủ
3. **Module `error-journal` hoàn chỉnh** — từng file kèm giải thích pattern
4. **Cross-cutting concerns** — transaction, event bus, outbox
5. **Testing pyramid** — unit / use case / integration / E2E
6. **Cheatsheet & pitfall**

---

## 1. PATTERN CATALOG

Phần này tóm tắt các pattern bạn sẽ thấy trong code. Đọc lướt 1 lần để hiểu ngữ cảnh, lúc code sẽ thấy chúng "click".

### 1.1 DDD Tactical Patterns (Eric Evans, Vaughn Vernon)

| Pattern | Ý nghĩa | Khi dùng |
|---|---|---|
| **Value Object** | Class **immutable**, **equality by value** (2 VO bằng nhau ⇔ mọi field bằng nhau). Không có ID. | Mọi concept không phải thực thể: `CefrLevel`, `FsrsState`, `ErrorContext`, `Money`, `EmailAddress` |
| **Entity** | Có **identity** (id) tồn tại qua thời gian. So sánh bằng id, không phải field. | `ErrorOccurrence`, `User`, `Submission` |
| **Aggregate Root** | Entity gốc của một **cluster** entity/VO được transaction xử lý như 1 unit. Bên ngoài chỉ tương tác qua root, không sờ entity con trực tiếp. | `UserError` là root, các `ErrorOccurrence` con thuộc về nó |
| **Domain Event** | Sự kiện business "đã xảy ra" trong domain. Past tense (`UserErrorMastered`, `SubmissionTagged`). | Khi 1 aggregate thay đổi state quan trọng cần module khác biết |
| **Domain Service** | Logic không thuộc về entity hay VO nào, nhưng vẫn là pure domain. Stateless. | `FsrsScheduler.computeNextDue(...)` — tính toán không thuộc về 1 aggregate cụ thể |
| **Repository** | Collection-like interface lưu/lấy aggregate root. Bên ngoài như đang làm việc với in-memory collection. | `UserErrorRepository.findByUserAndTaxonomy(...)` |
| **Specification** | Encapsulate query rule thành class có thể test/compose. | `UserErrorsDueForReviewSpec`, `FrequentlyMissedSpec` |
| **Factory** | Tạo aggregate phức tạp (đảm bảo invariant từ phút đầu). | `UserError.createNew(...)` static method |

### 1.2 Hexagonal Patterns

| Pattern | Ý nghĩa |
|---|---|
| **Inbound Port** | Interface domain expose ra cho controller/job/CLI gọi. Là "API của ứng dụng". |
| **Outbound Port** | Interface domain cần (DB, LLM, email…). Adapter cụ thể impl. |
| **Adapter** | Code dịch giữa external tech và port. Có **Inbound Adapter** (Controller, BullMQ processor) và **Outbound Adapter** (TypeORM Repository, OpenAI client). |
| **Use Case / Application Service** | Class orchestrate domain để hoàn thành 1 user goal. 1 use case = 1 action. |

### 1.3 Cross-cutting Patterns

| Pattern | Ý nghĩa |
|---|---|
| **Unit of Work** | Đảm bảo nhóm operation chạy trong 1 transaction. TypeORM dùng `DataSource.transaction()` hoặc `typeorm-transactional` lib với AsyncLocalStorage. |
| **Outbox Pattern** | Lưu domain event vào table `outbox` cùng transaction nghiệp vụ → background worker publish ra ngoài. Tránh dual-write problem. |
| **Anti-Corruption Layer (ACL)** | Adapter dịch model external (OpenAI JSON, Stripe webhook) sang model nội bộ. Bảo vệ domain khỏi shape của vendor. |
| **CQRS-lite** | Tách Command (ghi, qua domain model) và Query (đọc, có thể bypass domain dùng SQL trực tiếp cho tốc độ). Không full CQRS với DB tách riêng. |
| **Result Type / Either** | Trả về `Result<Ok, Err>` thay vì throw, giúp error handling explicit. |

---

## 2. CẤU TRÚC DỰ ÁN

```
apps/api/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── config/
│   │   ├── database.config.ts
│   │   ├── auth.config.ts
│   │   └── env.validation.ts
│   │
│   ├── shared/
│   │   ├── domain/
│   │   │   ├── aggregate-root.base.ts        # base class với event tracking
│   │   │   ├── entity.base.ts
│   │   │   ├── value-object.base.ts
│   │   │   ├── domain-event.base.ts
│   │   │   ├── result.ts                     # Result<T, E> type
│   │   │   └── specification.base.ts
│   │   ├── application/
│   │   │   ├── ports/
│   │   │   │   ├── event-bus.port.ts
│   │   │   │   ├── clock.port.ts             # for testability
│   │   │   │   └── id-generator.port.ts
│   │   │   └── unit-of-work.ts
│   │   ├── infrastructure/
│   │   │   ├── persistence/
│   │   │   │   ├── outbox.orm-entity.ts
│   │   │   │   ├── outbox-publisher.processor.ts
│   │   │   │   └── transactional-context.ts
│   │   │   ├── event-bus/
│   │   │   │   └── in-memory-event-bus.adapter.ts
│   │   │   ├── clock/
│   │   │   │   └── system-clock.adapter.ts
│   │   │   └── auth/
│   │   │       └── clerk-auth.guard.ts
│   │   └── presentation/
│   │       └── exception-filter.ts
│   │
│   └── modules/
│       └── error-journal/                    # ⭐ MODULE MẪU ĐẦY ĐỦ
│           ├── domain/
│           │   ├── value-objects/
│           │   │   ├── error-source.vo.ts
│           │   │   ├── mastery-level.vo.ts
│           │   │   ├── fsrs-state.vo.ts
│           │   │   ├── error-context.vo.ts
│           │   │   └── confidence-score.vo.ts
│           │   ├── entities/
│           │   │   └── error-occurrence.entity.ts
│           │   ├── aggregates/
│           │   │   └── user-error.aggregate.ts
│           │   ├── events/
│           │   │   ├── user-error-created.event.ts
│           │   │   ├── user-error-reoccurred.event.ts
│           │   │   └── user-error-mastered.event.ts
│           │   ├── services/
│           │   │   └── fsrs-scheduler.domain-service.ts
│           │   ├── specifications/
│           │   │   ├── due-for-review.spec.ts
│           │   │   └── frequently-missed.spec.ts
│           │   └── exceptions/
│           │       ├── taxonomy-not-found.exception.ts
│           │       └── invalid-review-rating.exception.ts
│           │
│           ├── application/
│           │   ├── ports/
│           │   │   ├── inbound/
│           │   │   │   ├── tag-errors-from-submission.use-case.ts
│           │   │   │   ├── apply-review-result.use-case.ts
│           │   │   │   └── list-user-errors.query.ts
│           │   │   └── outbound/
│           │   │       ├── user-error.repository.ts
│           │   │       ├── error-taxonomy.repository.ts
│           │   │       ├── error-occurrence.repository.ts
│           │   │       ├── llm-tagging.port.ts
│           │   │       └── error-journal-read.port.ts
│           │   ├── commands/
│           │   │   ├── tag-errors-from-submission.command.ts
│           │   │   └── apply-review-result.command.ts
│           │   ├── queries/
│           │   │   └── list-user-errors.query.ts
│           │   ├── use-cases/
│           │   │   ├── tag-errors-from-submission.service.ts
│           │   │   └── apply-review-result.service.ts
│           │   ├── query-handlers/
│           │   │   └── list-user-errors.handler.ts
│           │   ├── event-handlers/
│           │   │   └── on-user-error-mastered.handler.ts
│           │   └── dto/
│           │       ├── tagged-error.dto.ts
│           │       └── user-error-summary.dto.ts
│           │
│           ├── infrastructure/
│           │   ├── persistence/
│           │   │   └── typeorm/
│           │   │       ├── orm-entities/
│           │   │       │   ├── user-error.orm-entity.ts
│           │   │       │   ├── error-occurrence.orm-entity.ts
│           │   │       │   └── error-taxonomy.orm-entity.ts
│           │   │       ├── mappers/
│           │   │       │   ├── user-error.mapper.ts
│           │   │       │   └── error-occurrence.mapper.ts
│           │   │       ├── repositories/
│           │   │       │   ├── user-error.typeorm.repository.ts
│           │   │       │   ├── error-taxonomy.typeorm.repository.ts
│           │   │       │   └── error-journal-read.typeorm.adapter.ts
│           │   │       └── migrations/
│           │   │           └── 1715600000-create-error-journal.ts
│           │   └── external/
│           │       ├── openai-llm-tagging.adapter.ts
│           │       └── prompts/
│           │           └── error-tagging.prompt.ts
│           │
│           ├── presentation/
│           │   ├── controllers/
│           │   │   └── error-journal.controller.ts
│           │   ├── dto/
│           │   │   ├── list-user-errors.request.dto.ts
│           │   │   └── user-error.response.dto.ts
│           │   └── mappers/
│           │       └── user-error.http.mapper.ts
│           │
│           └── error-journal.module.ts
│
└── test/
    ├── unit/                                # pure domain tests
    ├── integration/                         # use case + repository tests
    └── e2e/                                 # full HTTP tests
```

### Quy tắc imports nghiêm ngặt

```
domain/             → CHỈ import từ shared/domain và domain/ nội bộ
application/        → CHỈ import từ domain/, application/ nội bộ, shared/
infrastructure/     → import được tất cả (vì là adapter)
presentation/       → import application/ports/inbound, shared/
```

**Enforce với ESLint** (`.eslintrc`):

```json
{
  "rules": {
    "no-restricted-imports": ["error", {
      "patterns": [{
        "group": ["**/infrastructure/*", "@nestjs/*", "typeorm"],
        "message": "Domain must not depend on infrastructure or frameworks"
      }]
    }]
  },
  "overrides": [{
    "files": ["src/modules/*/domain/**/*.ts"],
    "rules": {
      "no-restricted-imports": ["error", { "patterns": ["**/*"] }]
    }
  }]
}
```

---

## 3. MODULE `error-journal` ĐẦY ĐỦ

Mình sẽ build module này từ trong ra ngoài: domain → application → infrastructure → presentation. Đây là dependency direction của hexagonal: ngoài phụ thuộc trong, không ngược lại.

### 3.1 SHARED — Base classes

Trước khi build domain, cần base class chung cho mọi module.

**`shared/domain/value-object.base.ts`**

```typescript
/**
 * PATTERN: Value Object
 *
 * VO định nghĩa bằng *giá trị*, không phải identity.
 * - Immutable: không có setter, mọi field readonly
 * - Equality by value: 2 VO equal ⇔ tất cả field equal
 * - Self-validating: constructor throw nếu invariant vi phạm
 *
 * Khi nào dùng VO thay vì primitive?
 * - Khi cần validation logic (CefrLevel chỉ nhận A1..C2, không phải string tùy ý)
 * - Khi muốn method tiện ích trên giá trị (cefr.isHigherThan(other))
 * - Khi type primitive không đủ diễn đạt domain (string `userId` rất khác string `errorCode`)
 */
export abstract class ValueObject<T extends Record<string, unknown>> {
  protected readonly props: T;

  protected constructor(props: T) {
    this.props = Object.freeze(props);
  }

  public equals(other?: ValueObject<T>): boolean {
    if (!other) return false;
    return JSON.stringify(this.props) === JSON.stringify(other.props);
  }
}
```

**`shared/domain/entity.base.ts`**

```typescript
/**
 * PATTERN: Entity
 *
 * Entity có identity (id) — 2 entity equal ⇔ id bằng nhau, KHÔNG quan trọng các field khác.
 * Ngược với VO: VO equality by value, Entity equality by id.
 */
export abstract class Entity<TId> {
  protected readonly _id: TId;

  protected constructor(id: TId) {
    this._id = id;
  }

  public get id(): TId {
    return this._id;
  }

  public equals(other?: Entity<TId>): boolean {
    if (!other) return false;
    if (this === other) return true;
    return this._id === other._id;
  }
}
```

**`shared/domain/domain-event.base.ts`**

```typescript
/**
 * PATTERN: Domain Event
 *
 * Sự kiện business đã xảy ra. Past tense.
 * Bất kỳ aggregate nào thay đổi state quan trọng → publish event.
 * Modules khác listen → react mà KHÔNG cần aggregate biết về listener.
 *
 * Quy tắc tên: <Aggregate><PastTenseVerb>Event
 * - UserErrorCreatedEvent ✓
 * - UserErrorMasteredEvent ✓
 * - CreateUserErrorEvent ✗ (đây là Command, không phải Event)
 */
export abstract class DomainEvent {
  public readonly occurredAt: Date;
  public readonly eventId: string;

  protected constructor(public readonly aggregateId: string) {
    this.occurredAt = new Date();
    this.eventId = crypto.randomUUID();
  }

  /** Tên event, dùng cho serialization/routing */
  public abstract eventName(): string;
}
```

**`shared/domain/aggregate-root.base.ts`**

```typescript
import { Entity } from './entity.base';
import { DomainEvent } from './domain-event.base';

/**
 * PATTERN: Aggregate Root
 *
 * Aggregate là *cluster* các entity/VO mà business logic xử lý như 1 unit.
 * Aggregate Root là entity "cổng" — bên ngoài chỉ tương tác qua root.
 *
 * Quy tắc:
 * 1. Mọi reference từ ngoài vào aggregate → trỏ vào ROOT.
 * 2. Mọi mutation entity con phải qua method của root (root đảm bảo invariant).
 * 3. Aggregate là *transaction boundary* — save 1 aggregate = 1 transaction.
 * 4. Cross-aggregate communication qua Domain Event (eventually consistent).
 *
 * Ví dụ: UserError aggregate gồm:
 *  - UserError (root) — entity chính
 *  - ErrorOccurrence[] — entity con
 *  - FsrsState, MasteryLevel — value objects
 *
 * Bên ngoài KHÔNG được `errorOccurrence.delete()` trực tiếp.
 * Phải gọi `userError.removeOccurrence(occurrenceId)`.
 */
export abstract class AggregateRoot<TId> extends Entity<TId> {
  private _domainEvents: DomainEvent[] = [];

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  public pullDomainEvents(): DomainEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents = [];
    return events;
  }

  public get domainEvents(): readonly DomainEvent[] {
    return this._domainEvents;
  }
}
```

**`shared/domain/result.ts`**

```typescript
/**
 * PATTERN: Result type (Either pattern, functional error handling)
 *
 * Tại sao không throw?
 * - Throw làm signature method nói dối: `tagErrors(): Promise<TaggedError[]>` không cho biết có thể fail.
 * - Result<T, E> ép caller xử lý error rõ ràng.
 * - Dễ test (chỉ check return value, không try/catch).
 *
 * Dùng cho: business errors có khả năng xảy ra (validation, business rule).
 * Vẫn throw cho: bug, infrastructure failure không xử lý được (DB down).
 */
export type Result<T, E = Error> =
  | { isOk: true; value: T }
  | { isOk: false; error: E };

export const Ok = <T>(value: T): Result<T, never> => ({ isOk: true, value });
export const Err = <E>(error: E): Result<never, E> => ({ isOk: false, error });
```

**`shared/domain/specification.base.ts`**

```typescript
/**
 * PATTERN: Specification
 *
 * Encapsulate query rule thành 1 class có thể test, compose, đặt tên.
 *
 * Tại sao không viết thẳng `where: { dueAt: LessThan(now) }` trong repository?
 * - Rule này có thể dùng nhiều chỗ (use case A, B, query handler C).
 * - Rule có business meaning, đặt tên rõ "DueForReview".
 * - Test isolated.
 *
 * Spec ở DOMAIN layer (pure rule), repository ở INFRASTRUCTURE dịch sang SQL.
 */
export abstract class Specification<T> {
  abstract isSatisfiedBy(candidate: T): boolean;

  and(other: Specification<T>): Specification<T> {
    return new AndSpec<T>(this, other);
  }

  or(other: Specification<T>): Specification<T> {
    return new OrSpec<T>(this, other);
  }
}

class AndSpec<T> extends Specification<T> {
  constructor(private a: Specification<T>, private b: Specification<T>) { super(); }
  isSatisfiedBy(c: T): boolean { return this.a.isSatisfiedBy(c) && this.b.isSatisfiedBy(c); }
}

class OrSpec<T> extends Specification<T> {
  constructor(private a: Specification<T>, private b: Specification<T>) { super(); }
  isSatisfiedBy(c: T): boolean { return this.a.isSatisfiedBy(c) || this.b.isSatisfiedBy(c); }
}
```

**`shared/application/ports/clock.port.ts`**

```typescript
/**
 * PATTERN: Time as Dependency
 *
 * `new Date()` rải khắp code = không test được time-dependent logic.
 * Inject ClockPort → trong test, mock trả về date cố định.
 *
 * Đây là application port (không phải domain) vì là technical concern.
 */
export abstract class ClockPort {
  abstract now(): Date;
}
```

**`shared/infrastructure/clock/system-clock.adapter.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../application/ports/clock.port';

@Injectable()
export class SystemClockAdapter extends ClockPort {
  now(): Date {
    return new Date();
  }
}
```

---

### 3.2 DOMAIN LAYER

#### Value Objects

**`domain/value-objects/mastery-level.vo.ts`**

```typescript
import { ValueObject } from '../../../../shared/domain/value-object.base';

/**
 * PATTERN: Enum-like Value Object
 *
 * Thay vì `string` mastery, dùng VO có:
 * - Validation (chỉ 4 giá trị hợp lệ)
 * - Behavior (canBeDemoted, isFinal)
 * - Self-documenting type
 */
export type MasteryLevelValue = 'unseen' | 'learning' | 'reviewing' | 'mastered';

interface MasteryLevelProps {
  value: MasteryLevelValue;
}

export class MasteryLevel extends ValueObject<MasteryLevelProps> {
  private constructor(props: MasteryLevelProps) {
    super(props);
  }

  static create(value: MasteryLevelValue): MasteryLevel {
    return new MasteryLevel({ value });
  }

  static UNSEEN = MasteryLevel.create('unseen');
  static LEARNING = MasteryLevel.create('learning');
  static REVIEWING = MasteryLevel.create('reviewing');
  static MASTERED = MasteryLevel.create('mastered');

  get value(): MasteryLevelValue {
    return this.props.value;
  }

  isMastered(): boolean {
    return this.props.value === 'mastered';
  }

  canBeDemoted(): boolean {
    return this.props.value === 'mastered' || this.props.value === 'reviewing';
  }

  demote(): MasteryLevel {
    return this.props.value === 'mastered' ? MasteryLevel.REVIEWING : MasteryLevel.LEARNING;
  }

  promoteToReviewing(): MasteryLevel {
    return MasteryLevel.REVIEWING;
  }

  promoteToMastered(): MasteryLevel {
    return MasteryLevel.MASTERED;
  }
}
```

**`domain/value-objects/fsrs-state.vo.ts`**

```typescript
import { ValueObject } from '../../../../shared/domain/value-object.base';

/**
 * PATTERN: Compound Value Object
 *
 * FSRS (Free Spaced Repetition Scheduler) state là cụm 5 field luôn đi cùng nhau.
 * Gom thành VO:
 * - Đảm bảo consistency (không thể update stability mà quên difficulty)
 * - Business method (isDue, isInLearningPhase)
 * - Reusable nếu sau này có aggregate khác cần FSRS
 */
interface FsrsStateProps {
  stability: number | null;
  difficulty: number | null;
  dueAt: Date | null;
  reps: number;
  lapses: number;
}

export class FsrsState extends ValueObject<FsrsStateProps> {
  private constructor(props: FsrsStateProps) {
    super(props);
  }

  static initial(dueImmediatelyAt: Date): FsrsState {
    return new FsrsState({
      stability: null,
      difficulty: null,
      dueAt: dueImmediatelyAt,
      reps: 0,
      lapses: 0,
    });
  }

  static restore(props: FsrsStateProps): FsrsState {
    return new FsrsState(props);
  }

  get stability() { return this.props.stability; }
  get difficulty() { return this.props.difficulty; }
  get dueAt() { return this.props.dueAt; }
  get reps() { return this.props.reps; }
  get lapses() { return this.props.lapses; }

  isDueAt(now: Date): boolean {
    return this.props.dueAt !== null && this.props.dueAt <= now;
  }

  isInLearningPhase(): boolean {
    return this.props.reps < 2;
  }

  withReview(params: {
    newStability: number;
    newDifficulty: number;
    nextDueAt: Date;
    wasLapse: boolean;
  }): FsrsState {
    return new FsrsState({
      stability: params.newStability,
      difficulty: params.newDifficulty,
      dueAt: params.nextDueAt,
      reps: this.props.reps + 1,
      lapses: this.props.lapses + (params.wasLapse ? 1 : 0),
    });
  }
}
```

**`domain/value-objects/error-context.vo.ts`**

```typescript
import { ValueObject } from '../../../../shared/domain/value-object.base';

/**
 * Context xung quanh chỗ user mắc lỗi.
 * Immutable — không bao giờ chỉnh sửa, chỉ tạo mới.
 */
interface ErrorContextProps {
  contextBefore: string;
  contextAfter: string;
  positionStart: number;
  positionEnd: number;
}

export class ErrorContext extends ValueObject<ErrorContextProps> {
  private constructor(props: ErrorContextProps) {
    super(props);
    if (props.positionStart < 0 || props.positionEnd <= props.positionStart) {
      throw new Error('Invalid position range in ErrorContext');
    }
  }

  static create(props: ErrorContextProps): ErrorContext {
    return new ErrorContext(props);
  }

  get contextBefore() { return this.props.contextBefore; }
  get contextAfter() { return this.props.contextAfter; }
  get positionStart() { return this.props.positionStart; }
  get positionEnd() { return this.props.positionEnd; }

  get span(): number {
    return this.props.positionEnd - this.props.positionStart;
  }
}
```

**`domain/value-objects/confidence-score.vo.ts`**

```typescript
import { ValueObject } from '../../../../shared/domain/value-object.base';

interface ConfidenceScoreProps { value: number; }

export class ConfidenceScore extends ValueObject<ConfidenceScoreProps> {
  private constructor(props: ConfidenceScoreProps) {
    super(props);
    if (props.value < 0 || props.value > 1) {
      throw new Error(`ConfidenceScore must be 0..1, got ${props.value}`);
    }
  }

  static create(value: number): ConfidenceScore {
    return new ConfidenceScore({ value });
  }

  get value() { return this.props.value; }

  isHighConfidence(): boolean { return this.props.value >= 0.8; }
  isLowConfidence(): boolean { return this.props.value < 0.5; }
}
```

**`domain/value-objects/error-source.vo.ts`**

```typescript
export type ErrorSourceValue = 'writing' | 'speaking' | 'roleplay' | 'exercise';

export class ErrorSource {
  private constructor(public readonly value: ErrorSourceValue) {}

  static WRITING = new ErrorSource('writing');
  static SPEAKING = new ErrorSource('speaking');
  static ROLEPLAY = new ErrorSource('roleplay');
  static EXERCISE = new ErrorSource('exercise');

  static fromString(s: string): ErrorSource {
    switch (s) {
      case 'writing': return ErrorSource.WRITING;
      case 'speaking': return ErrorSource.SPEAKING;
      case 'roleplay': return ErrorSource.ROLEPLAY;
      case 'exercise': return ErrorSource.EXERCISE;
      default: throw new Error(`Unknown ErrorSource: ${s}`);
    }
  }
}
```

#### Entity (con của Aggregate)

**`domain/entities/error-occurrence.entity.ts`**

```typescript
import { Entity } from '../../../../shared/domain/entity.base';
import { ErrorContext } from '../value-objects/error-context.vo';
import { ConfidenceScore } from '../value-objects/confidence-score.vo';
import { ErrorSource } from '../value-objects/error-source.vo';

/**
 * PATTERN: Entity con trong Aggregate
 *
 * ErrorOccurrence là entity (có id) nhưng KHÔNG phải aggregate root.
 * Nó thuộc về UserError aggregate.
 * Bên ngoài KHÔNG được instantiate trực tiếp.
 * Chỉ UserError.recordOccurrence() mới tạo nó.
 */
export class ErrorOccurrence extends Entity<string> {
  private constructor(
    id: string,
    public readonly userErrorId: string,
    public readonly submissionId: string,
    public readonly wrongText: string,
    public readonly correctText: string,
    public readonly context: ErrorContext,
    public readonly aiExplanation: string,
    public readonly source: ErrorSource,
    public readonly confidence: ConfidenceScore,
    public readonly detectedAt: Date,
  ) {
    super(id);
  }

  /** Internal factory — chỉ aggregate root gọi */
  static _create(props: {
    id: string;
    userErrorId: string;
    submissionId: string;
    wrongText: string;
    correctText: string;
    context: ErrorContext;
    aiExplanation: string;
    source: ErrorSource;
    confidence: ConfidenceScore;
    detectedAt: Date;
  }): ErrorOccurrence {
    return new ErrorOccurrence(
      props.id,
      props.userErrorId,
      props.submissionId,
      props.wrongText,
      props.correctText,
      props.context,
      props.aiExplanation,
      props.source,
      props.confidence,
      props.detectedAt,
    );
  }

  /** Reconstitute from persistence */
  static _restore(props: ConstructorParameters<typeof ErrorOccurrence>): ErrorOccurrence {
    return new ErrorOccurrence(...props);
  }
}
```

#### Domain Events

**`domain/events/user-error-created.event.ts`**

```typescript
import { DomainEvent } from '../../../../shared/domain/domain-event.base';

export class UserErrorCreatedEvent extends DomainEvent {
  constructor(
    public readonly userErrorId: string,
    public readonly userId: string,
    public readonly taxonomyId: string,
    public readonly source: string,
  ) {
    super(userErrorId);
  }

  eventName(): string {
    return 'error-journal.user-error.created';
  }
}
```

**`domain/events/user-error-reoccurred.event.ts`**

```typescript
import { DomainEvent } from '../../../../shared/domain/domain-event.base';

export class UserErrorReoccurredEvent extends DomainEvent {
  constructor(
    public readonly userErrorId: string,
    public readonly userId: string,
    public readonly taxonomyId: string,
    public readonly newOccurrenceCount: number,
    public readonly wasDemoted: boolean,
  ) {
    super(userErrorId);
  }

  eventName(): string {
    return 'error-journal.user-error.reoccurred';
  }
}
```

**`domain/events/user-error-mastered.event.ts`**

```typescript
import { DomainEvent } from '../../../../shared/domain/domain-event.base';

export class UserErrorMasteredEvent extends DomainEvent {
  constructor(
    public readonly userErrorId: string,
    public readonly userId: string,
    public readonly taxonomyId: string,
    public readonly totalReps: number,
  ) {
    super(userErrorId);
  }

  eventName(): string {
    return 'error-journal.user-error.mastered';
  }
}
```

#### Aggregate Root

**`domain/aggregates/user-error.aggregate.ts`** — TRÁI TIM CỦA MODULE

```typescript
import { AggregateRoot } from '../../../../shared/domain/aggregate-root.base';
import { MasteryLevel } from '../value-objects/mastery-level.vo';
import { FsrsState } from '../value-objects/fsrs-state.vo';
import { ErrorContext } from '../value-objects/error-context.vo';
import { ConfidenceScore } from '../value-objects/confidence-score.vo';
import { ErrorSource } from '../value-objects/error-source.vo';
import { ErrorOccurrence } from '../entities/error-occurrence.entity';
import { UserErrorCreatedEvent } from '../events/user-error-created.event';
import { UserErrorReoccurredEvent } from '../events/user-error-reoccurred.event';
import { UserErrorMasteredEvent } from '../events/user-error-mastered.event';

/**
 * PATTERN: Aggregate Root với private setters + domain methods
 *
 * 1. Constructor PRIVATE → buộc đi qua factory `createNew` hoặc `restore`
 * 2. Mọi field private — bên ngoài chỉ đọc qua getter
 * 3. Mutation CHỈ qua domain method (recordOccurrence, applyReview…)
 *    → đảm bảo invariant + emit event
 * 4. Aggregate đảm bảo consistency boundary — save trong 1 transaction
 *
 * Đối lập với "anemic domain model" (Martin Fowler): entity chỉ có
 * setter/getter, logic nằm hết trong service. Đây gọi là "rich domain model".
 */
export class UserError extends AggregateRoot<string> {
  private constructor(
    id: string,
    private readonly _userId: string,
    private readonly _taxonomyId: string,
    private _occurrenceCount: number,
    private readonly _firstSeenAt: Date,
    private _lastSeenAt: Date,
    private _lastReviewedAt: Date | null,
    private _masteryLevel: MasteryLevel,
    private _fsrsState: FsrsState,
    private _occurrences: ErrorOccurrence[],
  ) {
    super(id);
  }

  // ============ FACTORY METHODS ============

  /**
   * Tạo aggregate mới khi user mắc lỗi lần đầu.
   * Emit UserErrorCreatedEvent → infrastructure pull qua pullDomainEvents() khi save.
   */
  static createNew(props: {
    id: string;
    userId: string;
    taxonomyId: string;
    detectedAt: Date;
    firstOccurrence: {
      occurrenceId: string;
      submissionId: string;
      wrongText: string;
      correctText: string;
      context: ErrorContext;
      aiExplanation: string;
      source: ErrorSource;
      confidence: ConfidenceScore;
    };
  }): UserError {
    const aggregate = new UserError(
      props.id,
      props.userId,
      props.taxonomyId,
      0,
      props.detectedAt,
      props.detectedAt,
      null,
      MasteryLevel.LEARNING,
      FsrsState.initial(props.detectedAt),
      [],
    );

    aggregate._addOccurrence({
      id: props.firstOccurrence.occurrenceId,
      submissionId: props.firstOccurrence.submissionId,
      wrongText: props.firstOccurrence.wrongText,
      correctText: props.firstOccurrence.correctText,
      context: props.firstOccurrence.context,
      aiExplanation: props.firstOccurrence.aiExplanation,
      source: props.firstOccurrence.source,
      confidence: props.firstOccurrence.confidence,
      detectedAt: props.detectedAt,
    });

    aggregate.addDomainEvent(
      new UserErrorCreatedEvent(
        props.id,
        props.userId,
        props.taxonomyId,
        props.firstOccurrence.source.value,
      ),
    );

    return aggregate;
  }

  /**
   * Khôi phục aggregate từ persistence.
   * KHÔNG emit event (đã xảy ra rồi).
   */
  static restore(props: {
    id: string;
    userId: string;
    taxonomyId: string;
    occurrenceCount: number;
    firstSeenAt: Date;
    lastSeenAt: Date;
    lastReviewedAt: Date | null;
    masteryLevel: MasteryLevel;
    fsrsState: FsrsState;
    occurrences: ErrorOccurrence[];
  }): UserError {
    return new UserError(
      props.id,
      props.userId,
      props.taxonomyId,
      props.occurrenceCount,
      props.firstSeenAt,
      props.lastSeenAt,
      props.lastReviewedAt,
      props.masteryLevel,
      props.fsrsState,
      props.occurrences,
    );
  }

  // ============ DOMAIN METHODS (business operations) ============

  /**
   * Khi user mắc lại lỗi này.
   * - Tăng count
   * - Update lastSeenAt
   * - Nếu đang mastered → demote về reviewing + tăng lapses
   * - Tạo ErrorOccurrence mới
   * - Emit Reoccurred event
   */
  recordReoccurrence(props: {
    occurrenceId: string;
    submissionId: string;
    wrongText: string;
    correctText: string;
    context: ErrorContext;
    aiExplanation: string;
    source: ErrorSource;
    confidence: ConfidenceScore;
    detectedAt: Date;
  }): void {
    this._lastSeenAt = props.detectedAt;
    let wasDemoted = false;

    if (this._masteryLevel.canBeDemoted()) {
      this._masteryLevel = this._masteryLevel.demote();
      wasDemoted = true;
    }

    this._addOccurrence({
      id: props.occurrenceId,
      submissionId: props.submissionId,
      wrongText: props.wrongText,
      correctText: props.correctText,
      context: props.context,
      aiExplanation: props.aiExplanation,
      source: props.source,
      confidence: props.confidence,
      detectedAt: props.detectedAt,
    });

    this.addDomainEvent(
      new UserErrorReoccurredEvent(
        this.id,
        this._userId,
        this._taxonomyId,
        this._occurrenceCount,
        wasDemoted,
      ),
    );
  }

  /**
   * User vừa ôn lại lỗi này. Áp dụng kết quả FSRS.
   * Promote lên mastered nếu đủ điều kiện.
   */
  applyReviewResult(props: {
    newStability: number;
    newDifficulty: number;
    nextDueAt: Date;
    wasLapse: boolean;
    reviewedAt: Date;
  }): void {
    this._fsrsState = this._fsrsState.withReview({
      newStability: props.newStability,
      newDifficulty: props.newDifficulty,
      nextDueAt: props.nextDueAt,
      wasLapse: props.wasLapse,
    });
    this._lastReviewedAt = props.reviewedAt;

    // Business rule: mastered khi reps ≥ 5 AND stability > 21 days
    const shouldMaster =
      this._fsrsState.reps >= 5 &&
      props.newStability > 21 &&
      !this._masteryLevel.isMastered();

    if (shouldMaster) {
      this._masteryLevel = this._masteryLevel.promoteToMastered();
      this.addDomainEvent(
        new UserErrorMasteredEvent(this.id, this._userId, this._taxonomyId, this._fsrsState.reps),
      );
    } else if (this._fsrsState.reps > 0 && !this._masteryLevel.isMastered()) {
      this._masteryLevel = this._masteryLevel.promoteToReviewing();
    }
  }

  private _addOccurrence(props: Parameters<typeof ErrorOccurrence._create>[0]): void {
    const occurrence = ErrorOccurrence._create({
      ...props,
      userErrorId: this.id,
    });
    this._occurrences.push(occurrence);
    this._occurrenceCount += 1;
  }

  // ============ GETTERS (read-only access) ============

  get userId() { return this._userId; }
  get taxonomyId() { return this._taxonomyId; }
  get occurrenceCount() { return this._occurrenceCount; }
  get firstSeenAt() { return this._firstSeenAt; }
  get lastSeenAt() { return this._lastSeenAt; }
  get lastReviewedAt() { return this._lastReviewedAt; }
  get masteryLevel() { return this._masteryLevel; }
  get fsrsState() { return this._fsrsState; }
  get occurrences(): readonly ErrorOccurrence[] { return this._occurrences; }
}
```

> **Pattern ghi nhớ**: aggregate giàu logic (rich domain), private setter, factory method, event-emitting. Đây là điều **anemic model** (chỉ getter/setter, logic nằm service) không làm được — và là bản chất DDD.

#### Domain Service

**`domain/services/fsrs-scheduler.domain-service.ts`**

```typescript
import { FsrsState } from '../value-objects/fsrs-state.vo';

/**
 * PATTERN: Domain Service
 *
 * Logic không thuộc về 1 entity/VO cụ thể, nhưng vẫn là pure domain.
 * Stateless — chỉ là function tổ chức trong class để inject được.
 *
 * Tại sao không method trên FsrsState?
 * - FsrsState chỉ biết state hiện tại của 1 card. Logic tính next due
 *   cần thuật toán FSRS (5–10 dòng math) — không thuộc về 1 VO.
 * - Có thể dùng cho nhiều aggregate (UserError, ReviewCard…).
 */
export class FsrsScheduler {
  /** Tham số FSRS chuẩn — có thể tune từ config */
  private static readonly W = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94];

  static schedule(input: {
    currentState: FsrsState;
    rating: 'again' | 'hard' | 'good' | 'easy';
    reviewedAt: Date;
  }): {
    newStability: number;
    newDifficulty: number;
    nextDueAt: Date;
    wasLapse: boolean;
  } {
    // Simplified FSRS — production dùng `ts-fsrs` lib
    const ratingValue = { again: 1, hard: 2, good: 3, easy: 4 }[input.rating];
    const wasLapse = input.rating === 'again';

    const newStability = input.currentState.stability
      ? input.currentState.stability * (1 + ratingValue * 0.4)
      : ratingValue * 0.8;

    const newDifficulty = input.currentState.difficulty
      ? Math.max(1, input.currentState.difficulty - (ratingValue - 3) * 0.15)
      : 5;

    const intervalDays = Math.ceil(newStability);
    const nextDueAt = new Date(input.reviewedAt);
    nextDueAt.setDate(nextDueAt.getDate() + intervalDays);

    return { newStability, newDifficulty, nextDueAt, wasLapse };
  }
}
```

#### Specifications

**`domain/specifications/due-for-review.spec.ts`**

```typescript
import { Specification } from '../../../../shared/domain/specification.base';
import { UserError } from '../aggregates/user-error.aggregate';

export class DueForReviewSpec extends Specification<UserError> {
  constructor(private readonly now: Date) { super(); }

  isSatisfiedBy(ue: UserError): boolean {
    if (ue.masteryLevel.isMastered()) return false;
    return ue.fsrsState.isDueAt(this.now);
  }
}
```

**`domain/specifications/frequently-missed.spec.ts`**

```typescript
import { Specification } from '../../../../shared/domain/specification.base';
import { UserError } from '../aggregates/user-error.aggregate';

export class FrequentlyMissedSpec extends Specification<UserError> {
  constructor(private readonly threshold: number = 3) { super(); }

  isSatisfiedBy(ue: UserError): boolean {
    return ue.occurrenceCount >= this.threshold;
  }
}
```

---

### 3.3 APPLICATION LAYER

#### Outbound Ports

**`application/ports/outbound/user-error.repository.ts`**

```typescript
import { UserError } from '../../../domain/aggregates/user-error.aggregate';
import { Specification } from '../../../../../shared/domain/specification.base';

/**
 * PATTERN: Repository (DDD)
 *
 * Repository = "in-memory collection" cho aggregate root.
 * Method nghe như collection: findBy, save, remove.
 * KHÔNG có: createTable, updateColumn, runSQL.
 *
 * Tại sao abstract class? → DI token (interface bị erase ở compile time).
 */
export abstract class UserErrorRepository {
  abstract findById(id: string): Promise<UserError | null>;

  abstract findByUserAndTaxonomy(
    userId: string,
    taxonomyId: string,
  ): Promise<UserError | null>;

  /**
   * Lấy aggregates thoả Specification.
   * Adapter dịch spec → SQL where clause hoặc filter in-memory.
   */
  abstract findMatching(
    userId: string,
    spec: Specification<UserError>,
    options?: { limit?: number; offset?: number },
  ): Promise<UserError[]>;

  /**
   * Save = insert nếu mới, update nếu đã có.
   * Aggregate là transaction boundary — 1 save = 1 transaction tự nhiên.
   */
  abstract save(userError: UserError): Promise<void>;
}
```

**`application/ports/outbound/error-taxonomy.repository.ts`**

```typescript
export interface ErrorTaxonomyReadModel {
  id: string;
  code: string;
  categoryCode: string;
  nameVi: string;
  shortExplanationVi: string;
  difficulty: string;
}

export abstract class ErrorTaxonomyRepository {
  abstract findByCode(code: string): Promise<ErrorTaxonomyReadModel | null>;
  abstract findManyByCodes(codes: string[]): Promise<ErrorTaxonomyReadModel[]>;
}
```

**`application/ports/outbound/llm-tagging.port.ts`**

```typescript
/**
 * PATTERN: Anti-Corruption Layer (port side)
 *
 * Port nói ngôn ngữ DOMAIN: "tag errors in text".
 * KHÔNG nói "call OpenAI" hay "prompt".
 * Adapter (infrastructure) dịch sang OpenAI/Anthropic call.
 */
export interface RawTaggedError {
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
  }): Promise<RawTaggedError[]>;
}
```

#### Inbound Ports + Commands

**`application/commands/tag-errors-from-submission.command.ts`**

```typescript
/**
 * PATTERN: Command (CQRS)
 *
 * Command = ý định ghi/mutate state. Là DTO data-only.
 * Tên động từ-mệnh lệnh: TagErrors, ApplyReviewResult.
 * Đối lập Query (đọc).
 *
 * Lưu ý: command KHÔNG = HTTP DTO. HTTP DTO ở presentation, dùng class-validator.
 * Command là input của application layer, đã sạch & valid.
 */
export class TagErrorsFromSubmissionCommand {
  constructor(
    public readonly submissionId: string,
    public readonly userId: string,
    public readonly text: string,
    public readonly userCefrLevel: string,
    public readonly submissionType: 'writing' | 'speaking_transcript',
  ) {}
}
```

**`application/ports/inbound/tag-errors-from-submission.use-case.ts`**

```typescript
import { Result } from '../../../../../shared/domain/result';
import { TagErrorsFromSubmissionCommand } from '../../commands/tag-errors-from-submission.command';

export interface TagErrorsResult {
  totalTagged: number;
  newUserErrorIds: string[];
  reoccurredUserErrorIds: string[];
}

export type TagErrorsError =
  | { type: 'invalid_input'; message: string }
  | { type: 'llm_unavailable' };

export abstract class TagErrorsFromSubmissionUseCase {
  abstract execute(
    command: TagErrorsFromSubmissionCommand,
  ): Promise<Result<TagErrorsResult, TagErrorsError>>;
}
```

#### Use Case Implementation

**`application/use-cases/tag-errors-from-submission.service.ts`**

```typescript
import { Injectable, Inject } from '@nestjs/common';
import { Transactional } from 'typeorm-transactional';
import { randomUUID } from 'crypto';

import { UserError } from '../../domain/aggregates/user-error.aggregate';
import { ErrorContext } from '../../domain/value-objects/error-context.vo';
import { ConfidenceScore } from '../../domain/value-objects/confidence-score.vo';
import { ErrorSource } from '../../domain/value-objects/error-source.vo';

import { UserErrorRepository } from '../ports/outbound/user-error.repository';
import { ErrorTaxonomyRepository } from '../ports/outbound/error-taxonomy.repository';
import { LlmTaggingPort } from '../ports/outbound/llm-tagging.port';

import { TagErrorsFromSubmissionCommand } from '../commands/tag-errors-from-submission.command';
import {
  TagErrorsFromSubmissionUseCase,
  TagErrorsResult,
  TagErrorsError,
} from '../ports/inbound/tag-errors-from-submission.use-case';

import { Ok, Err, Result } from '../../../../shared/domain/result';
import { ClockPort } from '../../../../shared/application/ports/clock.port';
import { EventBusPort } from '../../../../shared/application/ports/event-bus.port';

/**
 * PATTERN: Application Service / Use Case
 *
 * Trách nhiệm:
 *  1. Validate input (đã ở Command, ở đây check biz preconditions)
 *  2. Load aggregates qua repository
 *  3. Gọi method domain (logic ở aggregate, không phải ở đây)
 *  4. Save aggregate
 *  5. Publish domain events
 *
 * Use case PURE — KHÔNG import TypeORM/HTTP/queue.
 * Mọi external qua port.
 *
 * PATTERN: @Transactional
 * Bọc method trong transaction TypeORM. Lib `typeorm-transactional` dùng
 * AsyncLocalStorage để propagate transaction context xuống repository
 * mà không phải pass `manager` thủ công.
 */
@Injectable()
export class TagErrorsFromSubmissionService implements TagErrorsFromSubmissionUseCase {
  constructor(
    private readonly userErrorRepo: UserErrorRepository,
    private readonly taxonomyRepo: ErrorTaxonomyRepository,
    private readonly llm: LlmTaggingPort,
    private readonly clock: ClockPort,
    @Inject(EventBusPort) private readonly eventBus: EventBusPort,
  ) {}

  @Transactional()
  async execute(
    command: TagErrorsFromSubmissionCommand,
  ): Promise<Result<TagErrorsResult, TagErrorsError>> {
    if (command.text.trim().length === 0) {
      return Err({ type: 'invalid_input', message: 'Text is empty' });
    }

    // 1. Call LLM (anti-corruption layer dịch sang RawTaggedError)
    let tagged;
    try {
      tagged = await this.llm.tagErrorsInText({
        text: command.text,
        userCefrLevel: command.userCefrLevel,
        submissionType: command.submissionType,
      });
    } catch {
      return Err({ type: 'llm_unavailable' });
    }

    const detectedAt = this.clock.now();
    const newIds: string[] = [];
    const reoccurredIds: string[] = [];
    const aggregatesToSave: UserError[] = [];

    // 2. Resolve taxonomies in batch (N+1 prevention)
    const codes = [...new Set(tagged.map((t) => t.taxonomyCode))];
    const taxonomies = await this.taxonomyRepo.findManyByCodes(codes);
    const taxByCode = new Map(taxonomies.map((t) => [t.code, t]));

    // 3. Process each tagged error
    for (const t of tagged) {
      const taxonomy = taxByCode.get(t.taxonomyCode);
      if (!taxonomy) continue;

      const context = ErrorContext.create({
        contextBefore: t.contextBefore,
        contextAfter: t.contextAfter,
        positionStart: t.positionStart,
        positionEnd: t.positionEnd,
      });
      const confidence = ConfidenceScore.create(t.confidence);
      const source = command.submissionType === 'writing'
        ? ErrorSource.WRITING
        : ErrorSource.SPEAKING;

      // 4. Load or create aggregate
      let aggregate = aggregatesToSave.find(
        (a) => a.userId === command.userId && a.taxonomyId === taxonomy.id,
      );

      if (!aggregate) {
        aggregate = await this.userErrorRepo.findByUserAndTaxonomy(
          command.userId,
          taxonomy.id,
        );
      }

      if (!aggregate) {
        // First occurrence → create new aggregate
        aggregate = UserError.createNew({
          id: randomUUID(),
          userId: command.userId,
          taxonomyId: taxonomy.id,
          detectedAt,
          firstOccurrence: {
            occurrenceId: randomUUID(),
            submissionId: command.submissionId,
            wrongText: t.wrongText,
            correctText: t.correctText,
            context,
            aiExplanation: t.explanationVi,
            source,
            confidence,
          },
        });
        newIds.push(aggregate.id);
      } else {
        // Reoccurrence
        aggregate.recordReoccurrence({
          occurrenceId: randomUUID(),
          submissionId: command.submissionId,
          wrongText: t.wrongText,
          correctText: t.correctText,
          context,
          aiExplanation: t.explanationVi,
          source,
          confidence,
          detectedAt,
        });
        reoccurredIds.push(aggregate.id);
      }

      if (!aggregatesToSave.includes(aggregate)) {
        aggregatesToSave.push(aggregate);
      }
    }

    // 5. Save all aggregates (still in same transaction)
    for (const agg of aggregatesToSave) {
      await this.userErrorRepo.save(agg);
    }

    // 6. Collect & dispatch domain events
    // Events đã được aggregate add trong các method recordReoccurrence/createNew.
    // Pull và pass cho event bus. Trong Outbox pattern, event bus sẽ
    // ghi vào outbox table (cùng transaction này) thay vì publish trực tiếp.
    const allEvents = aggregatesToSave.flatMap((a) => a.pullDomainEvents());
    if (allEvents.length > 0) {
      await this.eventBus.publishAll(allEvents);
    }

    return Ok({
      totalTagged: tagged.length,
      newUserErrorIds: newIds,
      reoccurredUserErrorIds: reoccurredIds,
    });
  }
}
```

#### Query Side (CQRS-lite read model)

**`application/ports/outbound/error-journal-read.port.ts`**

```typescript
import { UserErrorSummaryDto } from '../../dto/user-error-summary.dto';

/**
 * PATTERN: CQRS-lite — Read port riêng
 *
 * Write path đi qua aggregate + repository (consistency).
 * Read path bypass domain, query SQL trực tiếp trả DTO denormalized → nhanh hơn 10×.
 *
 * Vẫn là port để có thể đổi backend (đọc từ cache, read replica, materialized view…).
 */
export abstract class ErrorJournalReadPort {
  abstract listUserErrorsSummary(input: {
    userId: string;
    masteryLevel?: string;
    limit: number;
    offset: number;
  }): Promise<UserErrorSummaryDto[]>;

  abstract countUserErrorsByMastery(userId: string): Promise<Record<string, number>>;
}
```

**`application/queries/list-user-errors.query.ts`**

```typescript
export class ListUserErrorsQuery {
  constructor(
    public readonly userId: string,
    public readonly masteryLevel: string | undefined,
    public readonly limit: number,
    public readonly offset: number,
  ) {}
}
```

**`application/query-handlers/list-user-errors.handler.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { ErrorJournalReadPort } from '../ports/outbound/error-journal-read.port';
import { ListUserErrorsQuery } from '../queries/list-user-errors.query';
import { UserErrorSummaryDto } from '../dto/user-error-summary.dto';

/**
 * PATTERN: Query Handler (CQRS read side)
 *
 * Đơn giản — chỉ delegate. Không qua aggregate.
 * Nếu query phức tạp (filter động, sort theo nhiều criteria),
 * có thể thêm logic ở đây nhưng KHÔNG mutate state.
 */
@Injectable()
export class ListUserErrorsHandler {
  constructor(private readonly readPort: ErrorJournalReadPort) {}

  async handle(query: ListUserErrorsQuery): Promise<UserErrorSummaryDto[]> {
    return this.readPort.listUserErrorsSummary({
      userId: query.userId,
      masteryLevel: query.masteryLevel,
      limit: query.limit,
      offset: query.offset,
    });
  }
}
```

#### Application Event Handler

**`application/event-handlers/on-user-error-mastered.handler.ts`**

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserErrorMasteredEvent } from '../../domain/events/user-error-mastered.event';

/**
 * PATTERN: Application Event Handler
 *
 * Listen domain event → trigger side effect.
 * Side effect ở đây vẫn trong module (vd update stat).
 * Cross-module side effect → emit Integration Event (level cao hơn).
 *
 * @OnEvent từ @nestjs/event-emitter — đăng ký listener qua event name.
 * Có thể swap sang BullMQ subscriber khi cần async durability.
 */
@Injectable()
export class OnUserErrorMasteredHandler {
  private readonly logger = new Logger(OnUserErrorMasteredHandler.name);

  @OnEvent('error-journal.user-error.mastered')
  async handle(event: UserErrorMasteredEvent): Promise<void> {
    this.logger.log(
      `User ${event.userId} mastered taxonomy ${event.taxonomyId} after ${event.totalReps} reps`,
    );
    // TODO: gửi notification "Bạn đã master 1 lỗi!"
    // TODO: cập nhật stat aggregate ở module khác (qua integration event)
  }
}
```

---

### 3.4 INFRASTRUCTURE LAYER

#### TypeORM ORM Entities

**`infrastructure/persistence/typeorm/orm-entities/user-error.orm-entity.ts`**

```typescript
import {
  Entity,
  PrimaryColumn,
  Column,
  Index,
  Unique,
  OneToMany,
} from 'typeorm';
import { ErrorOccurrenceOrmEntity } from './error-occurrence.orm-entity';

/**
 * PATTERN: Persistence Model (separated from Domain Model)
 *
 * ORM entity SHAPE hợp DB — flat, primitive type, decorator TypeORM.
 * Domain entity SHAPE hợp business — VO, rich method.
 *
 * Khác biệt nhỏ ban đầu, lớn dần khi domain phức tạp.
 * VD: domain UserError có FsrsState VO (5 field), ORM flatten thành 5 column.
 * Domain ErrorContext VO → ORM flatten 4 column (contextBefore, contextAfter...).
 */
@Entity({ name: 'user_errors' })
@Unique(['userId', 'taxonomyId'])
@Index('idx_user_errors_due', ['userId', 'fsrsDueAt'])
@Index('idx_user_errors_mastery', ['userId', 'masteryLevel'])
export class UserErrorOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'taxonomy_id', type: 'uuid' })
  taxonomyId: string;

  @Column({ name: 'occurrence_count', type: 'int', default: 0 })
  occurrenceCount: number;

  @Column({ name: 'first_seen_at', type: 'timestamptz' })
  firstSeenAt: Date;

  @Column({ name: 'last_seen_at', type: 'timestamptz' })
  lastSeenAt: Date;

  @Column({ name: 'last_reviewed_at', type: 'timestamptz', nullable: true })
  lastReviewedAt: Date | null;

  @Column({ name: 'mastery_level', type: 'varchar', length: 20, default: 'learning' })
  masteryLevel: string;

  // FsrsState VO flattened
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

  @OneToMany(() => ErrorOccurrenceOrmEntity, (o) => o.userError, { cascade: ['insert'] })
  occurrences: ErrorOccurrenceOrmEntity[];
}
```

**`infrastructure/persistence/typeorm/orm-entities/error-occurrence.orm-entity.ts`**

```typescript
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { UserErrorOrmEntity } from './user-error.orm-entity';

@Entity({ name: 'error_occurrences' })
@Index('idx_occurrences_user_error', ['userErrorId'])
@Index('idx_occurrences_submission', ['submissionId'])
@Index('idx_occurrences_detected', ['detectedAt'])
export class ErrorOccurrenceOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Column({ name: 'user_error_id', type: 'uuid' })
  userErrorId: string;

  @Column({ name: 'submission_id', type: 'uuid' })
  submissionId: string;

  @Column({ name: 'wrong_text', type: 'text' })
  wrongText: string;

  @Column({ name: 'correct_text', type: 'text' })
  correctText: string;

  // ErrorContext VO flattened
  @Column({ name: 'context_before', type: 'text', default: '' })
  contextBefore: string;

  @Column({ name: 'context_after', type: 'text', default: '' })
  contextAfter: string;

  @Column({ name: 'position_start', type: 'int' })
  positionStart: number;

  @Column({ name: 'position_end', type: 'int' })
  positionEnd: number;

  @Column({ name: 'ai_explanation', type: 'text' })
  aiExplanation: string;

  @Column({ type: 'varchar', length: 20 })
  source: string;

  @Column({ type: 'real' })
  confidence: number;

  @Column({ name: 'detected_at', type: 'timestamptz' })
  detectedAt: Date;

  @ManyToOne(() => UserErrorOrmEntity, (ue) => ue.occurrences)
  @JoinColumn({ name: 'user_error_id' })
  userError: UserErrorOrmEntity;
}
```

#### Mappers

**`infrastructure/persistence/typeorm/mappers/user-error.mapper.ts`**

```typescript
import { UserError } from '../../../../domain/aggregates/user-error.aggregate';
import { ErrorOccurrence } from '../../../../domain/entities/error-occurrence.entity';
import { MasteryLevel, MasteryLevelValue } from '../../../../domain/value-objects/mastery-level.vo';
import { FsrsState } from '../../../../domain/value-objects/fsrs-state.vo';
import { ErrorContext } from '../../../../domain/value-objects/error-context.vo';
import { ConfidenceScore } from '../../../../domain/value-objects/confidence-score.vo';
import { ErrorSource } from '../../../../domain/value-objects/error-source.vo';
import { UserErrorOrmEntity } from '../orm-entities/user-error.orm-entity';
import { ErrorOccurrenceOrmEntity } from '../orm-entities/error-occurrence.orm-entity';

/**
 * PATTERN: Mapper (Data Mapper, Martin Fowler)
 *
 * Tách biệt 2 mô hình: Domain Model ↔ Persistence Model.
 * Mapper là CHỖ DUY NHẤT biết cả hai.
 *
 * Nguyên tắc:
 * - toDomain: từ ORM → reconstitute aggregate qua factory `restore`
 * - toOrm: từ aggregate → ORM entity flat
 * - KHÔNG có logic business ở đây. Chỉ copy + convert.
 */
export class UserErrorMapper {
  static toDomain(orm: UserErrorOrmEntity): UserError {
    const occurrences = (orm.occurrences ?? []).map((o) =>
      ErrorOccurrence._restore([
        o.id,
        o.userErrorId,
        o.submissionId,
        o.wrongText,
        o.correctText,
        ErrorContext.create({
          contextBefore: o.contextBefore,
          contextAfter: o.contextAfter,
          positionStart: o.positionStart,
          positionEnd: o.positionEnd,
        }),
        o.aiExplanation,
        ErrorSource.fromString(o.source),
        ConfidenceScore.create(o.confidence),
        o.detectedAt,
      ]),
    );

    return UserError.restore({
      id: orm.id,
      userId: orm.userId,
      taxonomyId: orm.taxonomyId,
      occurrenceCount: orm.occurrenceCount,
      firstSeenAt: orm.firstSeenAt,
      lastSeenAt: orm.lastSeenAt,
      lastReviewedAt: orm.lastReviewedAt,
      masteryLevel: MasteryLevel.create(orm.masteryLevel as MasteryLevelValue),
      fsrsState: FsrsState.restore({
        stability: orm.fsrsStability,
        difficulty: orm.fsrsDifficulty,
        dueAt: orm.fsrsDueAt,
        reps: orm.fsrsReps,
        lapses: orm.fsrsLapses,
      }),
      occurrences,
    });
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
    orm.masteryLevel = domain.masteryLevel.value;
    orm.fsrsStability = domain.fsrsState.stability;
    orm.fsrsDifficulty = domain.fsrsState.difficulty;
    orm.fsrsDueAt = domain.fsrsState.dueAt;
    orm.fsrsReps = domain.fsrsState.reps;
    orm.fsrsLapses = domain.fsrsState.lapses;

    orm.occurrences = domain.occurrences.map((o) => {
      const oo = new ErrorOccurrenceOrmEntity();
      oo.id = o.id;
      oo.userErrorId = o.userErrorId;
      oo.submissionId = o.submissionId;
      oo.wrongText = o.wrongText;
      oo.correctText = o.correctText;
      oo.contextBefore = o.context.contextBefore;
      oo.contextAfter = o.context.contextAfter;
      oo.positionStart = o.context.positionStart;
      oo.positionEnd = o.context.positionEnd;
      oo.aiExplanation = o.aiExplanation;
      oo.source = o.source.value;
      oo.confidence = o.confidence.value;
      oo.detectedAt = o.detectedAt;
      return oo;
    });

    return orm;
  }
}
```

#### Repository Adapter (outbound)

**`infrastructure/persistence/typeorm/repositories/user-error.typeorm.repository.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';

import { UserError } from '../../../../domain/aggregates/user-error.aggregate';
import { UserErrorRepository } from '../../../../application/ports/outbound/user-error.repository';
import { Specification } from '../../../../../../shared/domain/specification.base';
import { DueForReviewSpec } from '../../../../domain/specifications/due-for-review.spec';
import { FrequentlyMissedSpec } from '../../../../domain/specifications/frequently-missed.spec';

import { UserErrorOrmEntity } from '../orm-entities/user-error.orm-entity';
import { UserErrorMapper } from '../mappers/user-error.mapper';

/**
 * PATTERN: Repository Adapter
 *
 * Implement port `UserErrorRepository`.
 * Dùng TypeORM `Repository<X>` của ORM bên trong, nhưng EXPOSE port methods.
 *
 * Specification → SQL: ta inspect spec instance, dịch sang where clause.
 * Trade-off: chỉ support spec mà adapter biết. Spec mới = update adapter.
 * Cách khác: Specification trả về QueryBuilder fragment, nhưng coupling cao hơn.
 */
@Injectable()
export class UserErrorTypeOrmRepository implements UserErrorRepository {
  constructor(
    @InjectRepository(UserErrorOrmEntity)
    private readonly repo: Repository<UserErrorOrmEntity>,
  ) {}

  async findById(id: string): Promise<UserError | null> {
    const orm = await this.repo.findOne({
      where: { id },
      relations: ['occurrences'],
    });
    return orm ? UserErrorMapper.toDomain(orm) : null;
  }

  async findByUserAndTaxonomy(userId: string, taxonomyId: string): Promise<UserError | null> {
    const orm = await this.repo.findOne({
      where: { userId, taxonomyId },
      relations: ['occurrences'],
    });
    return orm ? UserErrorMapper.toDomain(orm) : null;
  }

  async findMatching(
    userId: string,
    spec: Specification<UserError>,
    options?: { limit?: number; offset?: number },
  ): Promise<UserError[]> {
    const qb = this.repo
      .createQueryBuilder('ue')
      .leftJoinAndSelect('ue.occurrences', 'occ')
      .where('ue.user_id = :userId', { userId })
      .take(options?.limit ?? 50)
      .skip(options?.offset ?? 0);

    // Dispatch by spec type
    if (spec instanceof DueForReviewSpec) {
      qb.andWhere('ue.mastery_level <> :mastered', { mastered: 'mastered' })
        .andWhere('ue.fsrs_due_at <= NOW()')
        .orderBy('ue.fsrs_due_at', 'ASC');
    } else if (spec instanceof FrequentlyMissedSpec) {
      qb.andWhere('ue.occurrence_count >= :threshold', { threshold: (spec as any).threshold })
        .orderBy('ue.occurrence_count', 'DESC');
    } else {
      // Fallback: load and filter in-memory (slow, only for ad-hoc spec)
      const all = await qb.getMany();
      return all.map(UserErrorMapper.toDomain).filter((a) => spec.isSatisfiedBy(a));
    }

    const orms = await qb.getMany();
    return orms.map(UserErrorMapper.toDomain);
  }

  async save(userError: UserError): Promise<void> {
    const orm = UserErrorMapper.toOrm(userError);
    await this.repo.save(orm);
  }
}
```

#### Read Adapter (CQRS-lite)

**`infrastructure/persistence/typeorm/repositories/error-journal-read.typeorm.adapter.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ErrorJournalReadPort } from '../../../../application/ports/outbound/error-journal-read.port';
import { UserErrorSummaryDto } from '../../../../application/dto/user-error-summary.dto';

/**
 * PATTERN: Direct Read Adapter
 *
 * KHÔNG hydrate aggregate. KHÔNG mapper. Raw SQL → DTO.
 * Tốc độ tối đa, denormalized cho UI.
 *
 * Đây là payoff của CQRS: write đi qua aggregate (consistency),
 * read bypass (speed).
 */
@Injectable()
export class ErrorJournalReadTypeOrmAdapter implements ErrorJournalReadPort {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async listUserErrorsSummary(input: {
    userId: string;
    masteryLevel?: string;
    limit: number;
    offset: number;
  }): Promise<UserErrorSummaryDto[]> {
    const rows = await this.ds.query(
      `
      SELECT
        ue.id,
        ue.taxonomy_id   AS "taxonomyId",
        et.code          AS "taxonomyCode",
        et.name_vi       AS "taxonomyNameVi",
        ec.code          AS "categoryCode",
        ue.occurrence_count AS "occurrenceCount",
        ue.last_seen_at  AS "lastSeenAt",
        ue.mastery_level AS "masteryLevel",
        ue.fsrs_due_at   AS "fsrsDueAt"
      FROM user_errors ue
      JOIN error_taxonomy et ON et.id = ue.taxonomy_id
      JOIN error_categories ec ON ec.id = et.category_id
      WHERE ue.user_id = $1
        AND ($2::text IS NULL OR ue.mastery_level = $2)
      ORDER BY ue.last_seen_at DESC
      LIMIT $3 OFFSET $4
      `,
      [input.userId, input.masteryLevel ?? null, input.limit, input.offset],
    );
    return rows;
  }

  async countUserErrorsByMastery(userId: string): Promise<Record<string, number>> {
    const rows = await this.ds.query(
      `SELECT mastery_level AS level, COUNT(*)::int AS count
       FROM user_errors WHERE user_id = $1 GROUP BY mastery_level`,
      [userId],
    );
    return Object.fromEntries(rows.map((r: any) => [r.level, r.count]));
  }
}
```

#### External Adapter — LLM (Anti-Corruption Layer)

**`infrastructure/external/prompts/error-tagging.prompt.ts`**

```typescript
/**
 * Prompt template tách file riêng — dễ A/B test, version.
 */
export const ERROR_TAGGING_SYSTEM_PROMPT = `Bạn là AI English Coach chuyên giúp người Việt học tiếng Anh.

Nhiệm vụ: phân tích văn bản người học viết và TÌM lỗi.
Trả về JSON: { "errors": [TaggedError] }

TaggedError schema:
- taxonomyCode: string (lấy từ danh sách taxonomy đã định nghĩa)
- wrongText: substring chính xác của phần sai
- correctText: phiên bản đúng
- contextBefore: ~30 ký tự trước
- contextAfter: ~30 ký tự sau
- positionStart: vị trí ký tự bắt đầu (0-indexed)
- positionEnd: vị trí ký tự kết thúc (exclusive)
- explanationVi: giải thích NGẮN GỌN bằng tiếng Việt vì sao sai (1-2 câu)
- confidence: 0.0-1.0

Ưu tiên phát hiện các lỗi điển hình của người Việt:
- Bỏ âm cuối (-s, -es, -ed)
- Sai âm /θ/, /ð/ (nếu là speaking)
- Past tense sai dạng (irregular)
- Article (a/an/the) thiếu hoặc sai
- Word order
- Preposition collocations`;
```

**`infrastructure/external/openai-llm-tagging.adapter.ts`**

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import {
  LlmTaggingPort,
  RawTaggedError,
} from '../../application/ports/outbound/llm-tagging.port';
import { ERROR_TAGGING_SYSTEM_PROMPT } from './prompts/error-tagging.prompt';

/**
 * PATTERN: Anti-Corruption Layer (ACL)
 *
 * Đây là CHỖ DUY NHẤT biết OpenAI SDK shape.
 * - Translate OpenAI response (loose JSON) → strict RawTaggedError.
 * - Validate, retry, log.
 * - Domain KHÔNG biết "function calling", "response_format", "model name".
 *
 * Đổi sang Anthropic: copy file này, đổi `OpenAI` → `Anthropic`,
 * giữ nguyên interface `LlmTaggingPort`.
 */
@Injectable()
export class OpenAiLlmTaggingAdapter implements LlmTaggingPort {
  private readonly logger = new Logger(OpenAiLlmTaggingAdapter.name);
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    this.client = new OpenAI({ apiKey: this.config.getOrThrow('OPENAI_API_KEY') });
    this.model = this.config.get('OPENAI_TAGGING_MODEL', 'gpt-4o-mini');
  }

  async tagErrorsInText(input: {
    text: string;
    userCefrLevel: string;
    submissionType: 'writing' | 'speaking_transcript';
  }): Promise<RawTaggedError[]> {
    const userMessage = `Trình độ: ${input.userCefrLevel}
Loại: ${input.submissionType}

Văn bản cần phân tích:
"""
${input.text}
"""`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        response_format: { type: 'json_object' },
        temperature: 0.2,
        messages: [
          { role: 'system', content: ERROR_TAGGING_SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
      });

      const raw = response.choices[0]?.message?.content ?? '{"errors":[]}';
      const parsed = JSON.parse(raw);
      const errors = Array.isArray(parsed.errors) ? parsed.errors : [];

      return errors
        .map((e: any) => this.normalize(e))
        .filter((e): e is RawTaggedError => e !== null);
    } catch (err) {
      this.logger.error('OpenAI tagging failed', err);
      throw err;
    }
  }

  /** Validate + coerce — protect domain khỏi shape rác từ LLM */
  private normalize(e: any): RawTaggedError | null {
    if (typeof e?.taxonomyCode !== 'string') return null;
    if (typeof e?.wrongText !== 'string') return null;
    return {
      taxonomyCode: e.taxonomyCode,
      wrongText: e.wrongText,
      correctText: String(e.correctText ?? ''),
      contextBefore: String(e.contextBefore ?? ''),
      contextAfter: String(e.contextAfter ?? ''),
      positionStart: Number(e.positionStart ?? 0),
      positionEnd: Number(e.positionEnd ?? 0),
      explanationVi: String(e.explanationVi ?? ''),
      confidence: Math.max(0, Math.min(1, Number(e.confidence ?? 0.5))),
    };
  }
}
```

#### Migration

**`infrastructure/persistence/typeorm/migrations/1715600000-create-error-journal.ts`**

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateErrorJournal1715600000 implements MigrationInterface {
  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`
      CREATE TABLE IF NOT EXISTS user_errors (
        id uuid PRIMARY KEY,
        user_id uuid NOT NULL,
        taxonomy_id uuid NOT NULL,
        occurrence_count int NOT NULL DEFAULT 0,
        first_seen_at timestamptz NOT NULL,
        last_seen_at timestamptz NOT NULL,
        last_reviewed_at timestamptz,
        mastery_level varchar(20) NOT NULL DEFAULT 'learning',
        fsrs_stability real,
        fsrs_difficulty real,
        fsrs_due_at timestamptz,
        fsrs_reps int NOT NULL DEFAULT 0,
        fsrs_lapses int NOT NULL DEFAULT 0,
        CONSTRAINT uq_user_taxonomy UNIQUE (user_id, taxonomy_id)
      );
      CREATE INDEX idx_user_errors_due ON user_errors (user_id, fsrs_due_at);
      CREATE INDEX idx_user_errors_mastery ON user_errors (user_id, mastery_level);

      CREATE TABLE IF NOT EXISTS error_occurrences (
        id uuid PRIMARY KEY,
        user_error_id uuid NOT NULL REFERENCES user_errors(id) ON DELETE CASCADE,
        submission_id uuid NOT NULL,
        wrong_text text NOT NULL,
        correct_text text NOT NULL,
        context_before text NOT NULL DEFAULT '',
        context_after text NOT NULL DEFAULT '',
        position_start int NOT NULL,
        position_end int NOT NULL,
        ai_explanation text NOT NULL,
        source varchar(20) NOT NULL,
        confidence real NOT NULL,
        detected_at timestamptz NOT NULL
      );
      CREATE INDEX idx_occurrences_user_error ON error_occurrences (user_error_id);
      CREATE INDEX idx_occurrences_submission ON error_occurrences (submission_id);
      CREATE INDEX idx_occurrences_detected ON error_occurrences (detected_at);
    `);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`
      DROP TABLE IF EXISTS error_occurrences;
      DROP TABLE IF EXISTS user_errors;
    `);
  }
}
```

---

### 3.5 PRESENTATION LAYER

**`presentation/dto/list-user-errors.request.dto.ts`**

```typescript
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListUserErrorsRequestDto {
  @ApiPropertyOptional({ enum: ['learning', 'reviewing', 'mastered'] })
  @IsOptional()
  @IsIn(['learning', 'reviewing', 'mastered'])
  masteryLevel?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}
```

**`presentation/dto/user-error.response.dto.ts`**

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class UserErrorResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() taxonomyCode: string;
  @ApiProperty() taxonomyNameVi: string;
  @ApiProperty() categoryCode: string;
  @ApiProperty() occurrenceCount: number;
  @ApiProperty() lastSeenAt: string;
  @ApiProperty() masteryLevel: string;
  @ApiProperty({ nullable: true }) fsrsDueAt: string | null;
}
```

**`presentation/controllers/error-journal.controller.ts`**

```typescript
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ClerkAuthGuard } from '../../../../shared/infrastructure/auth/clerk-auth.guard';
import { ListUserErrorsRequestDto } from '../dto/list-user-errors.request.dto';
import { UserErrorResponseDto } from '../dto/user-error.response.dto';
import { ListUserErrorsHandler } from '../../application/query-handlers/list-user-errors.handler';
import { ListUserErrorsQuery } from '../../application/queries/list-user-errors.query';

@ApiTags('Error Journal')
@ApiBearerAuth()
@UseGuards(ClerkAuthGuard)
@Controller('error-journal')
export class ErrorJournalController {
  constructor(private readonly listHandler: ListUserErrorsHandler) {}

  @Get('errors')
  async listMyErrors(
    @Req() req: { userId: string },
    @Query() dto: ListUserErrorsRequestDto,
  ): Promise<{ data: UserErrorResponseDto[] }> {
    const summaries = await this.listHandler.handle(
      new ListUserErrorsQuery(req.userId, dto.masteryLevel, dto.limit, dto.offset),
    );
    return {
      data: summaries.map((s) => ({
        id: s.id,
        taxonomyCode: s.taxonomyCode,
        taxonomyNameVi: s.taxonomyNameVi,
        categoryCode: s.categoryCode,
        occurrenceCount: s.occurrenceCount,
        lastSeenAt: s.lastSeenAt.toISOString(),
        masteryLevel: s.masteryLevel,
        fsrsDueAt: s.fsrsDueAt?.toISOString() ?? null,
      })),
    };
  }
}
```

---

### 3.6 MODULE WIRING

**`error-journal.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Domain — nothing to register

// Application — use cases (inbound port impl)
import { TagErrorsFromSubmissionUseCase } from './application/ports/inbound/tag-errors-from-submission.use-case';
import { TagErrorsFromSubmissionService } from './application/use-cases/tag-errors-from-submission.service';
import { ListUserErrorsHandler } from './application/query-handlers/list-user-errors.handler';
import { OnUserErrorMasteredHandler } from './application/event-handlers/on-user-error-mastered.handler';

// Application — outbound port bindings
import { UserErrorRepository } from './application/ports/outbound/user-error.repository';
import { ErrorTaxonomyRepository } from './application/ports/outbound/error-taxonomy.repository';
import { LlmTaggingPort } from './application/ports/outbound/llm-tagging.port';
import { ErrorJournalReadPort } from './application/ports/outbound/error-journal-read.port';

// Infrastructure — adapters
import { UserErrorOrmEntity } from './infrastructure/persistence/typeorm/orm-entities/user-error.orm-entity';
import { ErrorOccurrenceOrmEntity } from './infrastructure/persistence/typeorm/orm-entities/error-occurrence.orm-entity';
import { ErrorTaxonomyOrmEntity } from './infrastructure/persistence/typeorm/orm-entities/error-taxonomy.orm-entity';
import { UserErrorTypeOrmRepository } from './infrastructure/persistence/typeorm/repositories/user-error.typeorm.repository';
import { ErrorTaxonomyTypeOrmRepository } from './infrastructure/persistence/typeorm/repositories/error-taxonomy.typeorm.repository';
import { ErrorJournalReadTypeOrmAdapter } from './infrastructure/persistence/typeorm/repositories/error-journal-read.typeorm.adapter';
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
  ],
  controllers: [ErrorJournalController],
  providers: [
    // ===== Inbound ports → use case implementations =====
    { provide: TagErrorsFromSubmissionUseCase, useClass: TagErrorsFromSubmissionService },
    ListUserErrorsHandler,
    OnUserErrorMasteredHandler,

    // ===== Outbound ports → adapter bindings =====
    { provide: UserErrorRepository, useClass: UserErrorTypeOrmRepository },
    { provide: ErrorTaxonomyRepository, useClass: ErrorTaxonomyTypeOrmRepository },
    { provide: LlmTaggingPort, useClass: OpenAiLlmTaggingAdapter },
    { provide: ErrorJournalReadPort, useClass: ErrorJournalReadTypeOrmAdapter },
  ],
  exports: [
    TagErrorsFromSubmissionUseCase, // module khác (submissions) sẽ dùng
  ],
})
export class ErrorJournalModule {}
```

> **Module = bản đồ port → adapter**. Đổi vendor LLM: đổi 1 dòng `useClass: OpenAiLlmTaggingAdapter` → `AnthropicLlmTaggingAdapter`. Không sờ use case.

---

## 4. CROSS-CUTTING CONCERNS

### 4.1 Transaction Management với `typeorm-transactional`

**Vấn đề**: `TagErrorsFromSubmissionService` save 3 bảng (user_errors, error_occurrences, outbox). Nếu DB crash giữa chừng → dữ liệu lỗi cục bộ.

**Setup `main.ts`**:

```typescript
import 'reflect-metadata';
import { initializeTransactionalContext } from 'typeorm-transactional';

async function bootstrap() {
  initializeTransactionalContext(); // BEFORE NestFactory
  const app = await NestFactory.create(AppModule);
  // ...
  await app.listen(3001);
}
bootstrap();
```

**Setup DataSource** (config/database.config.ts):

```typescript
import { addTransactionalDataSource } from 'typeorm-transactional';

TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    // ...
  }),
  dataSourceFactory: async (options) => {
    const ds = new DataSource(options);
    await ds.initialize();
    return addTransactionalDataSource(ds);
  },
});
```

Sau đó `@Transactional()` decorator vừa work. Bên trong sử dụng `AsyncLocalStorage` để mỗi async chain có 1 transaction context riêng — repository tự nhặt context, không cần pass `manager`.

### 4.2 Domain Events + Event Bus

**`shared/application/ports/event-bus.port.ts`**

```typescript
import { DomainEvent } from '../../domain/domain-event.base';

export const EventBusPort = Symbol('EventBusPort');
export interface EventBusPort {
  publish(event: DomainEvent): Promise<void>;
  publishAll(events: DomainEvent[]): Promise<void>;
}
```

**`shared/infrastructure/event-bus/in-memory-event-bus.adapter.ts`** (V0–V1)

```typescript
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DomainEvent } from '../../domain/domain-event.base';
import { EventBusPort } from '../../application/ports/event-bus.port';

@Injectable()
export class InMemoryEventBusAdapter implements EventBusPort {
  constructor(private readonly emitter: EventEmitter2) {}

  async publish(event: DomainEvent): Promise<void> {
    await this.emitter.emitAsync(event.eventName(), event);
  }

  async publishAll(events: DomainEvent[]): Promise<void> {
    for (const e of events) await this.publish(e);
  }
}
```

**Hạn chế in-memory**: nếu process crash giữa transaction → handler không chạy. Production cần Outbox.

### 4.3 Outbox Pattern (V1.0)

**Vấn đề "dual write"**: save aggregate + publish event là 2 hệ thống. Nếu sau khi commit DB mà publish fail → event mất.

**Giải pháp Outbox**:
1. Trong cùng transaction, ghi event vào table `outbox`.
2. Background worker poll outbox → publish → mark as `published`.

**`shared/infrastructure/persistence/outbox.orm-entity.ts`**

```typescript
@Entity({ name: 'outbox' })
@Index('idx_outbox_unpublished', ['publishedAt'], { where: '"publishedAt" IS NULL' })
export class OutboxOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Column({ name: 'aggregate_id', type: 'uuid' })
  aggregateId: string;

  @Column({ name: 'event_name', type: 'varchar', length: 100 })
  eventName: string;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;
}
```

**Outbox-aware event bus** (V1.0):

```typescript
@Injectable()
export class OutboxEventBusAdapter implements EventBusPort {
  constructor(
    @InjectRepository(OutboxOrmEntity)
    private readonly outboxRepo: Repository<OutboxOrmEntity>,
  ) {}

  async publishAll(events: DomainEvent[]): Promise<void> {
    const rows = events.map((e) => {
      const row = new OutboxOrmEntity();
      row.id = e.eventId;
      row.aggregateId = e.aggregateId;
      row.eventName = e.eventName();
      row.payload = { ...e };
      row.occurredAt = e.occurredAt;
      row.publishedAt = null;
      return row;
    });
    await this.outboxRepo.save(rows); // SAME transaction, atomic with aggregate save
  }
}
```

Worker chạy mỗi 1–5 giây:

```typescript
@Injectable()
export class OutboxPublisherWorker {
  @Cron(CronExpression.EVERY_5_SECONDS)
  async drain() {
    const pending = await this.outboxRepo.find({
      where: { publishedAt: IsNull() },
      take: 100,
      order: { occurredAt: 'ASC' },
    });
    for (const row of pending) {
      await this.realEmitter.emitAsync(row.eventName, row.payload);
      row.publishedAt = new Date();
      await this.outboxRepo.save(row);
    }
  }
}
```

---

## 5. TESTING PYRAMID

### 5.1 Domain Unit Test — không mock gì cả

**`test/unit/user-error.aggregate.spec.ts`**

```typescript
import { UserError } from 'src/modules/error-journal/domain/aggregates/user-error.aggregate';
import { ErrorContext } from 'src/modules/error-journal/domain/value-objects/error-context.vo';
import { ConfidenceScore } from 'src/modules/error-journal/domain/value-objects/confidence-score.vo';
import { ErrorSource } from 'src/modules/error-journal/domain/value-objects/error-source.vo';
import { UserErrorMasteredEvent } from 'src/modules/error-journal/domain/events/user-error-mastered.event';

describe('UserError Aggregate', () => {
  const defaultOccurrence = {
    occurrenceId: 'occ-1',
    submissionId: 'sub-1',
    wrongText: 'goed',
    correctText: 'went',
    context: ErrorContext.create({ contextBefore: '', contextAfter: '', positionStart: 0, positionEnd: 4 }),
    aiExplanation: 'Quá khứ bất quy tắc',
    source: ErrorSource.WRITING,
    confidence: ConfidenceScore.create(0.9),
  };

  it('creates new aggregate with first occurrence + emits UserErrorCreated', () => {
    const ue = UserError.createNew({
      id: 'ue-1',
      userId: 'u-1',
      taxonomyId: 'tax-1',
      detectedAt: new Date('2026-01-01'),
      firstOccurrence: defaultOccurrence,
    });

    expect(ue.occurrenceCount).toBe(1);
    expect(ue.masteryLevel.value).toBe('learning');
    const events = ue.pullDomainEvents();
    expect(events).toHaveLength(1);
    expect(events[0].eventName()).toBe('error-journal.user-error.created');
  });

  it('demotes mastered to reviewing on reoccurrence', () => {
    const ue = UserError.createNew({
      id: 'ue-1', userId: 'u-1', taxonomyId: 'tax-1',
      detectedAt: new Date('2026-01-01'), firstOccurrence: defaultOccurrence,
    });
    // Simulate 5 successful reviews → mastered
    for (let i = 0; i < 5; i++) {
      ue.applyReviewResult({
        newStability: 30, newDifficulty: 5,
        nextDueAt: new Date('2026-03-01'),
        wasLapse: false, reviewedAt: new Date('2026-01-02'),
      });
    }
    expect(ue.masteryLevel.value).toBe('mastered');

    ue.pullDomainEvents(); // clear

    ue.recordReoccurrence({
      ...defaultOccurrence,
      occurrenceId: 'occ-2',
      detectedAt: new Date('2026-02-01'),
    });

    expect(ue.masteryLevel.value).toBe('reviewing');
    const events = ue.pullDomainEvents();
    expect(events[0].eventName()).toBe('error-journal.user-error.reoccurred');
  });
});
```

**Đặc điểm**: 0 mock, 0 DB, 0 framework. Test thuần business rule. Chạy <10ms.

### 5.2 Use Case Test — mock outbound ports

```typescript
describe('TagErrorsFromSubmissionService', () => {
  let service: TagErrorsFromSubmissionService;
  let userErrorRepo: jest.Mocked<UserErrorRepository>;
  let taxonomyRepo: jest.Mocked<ErrorTaxonomyRepository>;
  let llm: jest.Mocked<LlmTaggingPort>;
  let eventBus: jest.Mocked<EventBusPort>;

  beforeEach(() => {
    userErrorRepo = { findByUserAndTaxonomy: jest.fn(), save: jest.fn() } as any;
    taxonomyRepo = { findManyByCodes: jest.fn() } as any;
    llm = { tagErrorsInText: jest.fn() } as any;
    eventBus = { publishAll: jest.fn() } as any;

    service = new TagErrorsFromSubmissionService(
      userErrorRepo, taxonomyRepo, llm,
      { now: () => new Date('2026-01-01') } as any,
      eventBus,
    );
  });

  it('creates new aggregate for first-time error', async () => {
    llm.tagErrorsInText.mockResolvedValue([{
      taxonomyCode: 'GRAM_PAST_IRREG', wrongText: 'goed', correctText: 'went',
      contextBefore: 'I ', contextAfter: ' there',
      positionStart: 2, positionEnd: 6,
      explanationVi: 'Quá khứ bất quy tắc', confidence: 0.95,
    }]);
    taxonomyRepo.findManyByCodes.mockResolvedValue([{ id: 'tax-1', code: 'GRAM_PAST_IRREG' } as any]);
    userErrorRepo.findByUserAndTaxonomy.mockResolvedValue(null);

    const result = await service.execute(new TagErrorsFromSubmissionCommand(
      'sub-1', 'u-1', 'I goed there', 'B1', 'writing',
    ));

    expect(result.isOk).toBe(true);
    expect(userErrorRepo.save).toHaveBeenCalledTimes(1);
    expect(eventBus.publishAll).toHaveBeenCalledTimes(1);
  });
});
```

### 5.3 Repository Integration Test — DB thật (testcontainers)

```typescript
import { PostgreSqlContainer } from '@testcontainers/postgresql';

describe('UserErrorTypeOrmRepository (integration)', () => {
  let container; let dataSource; let repo;

  beforeAll(async () => {
    container = await new PostgreSqlContainer().start();
    dataSource = new DataSource({ /* ... */ });
    await dataSource.initialize();
    await dataSource.runMigrations();
    repo = new UserErrorTypeOrmRepository(dataSource.getRepository(UserErrorOrmEntity));
  }, 30000);

  afterAll(async () => { await container.stop(); });

  it('roundtrip aggregate', async () => {
    const aggregate = UserError.createNew({ /* ... */ });
    await repo.save(aggregate);
    const reloaded = await repo.findById(aggregate.id);
    expect(reloaded?.occurrenceCount).toBe(aggregate.occurrenceCount);
  });
});
```

### 5.4 E2E Test

```typescript
describe('GET /error-journal/errors (e2e)', () => {
  it('returns errors for authenticated user', async () => {
    const app = await createTestApp();
    const token = await mockClerkToken('user-123');
    
    await request(app.getHttpServer())
      .get('/error-journal/errors')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        expect(Array.isArray(body.data)).toBe(true);
      });
  });
});
```

---

## 6. CHEATSHEET & PITFALL

### Khi thêm 1 use case mới — checklist

1. **Domain**: nếu introduce concept mới → thêm VO / method aggregate / domain event.
2. **Application/commands/**: tạo `XxxCommand` class.
3. **Application/ports/inbound/**: tạo `XxxUseCase` abstract class.
4. **Application/use-cases/**: implement service.
5. **Application/ports/outbound/**: nếu cần dependency mới (new external service), tạo port.
6. **Infrastructure/external/** hoặc **persistence/**: implement adapter.
7. **Presentation/controllers/**: thêm endpoint nếu expose HTTP.
8. **Module**: register provider binding.
9. **Test**: unit (domain), use case (mock ports), e2e (1 happy path).

### 8 pitfall hay gặp

| Pitfall | Cách tránh |
|---|---|
| **Anemic domain model** (entity chỉ getter/setter, logic trong service) | Buộc business method trên aggregate. Service chỉ orchestrate. |
| **Repository return ORM entity ra ngoài** | Repository return DOMAIN aggregate. Mapper bắt buộc. |
| **Public setter trên aggregate** | Tất cả setter private. Mutation qua method. |
| **Cross-aggregate transaction** | Mỗi save = 1 aggregate. Cross-aggregate qua domain event (eventually consistent). |
| **Domain import `@nestjs/common`** | ESLint chặn. Domain pure TS, không framework. |
| **Spec → SQL bằng instanceof chuỗi dài** | OK ban đầu, scale lên 10+ spec → cân nhắc Specification Pattern với `toSqlFragment()` method (coupling cao hơn nhưng dispatch tự nhiên). |
| **Outbox không có index `published_at IS NULL`** | Worker scan slow. Index partial bắt buộc. |
| **Event handler có business state mutation** | Handler chỉ side effect (log, notify, dispatch sang module khác). State mutation phải qua use case có command + transaction. |

### Khi nào ROLLBACK độ "hexagonal-purity"?

- Field thêm vào aggregate vẫn không có business behavior → có thể primitive thay vì VO.
- Spec chỉ dùng 1 chỗ → có thể inline trong repository.
- Cross-cutting concern (logging, metrics) → decorator/interceptor là OK, không phải port.

**Nguyên tắc**: pattern phục vụ code, không ngược lại. Khi pattern gây thêm friction mà không có payoff rõ → bỏ.

---

## KẾT LUẬN

Bạn vừa đi qua **11 pattern**:
- **DDD tactical**: Value Object, Entity, Aggregate Root, Domain Event, Domain Service, Repository, Specification, Factory
- **Hexagonal**: Inbound/Outbound Port, Adapter, Use Case
- **Cross-cutting**: Result type, Unit of Work, Outbox, Anti-Corruption Layer, CQRS-lite

Module `error-journal` ở trên = **template hoàn chỉnh**. 6 module còn lại (`identity`, `error-taxonomy`, `lessons`, `srs-review`, `roleplay`, `pronunciation`, `billing`) làm theo cùng cấu trúc — chỉ khác domain logic.

**Effort để code 1 module mới với pattern này**: ~3–5 ngày (domain) + 2–3 ngày (infrastructure) + 1 ngày (presentation) = ~1 tuần per module. Cho 7 module = ~7 tuần backend domain. Roadmap MVP 22 tuần là hợp lý.

**Khoản đầu tư lớn nhất**: học pattern (1–2 tuần đọc thêm Vaughn Vernon *Implementing Domain-Driven Design* hoặc Sairyss `domain-driven-hexagon` GitHub). Khi đã thấm, code tốc độ trở lại bình thường, codebase ổn định 12–24 tháng.

---

*Tiếp theo bạn cần: **(a)** template module `identity` để thấy pattern lặp lại, **(b)** Outbox publisher đầy đủ với BullMQ, **(c)** Test setup chi tiết với testcontainers, hay **(d)** ESLint config enforce imports?*