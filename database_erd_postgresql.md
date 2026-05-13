# ERD PostgreSQL — AI English Coach (theo research_app_hoc_tieng_anh_ai.md)

Tài liệu mô tả **mô hình dữ liệu theo domain (bounded context)**, dễ tách module/schema và scale về sau (read replica, partition bảng log, worker AI). Bám **§8.1–8.6** của research; **bổ sung & căn chỉnh** theo `erd_demo.md` (solo MVP): **error taxonomy moat + FSRS**, **submission hub cho pipeline tag lỗi**, **daily loop**, **roleplay có version**, **pronunciation**, **billing**, **Clerk user shadow**.

## 1. Nguyên tắc thiết kế (mở rộng & scale)

| Nguyên tắc | Ghi chú PostgreSQL |
|------------|-------------------|
| **Schema theo domain** | VD: `identity`, `profile`, `taxonomy`, `curriculum`, `assessment`, `lexicon`, `grammar`, `production`, `roleplay`, `pronunciation`, `consumption`, `learning_loop`, `review`, `engagement`, `billing`, `ai`, `analytics`. Monolith trước, tách schema → dịch vụ sau. |
| **Khóa chính** | `uuid` (gen_random_uuid()) cho entity nghiệp vụ; bảng log có thể thêm `bigint` surrogate + partition theo `created_at`. |
| **Auth bên ngoài (Clerk)** | `users.clerk_user_id` UK; sync display_name/avatar từ provider; app chủ động `last_active_at`. |
| **Nội dung bài học vs cố gắng của user** | Tách rõ: `curriculum.*` (định nghĩa) vs `assessment.*` / `production.*` (instance theo user, timestamp). |
| **Taxonomy + occurrence + SRS** | Catalog `error_taxonomy` (embedding **pgvector** tìm lỗi tương tự); aggregate `user_errors` (FSRS per user+taxonomy); log chi tiết `error_occurrences`. Có thể đồng bộ với `learning_loop.mistakes` hoặc dùng view/trigger. |
| **Submission hub** | Bảng `submissions` (writing \| speaking \| roleplay_turn) làm **điểm vào** job Inngest tag lỗi; FK từ `writing_submissions` / `roleplay_turns` tới `submissions` khi cần một `submission_id` thống nhất. |
| **Mistake có nguồn đa dạng** | Nullable FK tới từng bảng nguồn + `submission_id` + `taxonomy_id` (chuẩn hóa lỗi). |
| **Skill graph** | `skill_nodes` + `user_skill_mastery`; bổ sung metrics theo taxonomy (error reduction) từ `user_errors`. |
| **Event-driven** | `learning_events` / outbox §8.4; `ai_usage_logs` + `billing.usage_events` (quota, cost). |
| **AI prompt** | `prompt_templates` versioned; `scenario_versions.system_prompt` cho A/B roleplay. |

## 2. Sơ đồ tổng quan domain

