# AI English Coach — Solo Dev Build Guide
## Feature Priority + System Architecture + Complete ERD (Next.js 15 + Postgres)

*Tài liệu kỹ thuật cho solo builder, web-first MVP*

---

## PHẦN 1 — TRIẾT LÝ SOLO DEV

Solo dev không có lợi thế nào ngoài **tốc độ và tự do quyết định**. Bạn không thể build mọi thứ trong roadmap 18 tháng — bạn phải:

1. **Mua, không build**: auth, billing, ASR, pronunciation scoring, TTS, queue, analytics — tất cả thuê. Build duy nhất thứ là moat: error taxonomy + content prompt engineering + UX vòng lặp học.
2. **Cắt tàn nhẫn**: V0.1 chỉ 3 tính năng cốt. Mỗi feature thêm = thêm 1 tuần debug.
3. **AI sinh content thay vì viết tay**: 200 micro-lessons không author tay — LLM sinh + bạn QA 30 cái đầu để làm template.
4. **Web-first**: PWA cho mobile sau, không React Native song hành.
5. **Schema-first**: dữ liệu là moat — thiết kế DB ngay từ ngày 1 cho cả 18 tháng, code feature theo schema.

> **Quy tắc vàng**: nếu một tính năng mất >1 tuần và không trong "vòng lặp lỗi → lesson → ôn → output", **defer**.

---

## PHẦN 2 — FEATURE PRIORITIZATION

### V0.1 — Closed Alpha (Tuần 1–4)

Mục tiêu: 20 người bạn dùng trong 7 ngày, chứng minh vòng lặp tạo "aha moment".

| # | Feature | Effort | Build/Buy | Tại sao essential |
|---|---|---|---|---|
| 1 | Auth + onboarding | 2 ngày | **Buy** (Clerk) | Cần user account; Clerk free tier tới 10k MAU |
| 2 | Diagnostic chỉ-writing (3 prompts → Error Profile) | 4 ngày | Build | "Wow moment" đầu tiên — không có thì user không thấy lý do dùng |
| 3 | Error Journal UI (xem lỗi của tôi) | 2 ngày | Build | Core moat — phải đẹp, phải hiểu được |
| 4 | Daily Loop v0 (writing only): 1 micro-lesson + 3 ôn + 1 output writing | 5 ngày | Build (LLM gen) | Vòng lặp cốt tử |
| 5 | LLM error tagging pipeline (extract lỗi từ submission → đẩy vào error_journal) | 4 ngày | Build | Engine của toàn bộ sản phẩm |
| 6 | Simple SRS (FSRS lib) | 2 ngày | **Buy** (ts-fsrs npm) | Đừng tự code SRS, dùng lib |
| 7 | Admin error taxonomy seed (50 lỗi VN điển hình) | 3 ngày | Build (1 lần) | Hệ thống không chạy nếu taxonomy rỗng |

**Total: ~22 ngày làm việc thực = 4 tuần với buffer.**

**KHÔNG có trong V0.1**: speaking, pronunciation, roleplay, billing, streak, notifications, mobile native.

### V0.5 — Public Beta (Tuần 5–10)

Mục tiêu: Product Hunt launch, 1.000 signups, 50 paying.

| # | Feature | Effort | Build/Buy |
|---|---|---|---|
| 8 | Speaking submission (record → Whisper API → tag lỗi) | 4 ngày | **Buy** (OpenAI Whisper API) |
| 9 | Pronunciation scoring (phoneme-level, top 6 lỗi VN) | 6 ngày | **Buy** (Azure Speech Pronunciation Assessment) |
| 10 | 1 Roleplay scenario (job interview, text+voice) | 7 ngày | Build (OpenAI Realtime API) |
| 11 | Stripe billing + 7-day trial paywall | 4 ngày | **Buy** (Stripe Checkout) |
| 12 | Streak + daily reminder email | 2 ngày | **Buy** (Resend + cron) |
| 13 | Progress dashboard (error reduction chart) | 3 ngày | Build |
| 14 | Audio storage + replay (R2/S3) | 2 ngày | **Buy** (Cloudflare R2) |
| 15 | Background job queue (LLM tagging async) | 2 ngày | **Buy** (Inngest) |