```mermaid
flowchart LR
  subgraph identity["identity"]
    U[users]
  end
  subgraph profile["profile"]
    UP[user_profiles]
    ULS[user_language_settings]
    OA[onboarding_assessments]
    UG[user_goals]
    US[user_streaks]
  end
  subgraph taxonomy["taxonomy"]
    EC[error_categories]
    ET[error_taxonomy]
    UER[user_errors]
    EO[error_occurrences]
    SUB[submissions]
  end
  subgraph curriculum["curriculum"]
    LP[learning_paths]
    L[lessons]
    LS[lesson_steps]
    E[exercises]
    CI[content_items]
    ML[micro_lessons]
    ULP[user_lesson_progress]
  end
  subgraph assessment["assessment"]
    UEA[user_exercise_attempts]
    UA[user_answers]
  end
  subgraph lexicon["lexicon"]
    VI[vocabulary_items]
    UV[user_vocabulary]
    VR[vocabulary_reviews]
  end
  subgraph grammar_dom["grammar"]
    GT[grammar_topics]
    GP[grammar_patterns]
    GE[grammar_exercises]
  end
  subgraph production["production"]
    WS[writing_submissions]
    WV[writing_versions]
    WF[writing_feedbacks]
    SS[speaking_sessions]
    SA[speaking_attempts]
    SF[speaking_feedbacks]
  end
  subgraph roleplay["roleplay"]
    SC[scenario_categories]
    SCN[scenarios]
    SV[scenario_versions]
    RS_SES[roleplay_sessions]
    RT[roleplay_turns]
    RF[roleplay_feedback]
  end
  subgraph pronunciation["pronunciation"]
    PH[phonemes]
    PDV[phoneme_difficulty_vi]
    PA[pronunciation_attempts]
    PS[phoneme_scores]
  end
  subgraph consumption["consumption"]
    RS[reading_sessions]
    LAS[listening_attempts]
  end
  subgraph learning_loop["learning_loop"]
    M[mistakes]
    MR[mistake_reviews]
    MN[mini_lessons]
    SM[user_skill_mastery]
    SN[skill_nodes]
  end
  subgraph review["review"]
    RC[review_cards]
    RH[review_history]
    DS[daily_sessions]
    SI[session_items]
  end
  subgraph billing["billing"]
    PL[plans]
    SUBS[subscriptions]
    INV[invoices]
    UE[usage_events]
    FE[feature_entitlements]
  end
  subgraph ai["ai"]
    PT[prompt_templates]
    AC[ai_conversations]
    AM[ai_messages]
    AUL[ai_usage_logs]
  end
  subgraph analytics["analytics"]
    LE[learning_events]
  end
  U --> UP
  U --> ULS
  U --> OA
  U --> UG
  U --> US
  EC --> ET
  ET --> UER
  UER --> EO
  U --> UER
  SUB --> EO
  U --> SUB
  LP --> L --> LS --> E
  CI --> LS
  ET --> ML
  U --> ULP
  ML --> ULP
  U --> UEA --> UA
  E --> UEA
  U --> WS --> WV --> WF
  U --> SS --> SA --> SF
  WS --> SUB
  SA --> SUB
  SC --> SCN --> SV
  SCN --> RS_SES
  SV --> RS_SES
  RS_SES --> RT
  RS_SES --> RF
  RT --> SUB
  PH --> PDV
  U --> PA
  PA --> PS
  PH --> PS
  U --> RS
  U --> LAS
  CI --> RS
  CI --> LAS
  UER --> RC
  RC --> RH
  U --> DS
  DS --> SI
  PL --> SUBS
  U --> SUBS
  SUBS --> INV
  U --> UE
  U --> FE
  UA --> M
  WF --> M
  SF --> M
  EO --> M
  M --> MR
  M --> MN
  U --> SM
  SN --> SM
  VI --> UV
  UV --> VR
  GT --> GP
  GP --> GE
  U --> AC --> AM
  U --> AUL
  U --> LE
```

## 3. ERD chi tiết theo domain

### 3.1 `identity` + `profile`

```mermaid
erDiagram
  users {
    uuid id PK
    text clerk_user_id UK "Clerk; null nếu auth khác"
    citext email UK
    text display_name
    text avatar_url
    text locale "default vi-VN"
    text timezone "Asia/Ho_Chi_Minh"
    text password_hash "null nếu OAuth/Clerk-only"
    timestamptz created_at
    timestamptz updated_at
    timestamptz last_active_at
    boolean is_admin
  }
  user_profiles {
    uuid user_id PK,FK
    text cefr_level "A1–C2 estimated"
    text native_language "default vi"
    text occupation "dev|sales|pm|…|other"
    text learning_goal "toeic|ielts|workplace|general|…"
    int target_score "TOEIC 800, band IELTS…"
    date target_date
    jsonb interests "topics[]; mở rộng không migrate"
    jsonb preferences "niche paths, UI flags"
    timestamptz onboarded_at
    timestamptz updated_at
  }
  onboarding_assessments {
    uuid id PK
    uuid user_id FK
    jsonb writing_responses "{prompt, response}[] V0.1 diagnostic"
    jsonb speaking_responses "{prompt, audio_url, transcript}[]"
    jsonb diagnostic_result "snapshot error_profile ban đầu"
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
  user_language_settings {
    uuid user_id PK,FK
    text target_language "en"
    text explanation_language "vi"
    text ui_locale
    timestamptz updated_at
  }
  users ||--|| user_profiles : has
  users ||--|| user_language_settings : has
  users ||--o| onboarding_assessments : diagnostic
  users ||--o{ user_goals : sets
  users ||--o| user_streaks : tracks
```