**Total: ~30 ngày = 6 tuần.**

### V1.0 — Paying Users (Tuần 11–16)

Mục tiêu: 500 paying users, $4–5k MRR, validate retention.

| # | Feature | Effort |
|---|---|---|
| 16 | 2 roleplay scenarios thêm (standup cho dev, email reply) | 5 ngày |
| 17 | Mistake-driven SRS chuẩn (sinh bài tập từ lỗi qua LLM, không chỉ flashcard) | 7 ngày |
| 18 | "Why was I wrong?" deep explainer (LLM giải thích tiếng Việt) | 3 ngày |
| 19 | Writing coach realtime (debounced suggestion khi user viết) | 5 ngày |
| 20 | Referral system | 3 ngày |
| 21 | Analytics dashboard nội bộ (PostHog + custom) | 3 ngày |
| 22 | Annual plan + family plan | 2 ngày |
| 23 | Mobile PWA polish (offline cache, push notif) | 4 ngày |

**Total: ~32 ngày = 6–7 tuần.**

### Defer hẳn ra ngoài 16 tuần đầu

- ❌ Chrome extension (mất 2 tuần riêng — tách project khác)
- ❌ TOEIC/IELTS chấm tự động chuyên sâu (cần expertise riêng)
- ❌ B2B team dashboard (làm sau khi B2C >5k paying)
- ❌ React Native mobile app
- ❌ Voice cloning, 3D mouth/tongue
- ❌ Social/leaderboard
- ❌ Live tutor

---

## PHẦN 3 — KIẾN TRÚC HỆ THỐNG (Next.js 15 + Postgres)

### Tech stack chốt

```
┌─────────────────────────────────────────────────────────────┐
│                       CLIENT (Browser)                       │
│              Next.js 15 App Router + Tailwind                │
│         shadcn/ui + Framer Motion + react-hook-form          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              VERCEL EDGE / NODE RUNTIME                      │
│  - Server Actions cho mutation                               │
│  - Route Handlers cho streaming AI                           │
│  - Middleware: auth check, rate limit                        │
└─────────────────────────────────────────────────────────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
   ┌─────────┐   ┌──────────┐   ┌─────────┐   ┌──────────┐
   │  Clerk  │   │ Postgres │   │ Upstash │   │ Inngest  │
   │  Auth   │   │  (Neon)  │   │  Redis  │   │  Jobs    │
   └─────────┘   └──────────┘   └─────────┘   └──────────┘
                      │
                ┌─────┴─────┐
                ▼           ▼
          Drizzle ORM   pgvector (error similarity)

┌─────────────────────────────────────────────────────────────┐
│                    EXTERNAL AI APIs                          │
│ ┌───────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐ │
│ │ OpenAI    │  │ Anthropic│  │ Azure    │  │ ElevenLabs  │ │
│ │ GPT-4o    │  │ Claude   │  │ Speech   │  │  TTS        │ │
│ │ Whisper   │  │ (explain)│  │ Pron API │  │             │ │
│ │ Realtime  │  │          │  │          │  │             │ │
│ └───────────┘  └──────────┘  └──────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              STORAGE & OBSERVABILITY                         │
│  Cloudflare R2 (audio) | Stripe (billing) | Resend (email) │
│  Sentry (errors)       | PostHog (analytics)               │
└─────────────────────────────────────────────────────────────┘
```

### Lựa chọn cụ thể & lý do