### 3.2 `curriculum` — path, lesson, bước, bài tập, content reading/listening

```mermaid
erDiagram
  learning_paths {
    uuid id PK
    text slug UK
    text title
    text niche "english_for_it, ielts…"
    text cefr_min
    text cefr_max
    int sort_order
    timestamptz published_at
  }
  lessons {
    uuid id PK
    uuid path_id FK
    text slug
    text title
    int sort_order
    text skill_focus "reading|listening|…"
  }
  lesson_steps {
    uuid id PK
    uuid lesson_id FK
    text step_type "instruction|exercise|output_task"
    int sort_order
    uuid content_item_id FK "nullable"
    uuid exercise_id FK "nullable"
    jsonb step_payload "config UI, AI"
  }
  exercises {
    uuid id PK
    text exercise_type "mcq|gap_fill|reading_quiz|dictation|shadowing"
    text title
    jsonb content "stimulus, đáp án, rubric"
    uuid grammar_pattern_id FK "nullable"
    timestamptz created_at
  }
  content_items {
    uuid id PK
    text kind "reading_passage|audio|video|rich_text"
    text title
    text cefr_level
    jsonb body "paragraphs, timing, transcript refs"
    uuid audio_asset_id FK "nullable, media layer"
    text source_attribution
    timestamptz created_at
  }
  learning_paths ||--o{ lessons : contains
  lessons ||--o{ lesson_steps : has
  lesson_steps }o--o| content_items : uses
  lesson_steps }o--o| exercises : uses
```

**`micro_lessons` + `user_lesson_progress`** (bài nhỏ neo theo taxonomy, có thể seed/AI; liên kết `taxonomy_id` → bả trong §3.11):

```mermaid
erDiagram
  micro_lessons {
    uuid id PK
    uuid taxonomy_id FK "nullable: neo error_taxonomy"
    text title_vi
    text body_md "60–120s, tiếng Việt"
    jsonb examples "wrong/right side-by-side"
    text video_url
    int est_duration_sec
    text source "seed|ai_generated|human_authored"
    boolean is_published
    int version
    timestamptz created_at
  }
  user_lesson_progress {
    uuid id PK
    uuid user_id FK
    uuid lesson_id FK "→ micro_lessons.id"
    text status "not_started|viewed|completed|mastered"
    int times_seen
    timestamptz first_viewed_at
    timestamptz last_viewed_at
    timestamptz completed_at
  }
  users ||--o{ user_lesson_progress : completes
  micro_lessons ||--o{ user_lesson_progress : progress
```

### 3.3 `assessment` — lượt làm bài & câu trả lời (Reading/Grammar MCQ…)

```mermaid
erDiagram
  user_exercise_attempts {
    uuid id PK
    uuid user_id FK
    uuid exercise_id FK
    uuid lesson_step_id FK "nullable"
    text status "in_progress|submitted|graded"
    int score_percent
    jsonb metadata "time_spent_ms, speed_reading"
    timestamptz started_at
    timestamptz submitted_at
  }
  user_answers {
    uuid id PK
    uuid attempt_id FK
    text question_key "stable id trong exercise JSON"
    jsonb answer_payload
    boolean is_correct
    jsonb ai_explanation_snapshot "optional"
    timestamptz created_at
  }
  user_exercise_attempts ||--o{ user_answers : has
```

### 3.4 `lexicon` — từ chuẩn + user + SRS (Active Vocabulary)

```mermaid
erDiagram
  vocabulary_items {
    uuid id PK
    text lemma UK "normalized"
    text ipa
    text cefr_level
    jsonb senses "nghĩa VI, ví dụ, collocation"
    timestamptz created_at
  }
  user_vocabulary {
    uuid id PK
    uuid user_id FK
    uuid vocabulary_item_id FK
    text state "seen|recognized|recalled|used|mastered"
    text source_kind "reading|listening|writing|speaking|manual|import"
    uuid source_ref_id "nullable: session/submission id"
    timestamptz first_seen_at
    timestamptz last_used_at
    int correct_use_count
  }
  vocabulary_reviews {
    uuid id PK
    uuid user_vocabulary_id FK
    timestamptz due_at
    text srs_stage "sm2|fsrs|custom"
    float fsrs_stability "nullable; ts-fsrs"
    float fsrs_difficulty
    int fsrs_reps
    int fsrs_lapses
    timestamptz last_reviewed_at
    jsonb review_stats
  }
  vocabulary_items ||--o{ user_vocabulary : tracked_by
  user_vocabulary ||--o{ vocabulary_reviews : schedules
```