| Layer | Chốt | Lý do solo dev |
|---|---|---|
| Framework | **Next.js 15 App Router** | Server Actions cắt 50% API code; streaming AI dễ; deploy 1-click Vercel |
| ORM | **Drizzle ORM** | Lighter than Prisma; native SQL feel; tốt hơn cho pgvector; type-safe |
| DB | **Neon Postgres** | Branching cho dev/preview; serverless scale-to-zero; pgvector built-in |
| Auth | **Clerk** | Saves ~1 tuần vs NextAuth; UI sẵn; org/team sau này |
| Cache/RateLimit | **Upstash Redis** | Serverless, pay-per-request, không cần manage |
| Queue/Cron | **Inngest** | Functions as code, retry built-in, observability tốt cho solo dev |
| LLM | **OpenAI GPT-4o-mini** (tag lỗi) + **Claude Sonnet 4** (giải thích) | Mix theo task: rẻ cho tag, sâu cho explain |
| ASR | **OpenAI Whisper API** | $0.006/min — đủ rẻ V0–V1 |
| Pron scoring | **Azure Speech Pron Assessment** | Phoneme-level, $1/hr audio, đã production-tested |
| TTS | **OpenAI TTS** v1 (rẻ) → **ElevenLabs** (chất giọng) | Bắt đầu OpenAI, switch khi user phàn nàn |
| Realtime voice | **OpenAI Realtime API** | Voice-to-voice <800ms, đủ cho roleplay |
| Audio storage | **Cloudflare R2** | Zero egress fee — quan trọng vì replay nhiều |
| Billing | **Stripe** | Standard; Checkout + Customer Portal = 1 ngày setup |
| Email | **Resend** | Đơn giản, React templates |
| Analytics | **PostHog Cloud** | Product + behavioral + session replay 1 chỗ |
| Errors | **Sentry** | Standard |
| Hosting | **Vercel** | Tối ưu cho Next.js; preview deploy/PR |

### Cost estimate (solo dev tháng 1–6)

| Hạng mục | Free tier hết khi | Cost/month sau đó |
|---|---|---|
| Neon DB | 0.5 GB storage / 191h compute | $19+/mo |
| Vercel | hobby OK đến launch | Pro $20/mo |
| Clerk | 10k MAU | $25/mo + $0.02/MAU sau |
| Upstash | 10k cmd/day | pay-per-use, ~$5/mo |
| Inngest | 50k runs/mo | $20/mo |
| OpenAI | — | ~$200/mo @ 100 active users |
| Azure Speech | 5h pron/mo free | ~$50/mo @ 100 users |
| R2 | 10GB free | $0.015/GB sau |
| Resend | 3k emails/mo | $20/mo |
| Stripe | — | 2.9% + $0.30/tx |
| PostHog/Sentry | generous free tier | $0 đầu |
| **Tổng** | — | **~$350–500/mo @ 100 active users** |

---

## PHẦN 4 — ERD ĐẦY ĐỦ

Mình chia thành **7 module ERD** để đọc được. Tất cả nằm trong 1 Postgres database.

### Tổng quan các module

```mermaid
graph TB
    A[Module 1: Identity & Profile] --> B[Module 2: Error Taxonomy & Journal]
    A --> C[Module 3: Lessons & Content]
    A --> D[Module 4: SRS & Review]
    A --> E[Module 5: Roleplay & Sessions]
    A --> F[Module 6: Pronunciation]
    A --> G[Module 7: Billing & Subscription]
    B <--> C
    B <--> D
    B <--> E
    B <--> F
    C <--> D
    E <--> F

    style A fill:#1e293b,color:#fff
    style B fill:#7c3aed,color:#fff
    style C fill:#0891b2,color:#fff
    style D fill:#0d9488,color:#fff
    style E fill:#c026d3,color:#fff
    style F fill:#db2777,color:#fff
    style G fill:#059669,color:#fff
```

---

### Module 1 — Identity & Profile

```mermaid
erDiagram
    users ||--o| user_profiles : "has 1"
    users ||--o| onboarding_assessments : "has 1"
    users ||--o{ user_goals : "has many"
    users ||--o{ user_streaks : "tracks"

    users {
        uuid id PK
        text clerk_user_id UK "from Clerk"
        text email UK
        text display_name
        text avatar_url
        text locale "default vi-VN"
        text timezone "Asia/Ho_Chi_Minh"
        timestamptz created_at
        timestamptz last_active_at
        boolean is_admin
    }

    user_profiles {
        uuid id PK
        uuid user_id FK
        text cefr_level "A1..C2 estimated"
        text native_language "default vi"
        text occupation "dev|sales|pm|...|other"
        text learning_goal "toeic|ielts|workplace|general"
        int target_score "TOEIC 800, IELTS 7.0..."
        date target_date
        jsonb interests "topics array"
        timestamptz updated_at
    }

    onboarding_assessments {
        uuid id PK
        uuid user_id FK
        jsonb writing_responses "array of {prompt, response}"
        jsonb speaking_responses "array of {prompt, audio_url, transcript}"
        jsonb diagnostic_result "error_profile snapshot"
        int initial_cefr_score
        timestamptz completed_at
    }

    user_goals {
        uuid id PK
        uuid user_id FK
        text goal_type "daily_streak|weekly_minutes|error_reduction"
        int target_value
        text status "active|paused|achieved"
        timestamptz created_at
    }

    user_streaks {
        uuid id PK
        uuid user_id FK
        int current_streak_days
        int longest_streak_days
        date last_activity_date
        int total_active_days
    }
```

**Ghi chú**:
- Tách `users` (auth shadow của Clerk) ra khỏi `user_profiles` (learning data) để dễ extend.
- `onboarding_assessments.diagnostic_result` giữ snapshot vì error profile thay đổi liên tục, ta cần "ban đầu user trông ra sao" để đo improvement.
- `interests` jsonb cho phép thêm topic mới không cần migrate.

---

### Module 2 — Error Taxonomy & Journal *(MOAT chính)*

```mermaid
erDiagram
    error_categories ||--o{ error_taxonomy : "groups"
    error_taxonomy ||--o{ user_errors : "instantiated as"
    users ||--o{ user_errors : "owns"
    user_errors ||--o{ error_occurrences : "logged"
    submissions ||--o{ error_occurrences : "produces"

    error_categories {
        uuid id PK
        text code UK "pronunciation|grammar|vocabulary|pragmatic|cohesion"
        text name_en
        text name_vi
        text description
        int display_order
    }

    error_taxonomy {
        uuid id PK
        uuid category_id FK
        text code UK "e.g. PRON_TH_VOICELESS, GRAM_PAST_IRREG"
        text name_en
        text name_vi
        text short_explanation_vi "1-2 sentences"
        text long_explanation_vi "full lesson body"
        jsonb examples "array of {wrong, right, context}"
        jsonb common_triggers "phonemes, words, structures"
        text difficulty "beginner|intermediate|advanced"
        text vietnamese_specific "boolean reasoning"
        vector embedding "pgvector 1536d for similarity"
        timestamptz created_at
        timestamptz updated_at
    }

    user_errors {
        uuid id PK
        uuid user_id FK
        uuid taxonomy_id FK
        int occurrence_count
        timestamptz first_seen_at
        timestamptz last_seen_at
        timestamptz last_reviewed_at
        text mastery_level "unseen|learning|reviewing|mastered"
        float fsrs_stability
        float fsrs_difficulty
        timestamptz fsrs_due_at
        int fsrs_reps
        int fsrs_lapses
    }

    error_occurrences {
        uuid id PK
        uuid user_error_id FK
        uuid submission_id FK
        text wrong_text "exact substring"
        text correct_text
        text context_before "surrounding 50 chars"
        text context_after
        int position_start
        int position_end
        text ai_explanation "why wrong - generated"
        text source "writing|speaking|roleplay"
        float confidence "0-1 LLM confidence"
        timestamptz detected_at
    }

    submissions {
        uuid id PK
        uuid user_id FK
        text type "writing|speaking|roleplay_turn"
        text prompt "what user was asked"
        text user_response "text or transcript"
        text audio_url "R2 if speaking"
        jsonb ai_feedback
        int word_count
        int duration_ms "if audio"
        timestamptz created_at
    }
```

**Ghi chú quan trọng**:
- `error_taxonomy` là **bảng moat**. Seed ban đầu ~150 entries. Mỗi entry là 1 micro-lesson canonical.
- `embedding` (pgvector) cho phép tìm "lỗi này tương tự lỗi đã có chưa" → tránh tạo trùng.
- `user_errors` lưu **state FSRS trên mỗi taxonomy item của mỗi user** — đây là core SRS algorithm.
- `error_occurrences` ghi từng lần lỗi xuất hiện ở submission nào — phục vụ phân tích "lỗi này lặp 4 lần trong 7 ngày".

---