### 3.5 `grammar` — chủ đề, pattern, bài tập

```mermaid
erDiagram
  grammar_topics {
    uuid id PK
    text slug UK
    text title
    text cefr_level
    int sort_order
  }
  grammar_patterns {
    uuid id PK
    uuid topic_id FK
    text code UK "subject_verb_agreement…"
    text rule_summary
    jsonb examples
    jsonb common_mistakes_vi
  }
  grammar_exercises {
    uuid id PK
    uuid pattern_id FK
    uuid exercise_id FK "liên kết assessment.exercises"
  }
  grammar_topics ||--o{ grammar_patterns : groups
  grammar_patterns ||--o{ grammar_exercises : drills
```

### 3.6 `production` — Writing & Speaking (version, feedback)

```mermaid
erDiagram
  writing_submissions {
    uuid id PK
    uuid user_id FK
    uuid unified_submission_id FK "nullable → submissions; pipeline tag lỗi"
    uuid prompt_id FK "nullable: lesson/link đến task"
    text status "draft|submitted|graded|tagging|tagged"
    timestamptz created_at
  }
  writing_versions {
    uuid id PK
    uuid submission_id FK
    int version_no
    text body
    jsonb editor_state
    timestamptz created_at
  }
  writing_feedbacks {
    uuid id PK
    uuid version_id FK
    jsonb scores "cefr_dim, ielts_like"
    text corrected_text
    text explanation_vi
    jsonb structured_issues "grammar|vocab|tone"
    uuid ai_usage_log_id FK "nullable"
    timestamptz created_at
  }
  speaking_sessions {
    uuid id PK
    uuid user_id FK
    text scenario "roleplay client_meeting…"
    uuid lesson_step_id FK "nullable"
    text status
    timestamptz started_at
    timestamptz ended_at
  }
  speaking_attempts {
    uuid id PK
    uuid session_id FK
    int turn_index
    text user_transcript
    text audio_url "nullable"
    jsonb asr_metadata
    timestamptz created_at
  }
  speaking_feedbacks {
    uuid id PK
    uuid attempt_id FK
    jsonb scores "fluency|pronunciation|grammar…"
    text corrected_text
    text more_natural_text "AI replay §6.7"
    text explanation_vi
    uuid ai_usage_log_id FK "nullable"
    timestamptz created_at
  }
  writing_submissions ||--o{ writing_versions : has
  writing_versions ||--o{ writing_feedbacks : receives
  speaking_sessions ||--o{ speaking_attempts : has
  speaking_attempts ||--o{ speaking_feedbacks : receives
```

### 3.7 `consumption` — Reading session / Listening attempt (input → output loop)

```mermaid
erDiagram
  reading_sessions {
    uuid id PK
    uuid user_id FK
    uuid content_item_id FK
    jsonb layers_state "deep_reading layers 1–5"
    int time_spent_ms
    timestamptz started_at
    timestamptz completed_at
  }
  listening_attempts {
    uuid id PK
    uuid user_id FK
    uuid content_item_id FK
    text mode "dictation|shadowing|comprehension"
    jsonb user_transcript_or_gaps
    jsonb xray_analysis "listening x-ray §4.3"
    timestamptz created_at
  }
  content_items ||--o{ reading_sessions : read_in
  content_items ||--o{ listening_attempts : practiced_in
```

### 3.8 `learning_loop` — Mistake Notebook 2.0, ôn lịch, skill graph

```mermaid
erDiagram
  users {
    uuid id PK
  }
  skill_nodes {
    uuid id PK
    text skill "reading|listening|speaking|writing|vocabulary|grammar|pronunciation"
    text subskill "main_idea|dictation|fluency|…"
    text code UK "composite key human readable"
  }
  user_skill_mastery {
    uuid id PK
    uuid user_id FK
    uuid skill_node_id FK
    numeric mastery_score "0–100"
    int evidence_count
    timestamptz updated_at
  }
  mistakes {
    uuid id PK
    uuid user_id FK
    uuid taxonomy_id FK "nullable → error_taxonomy; chuẩn hóa moat"
    uuid user_error_id FK "nullable → user_errors; FSRS aggregate"
    uuid error_occurrence_id FK "nullable → error_occurrences; log chi tiết"
    uuid submission_id FK "nullable → submissions"
    text skill_type
    text error_type
    uuid grammar_pattern_id FK "nullable"
    uuid vocabulary_item_id FK "nullable"
    text original_text
    text corrected_text
    text explanation_vi
    text context_before
    text context_after
    int position_start "nullable"
    int position_end "nullable"
    float confidence "0–1 LLM"
    text source_kind "reading|listening|writing|speaking|grammar_exercise|import|roleplay|exercise"
    uuid user_answer_id FK "nullable"
    uuid writing_feedback_id FK "nullable"
    uuid speaking_feedback_id FK "nullable"
    uuid listening_attempt_id FK "nullable"
    jsonb mastery_impact "delta theo skill_node"
    timestamptz next_review_at
    text status "open|resolved|superseded"
    timestamptz created_at
  }
  mistake_reviews {
    uuid id PK
    uuid mistake_id FK
    timestamptz scheduled_for
    timestamptz reviewed_at
    boolean user_corrected
    jsonb review_task_payload
  }
  mini_lessons {
    uuid id PK
    uuid mistake_id FK "nullable"
    uuid micro_lesson_id FK "nullable → micro_lessons nếu gán bài catalog"
    uuid taxonomy_id FK "nullable"
    uuid grammar_pattern_id FK "nullable"
    uuid vocabulary_item_id FK "nullable"
    jsonb lesson_plan "AI-generated steps"
    text source "mistake_engine|manual"
    timestamptz created_at
  }
  users ||--o{ user_skill_mastery : tracks
  skill_nodes ||--o{ user_skill_mastery : defines
  users ||--o{ mistakes : owns
  mistakes ||--o{ mistake_reviews : schedule
  mistakes ||--o{ mini_lessons : spawns
```

### 3.9 `ai` — hội thoại, prompt template, usage log

```mermaid
erDiagram
  prompt_templates {
    uuid id PK
    text feature_key UK "writing_feedback|explain_answer|roleplay"
    int version
    text model_hint
    jsonb template_body "messages, variables"
    boolean is_active
    timestamptz created_at
  }
  ai_conversations {
    uuid id PK
    uuid user_id FK
    text channel "tutor|roleplay|explain"
    uuid context_ref_id "nullable"
    text context_kind
    timestamptz started_at
  }
  ai_messages {
    uuid id PK
    uuid conversation_id FK
    text role "system|user|assistant|tool"
    jsonb content
    uuid prompt_template_id FK "nullable"
    int token_prompt
    int token_completion
    timestamptz created_at
  }
  ai_usage_logs {
    id bigint PK
    uuid user_id FK
    text feature
    text model
    text provider "openai|anthropic|azure|…"
    int prompt_tokens
    int completion_tokens
    int total_tokens
    numeric cost_estimate
    int latency_ms
    text status
    text idempotency_key UK "nullable; chống double-charge job"
    uuid submission_id FK "nullable; gắn cost theo submission"
    timestamptz created_at
  }
  ai_conversations ||--o{ ai_messages : contains
```

### 3.10 `taxonomy` — error moat, `user_errors` FSRS, `error_occurrences`

*Bổ sung từ `erd_demo.md`: catalog chuẩn + embedding tìm lỗi tương tự; aggregate mỗi cặp (user, taxonomy) cho SRS; log từng lần bắt được.*