### Module 3 — Lessons & Content

```mermaid
erDiagram
    error_taxonomy ||--o{ micro_lessons : "anchors"
    micro_lessons ||--o{ user_lesson_progress : "tracked by user"
    micro_lessons ||--o{ lesson_exercises : "contains"
    users ||--o{ user_lesson_progress : "completes"
    lesson_exercises ||--o{ exercise_attempts : "attempted"
    users ||--o{ exercise_attempts : "tries"

    micro_lessons {
        uuid id PK
        uuid taxonomy_id FK
        text title_vi
        text body_md "60-120s content, Vietnamese"
        jsonb examples "side-by-side wrong/right"
        text video_url "optional"
        int est_duration_sec
        text source "seed|ai_generated|human_authored"
        boolean is_published
        int version
        timestamptz created_at
    }

    lesson_exercises {
        uuid id PK
        uuid lesson_id FK
        text exercise_type "recognize|choose|produce_text|produce_speech|fill_blank"
        text stage "1|2|3 - matches review stage"
        jsonb content "prompt, options, correct_answer"
        text difficulty
        int display_order
    }

    user_lesson_progress {
        uuid id PK
        uuid user_id FK
        uuid lesson_id FK
        text status "not_started|viewed|completed|mastered"
        int times_seen
        timestamptz first_viewed_at
        timestamptz last_viewed_at
        timestamptz completed_at
    }

    exercise_attempts {
        uuid id PK
        uuid exercise_id FK
        uuid user_id FK
        uuid submission_id FK "if produce_*"
        boolean is_correct
        text user_answer
        jsonb ai_feedback
        int time_taken_ms
        timestamptz attempted_at
    }
```

**Ghi chú**: `lesson_exercises.stage` map 1-2-3 với "recognize → choose → produce". Khi tag 1 lỗi mới cho user, system sinh/lấy 3 exercises theo 3 stages → đưa vào `review_cards` (Module 4).

---

### Module 4 — SRS & Daily Review

```mermaid
erDiagram
    users ||--o{ review_cards : "owns"
    user_errors ||--|| review_cards : "1-1 SRS state"
    review_cards ||--o{ review_history : "logged"
    users ||--o{ daily_sessions : "sessions"
    daily_sessions ||--o{ session_items : "contains"

    review_cards {
        uuid id PK
        uuid user_id FK
        uuid user_error_id FK UK
        text card_type "error_review"
        float stability
        float difficulty
        int reps
        int lapses
        text state "new|learning|review|relearning"
        timestamptz due_at
        timestamptz last_review_at
    }

    review_history {
        uuid id PK
        uuid review_card_id FK
        uuid exercise_attempt_id FK
        text rating "again|hard|good|easy"
        float previous_stability
        float new_stability
        int elapsed_days
        timestamptz reviewed_at
    }

    daily_sessions {
        uuid id PK
        uuid user_id FK
        date session_date
        int target_minutes
        int actual_minutes
        int items_completed
        int new_errors_learned
        int errors_reviewed
        text status "planned|in_progress|completed|skipped"
        timestamptz started_at
        timestamptz completed_at
    }

    session_items {
        uuid id PK
        uuid session_id FK
        text item_type "new_lesson|review|output_task|roleplay"
        uuid ref_id "polymorphic to lesson/card/task"
        int display_order
        text status "pending|in_progress|completed|skipped"
        int duration_ms
        timestamptz completed_at
    }
```

**Ghi chú**: Dùng **ts-fsrs** library cho FSRS algorithm. `review_cards` là 1-1 với `user_errors` — mỗi lỗi cá nhân = 1 SRS card.

---

### Module 5 — Roleplay & Conversations