```mermaid
erDiagram
  users {
    uuid id PK
  }
  submissions {
    uuid id PK
  }
  error_categories {
    uuid id PK
    text code UK "pronunciation|grammar|vocabulary|…"
    text name_en
    text name_vi
    text description
    int display_order
  }
  error_taxonomy {
    uuid id PK
    uuid category_id FK
    text code UK "PRON_TH_VOICELESS, GRAM_PAST_IRREG, …"
    text name_en
    text name_vi
    text short_explanation_vi
    text long_explanation_vi
    jsonb examples "{wrong, right, context}[]"
    jsonb common_triggers "phonemes, structures…"
    text difficulty "beginner|intermediate|advanced"
    boolean vietnamese_specific
    vector embedding "pgvector 1536; IVFFLAT / HNSW"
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
    uuid submission_id FK "nullable"
    text wrong_text
    text correct_text
    text context_before
    text context_after
    int position_start
    int position_end
    text ai_explanation
    text source "writing|speaking|roleplay|exercise"
    float confidence
    timestamptz detected_at
  }
  error_categories ||--o{ error_taxonomy : groups
  error_taxonomy ||--o{ user_errors : instantiated
  users ||--o{ user_errors : owns
  user_errors ||--o{ error_occurrences : logs
  submissions ||--o{ error_occurrences : produces
```

- **Ràng buộc**: `UNIQUE(user_id, taxonomy_id)` trên `user_errors`.
- **Index**: `(user_id, fsrs_due_at)` partial `WHERE mastery_level IN ('learning','reviewing')`; `error_taxonomy` embedding index theo `vector_cosine_ops`.

### 3.11 `submissions` — hub cho pipeline tag lỗi bất đồng bộ (Inngest)

```mermaid
erDiagram
  submissions {
    uuid id PK
    uuid user_id FK
    text type "writing|speaking|roleplay_turn"
    text status "pending|tagged|failed"
    text prompt "yêu cầu gốc"
    text user_response "text hoặc transcript"
    text audio_url "R2/S3 nếu speaking"
    jsonb ai_feedback "kết quả tổng hợp"
    int word_count
    int duration_ms
    timestamptz created_at
  }
  users ||--o{ submissions : creates
```

- Gắn **một chiều** từ `writing_submissions.unified_submission_id`, `speaking_attempts` (thêm cột tương tự nếu cần), `roleplay_turns.submission_id` (xem §3.13).
- Worker: LLM extract → `UPSERT user_errors` + `INSERT error_occurrences` + `UPSERT review_cards`.

### 3.12 `review` — thẻ SRS lỗi, lịch sử ôn, daily loop

```mermaid
erDiagram
  users {
    uuid id PK
  }
  user_errors {
    uuid id PK
  }
  review_cards {
    uuid id PK
    uuid user_id FK
    uuid user_error_id FK UK "1-1 mỗi user_error một card"
    text card_type "error_review|vocab|grammar_drill"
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
    uuid exercise_attempt_id FK "nullable → assessment"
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
    uuid ref_id "polymorphic lesson/card/task"
    int display_order
    text status "pending|in_progress|completed|skipped"
    int duration_ms
    timestamptz completed_at
  }
  users ||--o{ review_cards : owns
  user_errors ||--o| review_cards : schedules
  review_cards ||--o{ review_history : audit
  users ||--o{ daily_sessions : plans
  daily_sessions ||--o{ session_items : queue
```

- **`mistake_reviews`** (§3.8) có thể map sang `review_history` khi thống nhất một engine SRS; hoặc giữ song song: vocab SRS trong `vocabulary_reviews`, lỗi taxonomy trong `review_cards`.

### 3.13 `roleplay` — kịch bản versioned, session, turn, feedback

```mermaid
erDiagram
  scenario_categories {
    uuid id PK
    text code UK "interview|workplace|email|…"
    text name_vi
    text occupation_filter "dev|sales|all"
  }
  scenarios {
    uuid id PK
    uuid category_id FK
    text title_vi
    text title_en
    text description_vi
    text difficulty
    int target_minutes
    jsonb learning_objectives
    jsonb suggested_phrases
    boolean is_premium
    boolean is_published
    timestamptz created_at
  }
  scenario_versions {
    uuid id PK
    uuid scenario_id FK
    int version
    text system_prompt
    jsonb ai_character
    jsonb conversation_goals
    text rubric_md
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
    uuid submission_id FK "nullable user turn → submissions"
    timestamptz spoken_at
  }
  roleplay_feedback {
    uuid id PK
    uuid session_id FK UK
    int score_overall
    int score_pronunciation
    int score_fluency
    int score_grammar
    int score_content
    int score_structure
    text strengths_md
    text improvements_md
    jsonb errors_extracted "error_occurrence ids"
    text generated_by
    timestamptz created_at
  }
  scenario_categories ||--o{ scenarios : groups
  scenarios ||--o{ scenario_versions : versions
  scenarios ||--o{ roleplay_sessions : runs
  scenario_versions ||--o{ roleplay_sessions : uses_prompt
  roleplay_sessions ||--o{ roleplay_turns : has
  roleplay_sessions ||--|| roleplay_feedback : summary
```

- Liên hệ `production.speaking_sessions`: có thể gắn `roleplay_sessions.id` vào `speaking_sessions` qua cột tùy chọn sau (đồng nhất voice practice).

### 3.14 `pronunciation` — phoneme catalog, Azure payload, điểm theo âm

```mermaid
erDiagram
  users {
    uuid id PK
  }
  submissions {
    uuid id PK
  }
  phonemes {
    uuid id PK
    text ipa UK
    text type "vowel|consonant_voiced|…"
    text place_of_articulation
    text manner_of_articulation
    text description_vi
    text mouth_diagram_url
  }
  phoneme_difficulty_vi {
    uuid id PK
    uuid phoneme_id FK UK
    int difficulty_rank "1 = khó nhất với người Việt"
    text common_substitution
    text learning_tip_vi
    boolean is_priority "top 6 V0.5"
  }
  pronunciation_attempts {
    uuid id PK
    uuid user_id FK
    uuid submission_id FK
    text reference_text
    text transcribed_text
    float accuracy_score
    float fluency_score
    float completeness_score
    float pron_score
    jsonb raw_scoring_payload "Azure / provider"
    text audio_url
    timestamptz scored_at
  }
  phoneme_scores {
    uuid id PK
    uuid attempt_id FK
    uuid phoneme_id FK
    text word
    int position_in_word
    float accuracy_score
    text error_type "none|mispronunciation|omission|insertion"
    text expected_ipa
    text actual_ipa
  }
  phonemes ||--o{ phoneme_difficulty_vi : annotated
  submissions ||--o{ pronunciation_attempts : scored
  users ||--o{ pronunciation_attempts : submits
  pronunciation_attempts ||--o{ phoneme_scores : breakdown
  phonemes ||--o{ phoneme_scores : ref
```

### 3.15 `billing` — Stripe, quota, usage

```mermaid
erDiagram
  users {
    uuid id PK
  }
  plans {
    uuid id PK
    text code UK "free|trial|monthly|yearly|family"
    text name_vi
    text stripe_price_id UK
    int price_cents
    text currency "VND|USD"
    text interval "month|year|once"
    jsonb features "max_minutes, scenarios…"
    boolean is_active
  }
  subscriptions {
    uuid id PK
    uuid user_id FK
    uuid plan_id FK
    text stripe_subscription_id UK
    text stripe_customer_id
    text status "trialing|active|past_due|canceled|…"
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
    text status "paid|open|…"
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
    uuid user_id PK FK
    text plan_code
    int daily_speaking_min_limit
    int daily_roleplay_min_limit
    boolean has_advanced_pron
    timestamptz refreshed_at
  }
  plans ||--o{ subscriptions : offers
  users ||--o{ subscriptions : pays
  users ||--o{ usage_events : consumes
  subscriptions ||--o{ invoices : billed
  users ||--|| feature_entitlements : materialized
```

- `feature_entitlements` nên refresh khi webhook Stripe thay đổi subscription (không nhất thiết lưu bảng — có thể là **materialized view**).

### 3.16 `analytics` — learning events (§8.4)

```mermaid
erDiagram
  learning_events {
    bigint id PK
    uuid user_id FK
    text event_type "AnswerSubmitted|MistakeCreated|…"
    uuid aggregate_id "nullable"
    text aggregate_type
    jsonb payload
    timestamptz occurred_at
    text correlation_id
  }
```

## 4. Quan hệ chéo domain (tóm tắt FK)