```mermaid
erDiagram
    scenario_categories ||--o{ scenarios : "groups"
    scenarios ||--o{ scenario_versions : "versioned"
    scenarios ||--o{ roleplay_sessions : "instantiated"
    users ||--o{ roleplay_sessions : "starts"
    roleplay_sessions ||--o{ roleplay_turns : "contains"
    roleplay_turns ||--o| submissions : "user turn → submission"
    roleplay_sessions ||--|| roleplay_feedback : "scored once"

    scenario_categories {
        uuid id PK
        text code UK "interview|workplace|email|customer_service|social"
        text name_vi
        text occupation_filter "dev|sales|all"
    }

    scenarios {
        uuid id PK
        uuid category_id FK
        text title_vi
        text title_en
        text description_vi
        text difficulty "beginner|intermediate|advanced"
        int target_minutes
        jsonb learning_objectives "array of strings"
        jsonb suggested_phrases
        boolean is_premium
        boolean is_published
        timestamptz created_at
    }

    scenario_versions {
        uuid id PK
        uuid scenario_id FK
        int version
        text system_prompt "for AI character"
        jsonb ai_character "name, role, personality"
        jsonb conversation_goals "what user must accomplish"
        text rubric_md "scoring rubric"
        boolean is_active
    }

    roleplay_sessions {
        uuid id PK
        uuid user_id FK
        uuid scenario_id FK
        uuid scenario_version_id FK
        text mode "text|voice"
        text status "in_progress|completed|abandoned"
        int duration_sec
        int turn_count
        timestamptz started_at
        timestamptz completed_at
    }

    roleplay_turns {
        uuid id PK
        uuid session_id FK
        int turn_index
        text speaker "user|ai"
        text content
        text audio_url
        int duration_ms
        uuid submission_id FK "null if speaker=ai"
        timestamptz spoken_at
    }

    roleplay_feedback {
        uuid id PK
        uuid session_id FK UK
        int score_overall "0-100"
        int score_pronunciation
        int score_fluency
        int score_grammar
        int score_content
        int score_structure
        text strengths_md
        text improvements_md
        jsonb errors_extracted "list of error_occurrence ids"
        text generated_by "model name + timestamp"
        timestamptz created_at
    }
```

**Ghi chú**:
- `scenario_versions` cho phép A/B test prompt mà không mất lịch sử session cũ.
- `roleplay_turns.audio_url` lưu trên R2 — TTS cache để replay không phải gen lại.
- `roleplay_feedback` là kết quả sau session — đẩy `errors_extracted` vào `error_occurrences` → vào SRS.

---

### Module 6 — Pronunciation

```mermaid
erDiagram
    phonemes ||--o{ phoneme_difficulty_vi : "annotated"
    users ||--o{ pronunciation_attempts : "submits"
    submissions ||--o{ pronunciation_attempts : "scored"
    pronunciation_attempts ||--o{ phoneme_scores : "details"
    phonemes ||--o{ phoneme_scores : "references"

    phonemes {
        uuid id PK
        text ipa UK "θ, ð, s, z, t, etc."
        text type "vowel|consonant_voiced|consonant_voiceless|diphthong"
        text place_of_articulation
        text manner_of_articulation
        text description_vi
        text mouth_diagram_url
    }

    phoneme_difficulty_vi {
        uuid id PK
        uuid phoneme_id FK UK
        int difficulty_rank "1=hardest for Vietnamese"
        text common_substitution "what Vietnamese say instead"
        text learning_tip_vi
        boolean is_priority "top 6 errors for V0.5"
    }

    pronunciation_attempts {
        uuid id PK
        uuid user_id FK
        uuid submission_id FK
        text reference_text
        text transcribed_text
        float accuracy_score "0-100, Azure API"
        float fluency_score
        float completeness_score
        float pron_score "weighted"
        jsonb raw_scoring_payload "full Azure response"
        text audio_url
        timestamptz scored_at
    }

    phoneme_scores {
        uuid id PK
        uuid attempt_id FK
        uuid phoneme_id FK
        text word "containing word"
        int position_in_word
        float accuracy_score
        text error_type "none|mispronunciation|omission|insertion"
        text expected_ipa
        text actual_ipa "best-guess from ASR"
    }
```

**Ghi chú**:
- Seed `phonemes` ~44 entries (English IPA chuẩn).
- `phoneme_difficulty_vi.is_priority` = true cho 6 âm: /θ/, /ð/, /s/-final, /z/-final, /-ed/, cluster — focus V0.5.
- `pronunciation_attempts` lưu raw Azure payload để có thể re-process khi đổi algorithm sau.