- **Taxonomy loop**: `submissions` → job LLM → `error_occurrences` → `user_errors` → `review_cards` / `mistakes` (đồng bộ hoặc view).
- `mistakes.taxonomy_id` / `error_occurrence_id` / `user_error_id` liên kết **journal hiển thị** với **moat taxonomy** và **FSRS**.
- `mistakes` ↔ `user_answers`, `writing_feedbacks`, `speaking_feedbacks`, `listening_attempts`, `submission_id`.
- `writing_submissions.unified_submission_id` → `submissions` cho async tagging.
- `writing_feedbacks` / `speaking_feedbacks` → `ai_usage_logs` (truy vết chi phí/latency); có thể gắn `ai_usage_logs.submission_id`.
- `roleplay_feedback.errors_extracted` → `error_occurrences` / `user_errors`.
- `pronunciation_attempts.submission_id` → cùng hub với speaking.
- `user_vocabulary.source_ref_id` + `source_kind` (hoặc FK cụ thể).
- `lesson_steps.step_type = output_task` → `writing_submissions` / `speaking_sessions` / `roleplay_sessions` qua `lesson_step_id` hoặc `session_items.ref_id`.

## 5. Gợi ý index & scale sau này

- `(user_id, next_review_at)` trên `mistakes`, `(user_id, due_at)` trên `vocabulary_reviews` và `review_cards`.
- `(user_id, fsrs_due_at)` trên `user_errors` (partial).
- `(user_id, occurred_at)` trên `learning_events`, `usage_events`; partition monthly khi lớn.
- `(user_id, created_at DESC)` trên `ai_usage_logs`, `submissions` + **partition by range** (`created_at`).
- **pgvector**: `CREATE INDEX … ON error_taxonomy USING hnsw (embedding vector_cosine_ops)` (PG16+) hoặc IVFFLAT.
- JSONB: GIN có chọn lọc trên `exercises.content`, `mistakes.mastery_impact` nếu query pattern rõ.

## 6. Mapping nhanh research §8.1 + erd_demo → bảng

| Nguồn | Entity | Bảng đề xuất |
|--------|--------|--------------|
| Research §8.1 | User / Profile / Settings | `identity.users`, `profile.user_profiles`, `user_language_settings` |
| erd_demo | Clerk shadow, streak, goals, diagnostic | `users.*`, `user_streaks`, `user_goals`, `onboarding_assessments` |
| Research §8.1 | Lesson / Step / Exercise | `curriculum.*` |
| erd_demo | Micro lesson catalog + progress | `micro_lessons`, `user_lesson_progress` |
| Research §8.1 | UserAnswer | `assessment.user_answers` |
| Research + demo | Error taxonomy / FSRS / occurrences | `taxonomy.*`, `submissions` |
| Research §8.1 | Mistake / MistakeReview | `learning_loop.mistakes`, `mistake_reviews` + đồng bộ `error_occurrences` |
| erd_demo | Review cards / daily loop | `review_cards`, `review_history`, `daily_sessions`, `session_items` |
| Research §8.1 | Vocabulary + SRS | `lexicon.*` (+ FSRS field trên `vocabulary_reviews`) |
| Research §8.1 | Grammar* | `grammar.*` |
| Research §8.1 | Writing / Speaking | `production.*` + `submissions` |
| erd_demo | Roleplay | `roleplay.*` |
| erd_demo | Pronunciation | `pronunciation.*` |
| erd_demo | Billing / quota | `billing.*` |
| Research §8.1 | SkillMastery | `skill_nodes`, `user_skill_mastery` |
| Research §8.1 | AI + usage | `ai.*` |
| Research §8.4 | Events | `learning_events` |

## 7. Ghi chú tích hợp `mistakes` vs `error_occurrences`

- **Triển khai gọn (solo)**: coi `error_occurrences` là **SOT** sau khi job chạy; `mistakes` là **view** hoặc bảng đệ quy sync để UI research (Mistake Notebook) không đổi.
- **Triển khai đầy đủ**: một bảng duy nhất (`error_occurrences`) + `mistakes` bỏ; hoặc giữ `mistakes` cho lỗi “chưa taxonomy”/manual trước khi map `taxonomy_id`.

---

*Tài liệu là bản thiết kế logic; khi implement có thể đổi tên theo Drizzle/Prisma nhưng nên **giữ ranh giới domain** và **hub `submissions` + taxonomy** để scale pipeline AI.*