---

### Module 7 — Billing & Subscription

```mermaid
erDiagram
    plans ||--o{ subscriptions : "subscribed by"
    users ||--o{ subscriptions : "owns"
    subscriptions ||--o{ invoices : "billed via"
    users ||--o{ usage_events : "consumes"
    users ||--o| feature_entitlements : "computed"

    plans {
        uuid id PK
        text code UK "free|trial|monthly|yearly|family"
        text name_vi
        text stripe_price_id UK
        int price_cents
        text currency "VND|USD"
        text interval "month|year|once"
        jsonb features "max_minutes, roleplay_scenarios, chrome_ext..."
        boolean is_active
    }

    subscriptions {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK
        text stripe_subscription_id UK
        text stripe_customer_id
        text status "trialing|active|past_due|canceled|incomplete"
        timestamptz current_period_start
        timestamptz current_period_end
        timestamptz trial_end
        timestamptz canceled_at
        timestamptz created_at
    }

    invoices {
        uuid id PK
        uuid subscription_id FK
        text stripe_invoice_id UK
        int amount_cents
        text currency
        text status "paid|open|uncollectible|void"
        text invoice_pdf_url
        timestamptz period_start
        timestamptz period_end
        timestamptz paid_at
    }

    usage_events {
        uuid id PK
        uuid user_id FK
        text event_type "speaking_minute|roleplay_minute|llm_token|pron_check"
        int quantity
        numeric cost_usd
        jsonb metadata
        timestamptz occurred_at
    }

    feature_entitlements {
        uuid user_id PK,FK
        text plan_code
        int daily_speaking_min_limit
        int daily_roleplay_min_limit
        boolean has_chrome_ext
        boolean has_advanced_pron
        timestamptz refreshed_at
    }
```

**Ghi chú**:
- `usage_events` quan trọng cho **rate limit + chi phí real-time**: trước mỗi gọi LLM/Azure, check user đã vượt quota chưa.
- `feature_entitlements` là materialized view (refresh khi subscription change) — query nhanh hơn join `plans → subscriptions`.

---

## PHẦN 5 — POSTGRES DDL CHO CORE TABLES

Đây là DDL Drizzle-ready cho **3 bảng quan trọng nhất** (moat). Phần còn lại làm theo pattern tương tự.

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";

-- ====================================
-- error_taxonomy: bảng moat trung tâm
-- ====================================
CREATE TABLE error_categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code        TEXT UNIQUE NOT NULL,
  name_en     TEXT NOT NULL,
  name_vi     TEXT NOT NULL,
  description TEXT,
  display_order INT DEFAULT 0
);

CREATE TABLE error_taxonomy (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id          UUID NOT NULL REFERENCES error_categories(id),
  code                 TEXT UNIQUE NOT NULL,
  name_en              TEXT NOT NULL,
  name_vi              TEXT NOT NULL,
  short_explanation_vi TEXT NOT NULL,
  long_explanation_vi  TEXT,
  examples             JSONB NOT NULL DEFAULT '[]',
  common_triggers      JSONB DEFAULT '[]',
  difficulty           TEXT NOT NULL CHECK (difficulty IN ('beginner','intermediate','advanced')),
  vietnamese_specific  BOOLEAN DEFAULT FALSE,
  embedding            VECTOR(1536),
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_taxonomy_category ON error_taxonomy(category_id);
CREATE INDEX idx_taxonomy_embedding ON error_taxonomy
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ====================================
-- user_errors: FSRS state per user
-- ====================================
CREATE TABLE user_errors (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  taxonomy_id        UUID NOT NULL REFERENCES error_taxonomy(id),
  occurrence_count   INT DEFAULT 1,
  first_seen_at      TIMESTAMPTZ DEFAULT NOW(),
  last_seen_at       TIMESTAMPTZ DEFAULT NOW(),
  last_reviewed_at   TIMESTAMPTZ,
  mastery_level      TEXT DEFAULT 'unseen'
                     CHECK (mastery_level IN ('unseen','learning','reviewing','mastered')),
  fsrs_stability     REAL,
  fsrs_difficulty    REAL,
  fsrs_due_at        TIMESTAMPTZ,
  fsrs_reps          INT DEFAULT 0,
  fsrs_lapses        INT DEFAULT 0,
  UNIQUE(user_id, taxonomy_id)
);
CREATE INDEX idx_user_errors_due ON user_errors(user_id, fsrs_due_at)
  WHERE mastery_level IN ('learning','reviewing');
CREATE INDEX idx_user_errors_mastery ON user_errors(user_id, mastery_level);

-- ====================================
-- error_occurrences: log từng lần lỗi
-- ====================================
CREATE TABLE error_occurrences (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_error_id    UUID NOT NULL REFERENCES user_errors(id) ON DELETE CASCADE,
  submission_id    UUID REFERENCES submissions(id),
  wrong_text       TEXT,
  correct_text     TEXT,
  context_before   TEXT,
  context_after    TEXT,
  position_start   INT,
  position_end     INT,
  ai_explanation   TEXT,
  source           TEXT NOT NULL
                   CHECK (source IN ('writing','speaking','roleplay','exercise')),
  confidence       REAL,
  detected_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_occurrences_user_error ON error_occurrences(user_error_id);
CREATE INDEX idx_occurrences_submission ON error_occurrences(submission_id);
CREATE INDEX idx_occurrences_recent ON error_occurrences(detected_at DESC);
```

---

## PHẦN 6 — DATA FLOW QUAN TRỌNG NHẤT (Vòng lặp Lỗi)

```mermaid
sequenceDiagram
    participant U as User
    participant W as Web (Next.js)
    participant API as API Route
    participant Q as Inngest Queue
    participant LLM as OpenAI/Claude
    participant DB as Postgres

    U->>W: Submit writing/speaking
    W->>API: POST /api/submissions
    API->>DB: INSERT submissions (status=pending)
    API->>Q: enqueue "tag_errors" job
    API-->>W: 202 Accepted (submission_id)
    W-->>U: "Đang chấm..." (show loading)

    Q->>LLM: prompt: extract errors + tag taxonomy
    LLM-->>Q: JSON: [{taxonomy_code, wrong, right, explanation}]

    loop For each error
        Q->>DB: UPSERT user_errors (++count, fsrs update)
        Q->>DB: INSERT error_occurrences
        Q->>DB: UPSERT review_cards (FSRS reschedule)
    end

    Q->>DB: UPDATE submissions (status=tagged)
    Q->>W: webhook → revalidate
    W-->>U: "Bạn vừa mắc 3 lỗi. Bài học ngay?"
    U->>W: Click → micro-lesson + 3-stage review
```

**Tại sao tách async**: tag lỗi bằng LLM tốn 2–5s. Nếu sync trong request, UX tệ. Inngest cho retry + observability.

---

## PHẦN 7 — CHECKLIST KHỞI ĐỘNG (Tuần 1)

- [ ] Tạo Neon DB + bật pgvector
- [ ] Init Next.js 15 project `npx create-next-app@latest --typescript --tailwind --app`
- [ ] Install Drizzle: `npm i drizzle-orm postgres && npm i -D drizzle-kit`
- [ ] Setup Clerk Next.js SDK
- [ ] Tạo migration đầu tiên với Module 1 + 2 (users, profiles, error_taxonomy, user_errors)
- [ ] Seed 50 entries error_taxonomy bằng script (LLM gen từ research báo cáo trước)
- [ ] Setup Inngest Cloud account + Next.js integration
- [ ] Setup OpenAI API key, Anthropic API key, test prompt cho "extract errors from text"
- [ ] Setup Sentry + PostHog
- [ ] Deploy Vercel preview với DB connection
- [ ] Build /onboarding page (3 writing prompts → call LLM → render error profile)

> **Mục tiêu cuối tuần 1**: bạn (solo dev) login vào app, làm onboarding, thấy "5 lỗi tôi vừa mắc" với explanation tiếng Việt. Aha moment cho **chính bạn** trước.

---

*Hết tài liệu. Câu tiếp theo: cần mình giúp seed prompt cho error taxonomy, hay viết Drizzle schema chính xác file cho từng module, hay vẽ luôn UI mockup Daily Loop?*