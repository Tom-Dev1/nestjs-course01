# Research: AI English Learning App

**Phân tích thị trường, chức năng theo kỹ năng, khoảng trống sản phẩm và ý tưởng chức năng đột phá**  
Ngày tạo: 05/05/2026

> **Định hướng sản phẩm đề xuất**  
> Không nên làm một bản clone của Duolingo. Hướng khác biệt tốt hơn là **AI English Coach cho người Việt**: học theo lỗi sai cá nhân, dùng tiếng Anh trong công việc thật, và biến mỗi lỗi thành mini lesson + bài ôn + speaking/writing task.

---

## Mục lục

1. [Executive summary](#1-executive-summary)
2. [Bức tranh thị trường hiện tại](#2-bức-tranh-thị-trường-hiện-tại)
3. [Bảng so sánh sản phẩm nổi bật](#3-bảng-so-sánh-sản-phẩm-nổi-bật)
4. [Phân tích theo từng kỹ năng](#4-phân-tích-theo-từng-kỹ-năng)
5. [Khoảng trống thị trường](#5-khoảng-trống-thị-trường)
6. [Ý tưởng chức năng đột phá](#6-ý-tưởng-chức-năng-đột-phá)
7. [MVP đề xuất cho solo builder](#7-mvp-đề-xuất-cho-solo-builder)
8. [Kiến trúc dữ liệu/AI nên chuẩn bị](#8-kiến-trúc-dữ-liệuai-nên-chuẩn-bị)
9. [Roadmap triển khai](#9-roadmap-triển-khai)
10. [Nguồn tham khảo](#10-nguồn-tham-khảo)

---

## 1. Executive summary

Thị trường app học tiếng Anh đã có nhiều sản phẩm mạnh, nhưng phần lớn chỉ mạnh ở một mảng: **gamification, speaking, flashcard, reading immersion, writing correction hoặc exam prep**.

Cơ hội cho app của bạn là xây dựng một hệ thống “one for all” nhưng **không dàn trải**. Trọng tâm nên là vòng lặp:

```txt
Học
→ Sai
→ AI giải thích lỗi
→ Lưu mistake
→ Tạo mini lesson
→ Luyện lại
→ Dùng lại trong speaking/writing
→ Đo tiến bộ
→ Cá nhân hóa bài tiếp theo
```

> **Kết luận lớn**  
> Sản phẩm đột phá không phải là thêm chatbot AI vào app. Sản phẩm đột phá là hệ thống tự biết user sai gì, vì sao sai, cần học lại gì, và buộc user dùng lại kiến thức đó trong reading, listening, speaking, writing.

### Chiến lược positioning

| Không nên định vị | Nên định vị |
|---|---|
| Another Duolingo clone | AI English Coach for Vietnamese learners who want to use English in real work |
| App học bài rời rạc | App học theo lỗi sai cá nhân |
| App chỉ có chatbot AI | App có AI gắn vào từng kỹ năng, từng lỗi, từng bài ôn |

**USP đề xuất:**

> Học tiếng Anh theo lỗi sai cá nhân, không học lan man.

**Niche tốt:**

- English for Work
- English for IT
- English for outsourcing teams
- English for client communication
- English for interview
- English for daily standup/product demo/client meeting

---

## 2. Bức tranh thị trường hiện tại

### 2.1 Nhóm học tổng quát

| Sản phẩm | Điểm mạnh | Khoảng trống |
|---|---|---|
| Duolingo | Gamification, streak, lesson path, bài học ngắn, AI Roleplay, Explain My Answer | Có thể thiếu chiều sâu theo nghề nghiệp và lỗi cá nhân |
| Busuu | Lesson theo level, community correction, AI Conversations | Chưa phải hệ thống mistake-to-course mạnh |
| Babbel | Lesson ngắn, giao tiếp thực tế, speech recognition | Ít cá nhân hóa theo workflow công việc cụ thể |
| Memrise | Video người bản xứ, smart review, AI language partner/buddies | Chưa nối đủ sâu với learning path theo lỗi |

**Nhận xét:** nhóm này giúp người học bắt đầu dễ, tạo thói quen tốt, nhưng thường chưa có hệ thống **học theo lỗi cá nhân sâu**.

### 2.2 Nhóm speaking/pronunciation

| Sản phẩm | Điểm mạnh | Khoảng trống |
|---|---|---|
| ELSA Speak | Pronunciation, speaking feedback, word stress, roleplay | Có thể chưa mạnh reading/writing/vocab lifecycle |
| Speak | Voice-first, AI speaking tutor, roleplay | Cạnh tranh mạnh, cần niche rõ nếu muốn khác biệt |
| Busuu/Duolingo/Babbel | Có speaking hoặc roleplay AI ở nhiều mức | Feedback chưa luôn biến thành bài học cá nhân |

**Nhận xét:** speaking đang là vùng AI cạnh tranh mạnh. Cơ hội của bạn là **không chỉ cho user nói**, mà biến lỗi nói thành grammar/vocab/pronunciation review.

### 2.3 Nhóm reading/listening qua content thật

| Sản phẩm | Điểm mạnh | Khoảng trống |
|---|---|---|
| LingQ | Reading/listening immersion, highlight từ, lưu từ | Chưa tối ưu output speaking/writing bắt buộc |
| Readlang | Click-to-translate, tạo flashcard | Chưa phải full learning path |
| Lingopie | Video/subtitle, click word, flashcard, quizzes | Chưa chuyển hóa đủ thành skill graph cá nhân |

**Nhận xét:** immersion tốt, nhưng thường chưa khép kín vòng lặp **input → output → feedback → review**.

### 2.4 Nhóm writing

| Sản phẩm | Điểm mạnh | Khoảng trống |
|---|---|---|
| Cambridge Write & Improve | Writing task, CEFR feedback, retry | Ít nối sang speaking/vocab/grammar cá nhân |
| Grammarly | Grammar, clarity, tone, rewrite, AI writing assistant | Thiên về productivity hơn learning path |

**Nhận xét:** công cụ writing sửa bài tốt, nhưng chưa chắc dạy lại có hệ thống theo lỗi lặp lại của từng user.

### 2.5 Nhóm exam prep

| Sản phẩm | Điểm mạnh | Khoảng trống |
|---|---|---|
| British Council IELTS | Practice tests và tài liệu cho 4 kỹ năng | Ít cá nhân hóa sâu theo nguyên nhân sai |
| ETS TOEIC | TOEIC tests, workplace scenarios, score report | Người học vẫn cần coach để biết nên sửa gì trước |
| ReadTheory | Adaptive reading comprehension | Tập trung reading, chưa phải one-for-all English coach |

---

## 3. Bảng so sánh sản phẩm nổi bật

| Sản phẩm | Mạnh ở đâu | Điểm tốt | Khoảng trống/cơ hội |
|---|---|---|---|
| Duolingo | Gamification, lesson path, streak, roleplay/explain AI | Dễ bắt đầu, vui, giữ thói quen học tốt | Có thể thiếu chiều sâu theo nghề nghiệp và lỗi cá nhân |
| Busuu | Lesson theo level, community, AI Conversations | Có feedback và social correction | Chưa phải hệ thống mistake-to-course mạnh |
| Babbel | Conversation, lesson ngắn, speech recognition | Thực dụng, giao tiếp đời sống | Ít cá nhân hóa theo workflow công việc cụ thể |
| ELSA Speak | Pronunciation, speaking feedback, roleplay | Rất mạnh phát âm và speaking | Có thể chưa mạnh reading/writing/vocab lifecycle |
| Speak | AI speaking tutor, live roleplay | Voice-first, phản hồi nhanh | Cần niche rõ nếu cạnh tranh |
| LingQ | Reading/listening immersion, save words | Học qua content thật | Chưa tối ưu output speaking/writing bắt buộc |
| Readlang | Click-to-translate, flashcards | Đọc nhanh, lưu từ tiện | Chưa phải full learning path |
| Lingopie | Video/subtitle, click word, flashcard | Immersion qua phim/video tốt | Chưa chuyển hóa đủ thành skill graph cá nhân |
| Grammarly | Writing correction, tone, clarity, rewrite | Sửa writing rất mạnh | Thiên về productivity hơn learning path |
| Cambridge Write & Improve | Writing task, CEFR feedback, retry | Uy tín, hữu ích cho writing | Ít nối sang speaking/vocab/grammar cá nhân |
| Quizlet/Anki | Flashcard, spaced repetition | Ôn tập mạnh | Dễ học từ rời rạc, thiếu active usage |

---

## 4. Phân tích theo từng kỹ năng

## 4.1 Reading

### Reading cần những gì?

- Bài đọc theo CEFR A1-C2 hoặc level tương đương
- Chủ đề theo sở thích/nghề nghiệp: IT, business, daily life, IELTS
- Highlight từ mới và cụm từ quan trọng
- Click để xem nghĩa, phát âm, ví dụ, collocation
- Câu hỏi comprehension
- Câu hỏi main idea/detail/inference
- Câu hỏi vocabulary in context
- Tóm tắt bài đọc ở nhiều level
- Lưu từ/cụm từ vào flashcard
- Theo dõi tốc độ đọc, độ hiểu và dạng câu hỏi hay sai

### AI có thể cải thiện Reading như thế nào?

- Giải thích đoạn khó bằng tiếng Việt
- Tóm tắt bài theo level A2/B1/B2
- Tạo câu hỏi comprehension/inference tự động
- Phân tích vì sao user chọn sai
- Tạo bài đọc mới dựa trên từ user đang học
- Biến bài đọc thành speaking topic
- Biến bài đọc thành writing prompt

### Khoảng trống

Nhiều app reading giúp người học hiểu bài, nhưng chưa đủ mạnh ở vòng lặp:

```txt
Đọc bài
→ phát hiện từ/cấu trúc yếu
→ tạo bài luyện riêng
→ bắt user nói/viết lại bằng chính từ đó
→ lưu lỗi
→ ôn lại sau 1/3/7 ngày
```

### Ý tưởng đột phá: AI Deep Reading Lab

Mỗi bài đọc có 5 layer:

| Layer | Nội dung |
|---|---|
| Layer 1 | Dịch nghĩa dễ hiểu |
| Layer 2 | Từ vựng quan trọng |
| Layer 3 | Grammar pattern trong bài |
| Layer 4 | Câu hỏi suy luận |
| Layer 5 | Output task: nói/viết lại ý chính |

Ví dụ user đọc bài “A day in the life of a frontend developer”, app tự tạo:

- 10 từ IT cần học
- 5 câu hỏi đọc hiểu
- 3 grammar pattern
- 1 bài speaking: Tell me about your workday
- 1 bài writing: Write a short paragraph about your job

---

## 4.2 Listening

### Listening cần những gì?

- Audio/video theo level
- Transcript và subtitle song ngữ
- Chọn tốc độ nghe: 0.75x / 1x / 1.25x
- Dictation: nghe và gõ lại
- Fill in the blanks
- Shadowing: nghe và lặp lại
- Accent variation: US, UK, Australian, Indian, Singaporean
- Listening for gist
- Listening for detail
- Note-taking
- Từ/cụm từ xuất hiện trong audio

### AI có thể cải thiện Listening như thế nào?

- Tạo transcript/tách câu
- So sánh dictation của user với transcript đúng
- Đánh dấu chỗ user nghe sai
- Giải thích connected speech, âm bị nuốt, nối âm
- Tạo câu hỏi từ audio
- Chấm user lặp lại câu trong shadowing

### Khoảng trống

Nhiều nền tảng có audio/video hay, nhưng ít nơi chỉ ra rõ:

- User nghe sai vì thiếu từ?
- Sai do grammar?
- Không nhận ra nối âm?
- Không quen accent?
- Hay tốc độ quá nhanh?

### Ý tưởng đột phá: AI Listening X-Ray

Sau khi user làm dictation, app so sánh:

```txt
Transcript đúng:
I would've gone there if I had known.

User nghe/gõ:
I would gone there if I know.
```

AI phân tích:

- Bạn bỏ lỡ âm `/əv/` trong `would've`
- Bạn chưa nhận ra cấu trúc `had known`
- Đây là lỗi listening + grammar conditional
- App thêm 3 bài luyện `would have / could have / should have`

---

## 4.3 Speaking

### Speaking cần những gì?

- Record giọng nói
- Speech-to-text
- Roleplay theo tình huống
- Pronunciation feedback
- Fluency feedback
- Grammar correction
- Vocabulary suggestion
- Natural expression suggestion
- Speaking history
- Score theo tiêu chí rõ ràng
- Conversation theo nghề nghiệp, mục tiêu và level

### AI có thể cải thiện Speaking như thế nào?

- Đóng vai interviewer/client/PM/waiter/teacher
- Sửa grammar sau khi nói
- Gợi ý câu tự nhiên hơn
- Chấm fluency/coherence
- Phát hiện từ lặp và collocation yếu
- Tạo lại cuộc hội thoại khó/dễ hơn
- Tạo bài luyện từ lỗi nói

### Khoảng trống

Speaking apps mạnh ở “nói với AI”, nhưng nhiều app chưa cá nhân hóa sâu theo nghề nghiệp và chưa nối lỗi speaking với learning path.

### Ý tưởng đột phá: Career Roleplay Simulator

Thay vì chỉ “order coffee”, app cho user luyện tình huống nghề nghiệp thật:

- Daily standup
- Explain a bug
- Discuss deadline with PM
- Present UI proposal
- Handle client feedback
- Code review conversation
- Product demo
- Client meeting

Ví dụ:

```txt
Roleplay: Client asks why the UI delivery is delayed.

AI client:
Why is this feature not ready yet?

User:
Because we have some bug and need more time.

AI feedback:
- More natural: We found a few issues during QA, so we need extra time to make sure the feature is stable.
- Skill: explaining delay professionally
- Grammar issue: some bugs, not some bug
- Add to mistake notebook
```

---

## 4.4 Writing

### Writing cần những gì?

- Topic theo level/mục tiêu
- Writing editor
- Grammar correction
- Vocabulary improvement
- Tone/style feedback
- Organization/coherence feedback
- CEFR/IELTS-like scoring
- Rewrite suggestions
- Explanation bằng tiếng Việt
- Version history
- Mistake notebook
- Bài luyện lại từ lỗi sai

### AI có thể cải thiện Writing như thế nào?

- Sửa lỗi và giải thích bằng tiếng Việt
- Đề xuất câu tự nhiên hơn
- Chấm coherence, grammar, vocabulary
- Tạo outline trước khi viết
- Tạo bài luyện theo lỗi lặp lại
- So sánh version 1 và version 2
- Biến writing thành speaking practice

### Khoảng trống

Grammarly/Cambridge sửa writing tốt, nhưng chưa biến lỗi sai thành chương trình học cá nhân hóa dài hạn.

### Ý tưởng đột phá: Mistake-to-Course Writing Engine

Ví dụ user viết:

```txt
I very like learn English because it help my job.
```

App sửa:

```txt
I really like learning English because it helps me with my job.
```

App tự tạo:

- Mini lesson: `very like` vs `really like`
- Mini lesson: `like + V-ing`
- Mini lesson: `it helps`
- 5 câu luyện lại
- 1 speaking task dùng lại cấu trúc
- 1 flashcard grammar pattern

---

## 4.5 Vocabulary

### Vocabulary cần những gì?

- Word
- Meaning tiếng Việt
- IPA/pronunciation
- Audio
- Example sentence
- Collocation
- Synonym/antonym
- Word family
- Topic tag
- Level CEFR
- Spaced repetition
- Context mining từ reading/listening/writing/speaking

### AI có thể cải thiện Vocabulary như thế nào?

- Tạo ví dụ theo nghề của user
- Tạo câu dễ/khó theo level
- Tạo flashcard tự động
- Tạo cloze test
- Tạo mini story chứa 10 từ cần học
- Phân biệt từ dễ nhầm
- Gợi ý collocation tự nhiên
- Phát hiện user biết từ thụ động nhưng chưa dùng được chủ động

### Khoảng trống

Flashcard app thường bị “học từ rời rạc”. Reading app lưu được từ trong context, nhưng chưa ép user dùng lại từ đó trong speaking/writing.

### Ý tưởng đột phá: Active Vocabulary Engine

Mỗi từ có 4 trạng thái chính:

| Trạng thái | Ý nghĩa |
|---|---|
| Seen | User đã gặp từ khi đọc/nghe |
| Recognized | User nhận ra nghĩa |
| Recalled | User nhớ được khi được hỏi |
| Used | User dùng đúng trong speaking/writing |
| Mastered | User dùng đúng nhiều lần ở context khác nhau |

Ví dụ từ `deadline`:

- User thấy trong reading
- Lưu vào vocab
- Làm flashcard
- AI yêu cầu nói 1 câu với `deadline`
- AI yêu cầu viết email dùng `deadline`
- Nếu dùng đúng 3 lần, chuyển sang Active Vocabulary

---

## 4.6 Grammar

### Grammar cần những gì?

- Grammar topic theo level
- Rule ngắn gọn
- Example dễ hiểu
- Common mistakes
- Exercise
- Explain wrong answer
- Grammar in context
- Grammar from user mistakes
- Grammar pattern flashcard
- Review schedule

### AI có thể cải thiện Grammar như thế nào?

- Giải thích lỗi bằng tiếng Việt
- Tạo ví dụ theo context user
- So sánh câu sai/câu đúng
- Tạo bài luyện grammar từ lỗi writing/speaking
- Phát hiện grammar pattern user hay sai
- Tạo grammar map theo CEFR

### Khoảng trống

Nhiều app dạy grammar theo bài có sẵn. Ít app dạy grammar theo **lỗi thật của người học**.

### Ý tưởng đột phá: Personal Grammar Map

App tự tạo bản đồ grammar cá nhân:

| Grammar point | Mastery |
|---|---:|
| Present simple | 72% |
| Past simple | 48% |
| Articles a/an/the | 35% |
| Prepositions | 41% |
| Conditionals | 20% |

Ví dụ:

```txt
User sai: He go
→ giảm mastery Present Simple - Subject Verb Agreement
→ thêm bài luyện
→ nếu user sửa đúng trong speaking/writing, mastery tăng lại
```

---

## 4.7 Pronunciation

### Pronunciation cần những gì?

- IPA cơ bản
- Word stress
- Sentence stress
- Intonation
- Connected speech
- Minimal pairs
- Accent option: US/UK
- Record and compare
- Feedback từng âm
- Shadowing
- Progress tracking

### AI có thể cải thiện Pronunciation như thế nào?

- Chấm từng âm
- Chấm trọng âm từ
- Chấm ngữ điệu câu
- So sánh bản ghi của user với native audio
- Tạo bài luyện âm user yếu
- Phát hiện lỗi phổ biến của người Việt

### Khoảng trống

Nhiều app pronunciation vẫn tập trung vào word-level. Người học đi làm cần sentence-level:

- Nói câu dài có tự nhiên không?
- Nhấn trọng âm câu đúng không?
- Ngữ điệu khi trình bày ý kiến có ổn không?
- Nói trong meeting có rõ không?

### Ý tưởng đột phá: Vietnamese Speaker Accent Coach

Tập trung lỗi người Việt hay mắc:

- Ending sounds: `/s/`, `/t/`, `/d/`
- `/θ/` và `/ð/`
- `/ʃ/` vs `/s/`
- Word stress
- Thiếu nối âm
- Nói đều đều, thiếu intonation

Niche đề xuất:

> AI phát âm tiếng Anh cho người Việt đi làm IT/business.

---

## 4.8 Exam Mode: IELTS/TOEIC

### Exam Mode cần những gì?

- Mock test
- Section practice
- Timer
- Question type strategy
- Score estimate
- Error analysis
- Band/score target
- Study plan theo ngày thi
- Weakness report
- AI feedback writing/speaking

### AI có thể cải thiện Exam Mode như thế nào?

- Chấm IELTS Writing theo tiêu chí
- Simulate IELTS Speaking examiner
- Phân tích lỗi theo question type
- Tạo study plan đến ngày thi
- Tạo bài luyện riêng cho điểm yếu
- So sánh bài viết band 5.5 vs 7.0

### Khoảng trống

Nhiều web có đề và tips, nhưng learner vẫn tự bơi:

- Tôi sai dạng câu hỏi nào?
- Tôi cần tăng từ 5.5 lên 6.5 thì học gì trước?
- Tôi còn 45 ngày thì chia lịch thế nào?
- Writing của tôi yếu task response hay grammar?

### Ý tưởng đột phá: Score Gap Planner

User đặt mục tiêu:

```txt
Current IELTS: 5.5
Target: 6.5
Deadline: 60 days
Weakness: Writing Task 2 + Listening Part 3
```

AI tạo kế hoạch:

```txt
Week 1-2: grammar accuracy + paragraph structure
Week 3-4: idea development + examples
Week 5-6: timed writing + feedback loop
Week 7-8: mock test + weakness repair
```

---

## 5. Khoảng trống thị trường

| Khoảng trống | Vấn đề hiện tại | Cơ hội cho app của bạn |
|---|---|---|
| Học theo lỗi cá nhân chưa đủ sâu | Nhiều app sửa lỗi nhưng không biến lỗi thành bài học và ôn tập | Mistake Notebook 2.0 + Mistake-to-Course Engine |
| Input không chuyển thành output | Đọc/nghe xong chỉ hiểu, chưa bắt nói/viết lại | Input-to-Output Learning Loop |
| Từ vựng học rời rạc | Flashcard chỉ đo nhận biết, không đo dùng được | Active Vocabulary Engine |
| Speaking roleplay còn chung chung | Order coffee/travel nhiều, ít tình huống nghề nghiệp | Career Roleplay Simulator cho IT/business |
| Grammar map chưa cá nhân hóa | User không biết mình yếu điểm grammar nào | Personal Grammar Map |
| Exam prep thiếu kế hoạch sửa điểm yếu | Làm đề nhiều nhưng không biết tăng điểm thế nào | Score Gap Planner |
| Feedback chưa liên kết toàn hệ thống | Writing sai nhưng vocab/grammar/speaking không được cập nhật | Skill Graph + event-driven learning data |

---

## 6. Ý tưởng chức năng đột phá

### 6.1 Mistake Notebook 2.0

Không chỉ lưu lỗi. Mỗi lỗi được AI phân loại theo:

- Skill
- Grammar point
- Vocabulary issue
- Pronunciation issue
- Writing issue
- Speaking fluency issue
- Source: reading/listening/writing/speaking/grammar exercise

Flow:

```txt
User sai
→ AI phân loại lỗi
→ Gắn với grammar/vocab/skill
→ Tạo mini lesson
→ Tạo bài luyện
→ Ôn lại theo lịch
→ Kiểm tra user đã sửa được chưa
```

### 6.2 Skill Graph cá nhân

Thay vì chỉ có điểm tổng, app có graph:

```txt
Speaking
 ├── Fluency
 ├── Pronunciation
 ├── Grammar accuracy
 ├── Vocabulary range
 └── Interaction

Writing
 ├── Grammar
 ├── Coherence
 ├── Task response
 ├── Vocabulary
 └── Sentence variety

Reading
 ├── Main idea
 ├── Detail
 ├── Inference
 ├── Vocabulary in context
 └── Speed
```

### 6.3 Input-to-Output Learning Loop

```txt
Reading/Listening input
→ lấy vocab/grammar
→ tạo speaking task
→ tạo writing task
→ AI sửa lỗi
→ lưu mistake
→ review lại
```

Ví dụ:

```txt
User xem video về job interview
→ app lấy 10 phrase
→ user roleplay interview
→ user viết follow-up email
→ AI sửa
→ tạo flashcard
```

### 6.4 English for Work / English for IT

Các path có thể bán tốt:

- English for Frontend Developer
- English for QA Tester
- English for Project Meeting
- English for Client Communication
- English for Job Interview
- English for Outsourcing Company
- English for Product Demo

Feature ví dụ:

- Roleplay: Explain a bug to PM
- Roleplay: Negotiate deadline with client
- Writing: Write a status update
- Speaking: Daily standup simulation
- Reading: Read Jira ticket/spec
- Listening: Understand client feedback

### 6.5 AI Lesson Generator từ dữ liệu user

AI tạo bài học từ:

- Lỗi sai gần đây
- Từ mới vừa gặp
- Mục tiêu user
- Nghề nghiệp user
- Level hiện tại
- Thời gian học hôm nay

Ví dụ user chỉ có 10 phút:

```txt
3 phút review vocab
3 phút grammar lỗi cũ
3 phút speaking roleplay
1 phút summary
```

### 6.6 Use It or Lose It Vocabulary

Từ vựng chỉ được xem là mastered khi user **dùng được** trong writing/speaking.

```txt
Recognized: thấy biết nghĩa
Recalled: nhớ nghĩa khi hỏi
Used in writing: dùng đúng trong câu viết
Used in speaking: dùng đúng khi nói
Mastered: dùng đúng nhiều lần ở context khác nhau
```

### 6.7 AI Speaking Replay

Sau một cuộc roleplay, app tạo lại cuộc hội thoại với 3 version:

```txt
1. What you said
2. Corrected version
3. More natural/native version
```

Ví dụ:

```txt
User:
I think this function have bug.

Corrected:
I think this function has a bug.

More natural:
I think there might be a bug in this function.
```

Sau đó user bấm “Practice again” để nói lại câu tự nhiên hơn.

### 6.8 Personal AI Teacher Memory

AI nhớ:

- User hay sai thì nào
- User yếu phát âm âm nào
- User học để đi làm hay thi IELTS
- User thích chủ đề gì
- User hay dùng từ lặp nào
- User đang học từ nào

Ví dụ feedback:

```txt
Bạn lại gặp lỗi subject-verb agreement giống hôm qua.
Hôm nay mình luyện thêm 5 câu với he/she/it + V-s.
```

### 6.9 AI Content Importer

User paste:

- Email công việc
- Jira ticket
- Đoạn chat client
- Bài báo
- Transcript video YouTube

App biến thành:

- Từ vựng
- Grammar
- Reading questions
- Speaking roleplay
- Writing task

---

## 7. MVP đề xuất cho solo builder

Vì bạn là solo builder, không nên làm đầy đủ tất cả skill ngay. MVP nên chọn phần có khác biệt rõ và có thể build được trong thời gian hợp lý.

| Ưu tiên | Module | Mục tiêu | Ghi chú |
|---:|---|---|---|
| 1 | Onboarding | Chọn level, mục tiêu, nghề nghiệp, thời gian học | Dữ liệu đầu vào cho cá nhân hóa |
| 2 | Vocabulary + Flashcard | Lưu từ, ví dụ AI, review | Nên có trạng thái Active Vocabulary |
| 3 | Grammar Practice | Bài tập + AI explain answer | Tạo giá trị nhanh |
| 4 | Writing Correction | Sửa lỗi + giải thích tiếng Việt | Core AI feature dễ demo |
| 5 | Mistake Notebook 2.0 | Lưu lỗi và tạo bài ôn | USP chính |
| 6 | Reading Lab cơ bản | Đọc bài, click từ, AI summary/question | Kéo sang vocab/writing/speaking |
| 7 | Dashboard | Today plan, weak points, progress | Tạo cảm giác app có coach thật |

### Chưa nên làm ở MVP

- Realtime voice tutor phức tạp
- Full IELTS/TOEIC simulator
- Community/social network
- Microservice hoặc microfrontend
- Mobile native app
- CMS quá phức tạp

### MVP flow nên hoàn chỉnh

```txt
User đăng ký
→ chọn level/mục tiêu/nghề nghiệp
→ vào dashboard
→ học 1 bài grammar/reading
→ làm bài tập
→ sai thì AI giải thích
→ lưu mistake
→ tạo bài ôn
→ dashboard cập nhật progress
```

---

## 8. Kiến trúc dữ liệu/AI nên chuẩn bị

### 8.1 Entity lõi

- User
- UserProfile
- UserLanguageSettings
- Lesson
- LessonStep
- Exercise
- UserAnswer
- VocabularyItem
- UserVocabulary
- VocabularyReview
- GrammarTopic
- GrammarPattern
- GrammarExercise
- WritingSubmission
- WritingFeedback
- SpeakingSession
- SpeakingAttempt
- SpeakingFeedback
- Mistake
- MistakeReview
- SkillMastery
- AIConversation
- AIMessage
- AIUsageLog
- PromptTemplate

### 8.2 Skill Graph model

| Skill | Subskills nên đo | Dữ liệu lấy từ đâu |
|---|---|---|
| Reading | Main idea, detail, inference, vocabulary in context, speed | Reading quiz, time, answer history |
| Listening | Gist, detail, dictation accuracy, connected speech, accent | Dictation, transcript comparison, audio attempts |
| Speaking | Fluency, pronunciation, grammar accuracy, vocabulary, interaction | Speech-to-text, AI feedback, roleplay sessions |
| Writing | Grammar, coherence, task response, vocabulary, sentence variety | Writing submissions, AI scoring |
| Vocabulary | Recognized, recalled, used in writing, used in speaking | Flashcard, writing/speaking analysis |
| Grammar | Topic mastery, error frequency, recovery rate | Answers, writing/speaking mistakes |

### 8.3 AI Prompt layer

AI không nên gọi trực tiếp từ frontend. Backend cần quản lý:

- Prompt template
- Usage log
- Rate limit
- Cost tracking
- Safety rules
- Retry/timeout
- Model/provider switching

Prompt nên nhận biến:

```ts
type PromptContext = {
  targetLanguage: 'en' | 'ja' | 'zh-Hans'
  explanationLanguage: 'vi' | 'en'
  userLevel: string
  skillType: 'reading' | 'listening' | 'speaking' | 'writing' | 'vocabulary' | 'grammar'
  learningGoal: string
  recentMistakes: string[]
  activeVocabulary: string[]
}
```

### 8.4 Event-driven learning data

Dù backend ban đầu là modular monolith, vẫn nên dùng event nội bộ:

```txt
AnswerSubmitted
AnswerChecked
MistakeCreated
ProgressUpdated
WritingSubmitted
AIWritingFeedbackGenerated
SpeakingCompleted
SpeakingFeedbackGenerated
ReadingCompleted
VocabularyDiscovered
OutputTaskGenerated
```

Flow ví dụ:

```txt
AnswerSubmitted
→ AnswerChecked
→ MistakeCreated
→ ReviewScheduled
→ ProgressUpdated
```

### 8.5 Database cho Mistake Notebook

```sql
mistakes
- id
- user_id
- skill_type
- error_type
- grammar_point
- vocabulary_item_id
- original_text
- corrected_text
- explanation
- source_type
- source_id
- mastery_impact
- next_review_at
- created_at
```

### 8.6 AI usage logs

```sql
ai_usage_logs
- id
- user_id
- feature
- model
- prompt_tokens
- completion_tokens
- total_tokens
- cost_estimate
- latency_ms
- status
- created_at
```

---

## 9. Roadmap triển khai

| Phase | Mục tiêu | Tính năng chính |
|---|---|---|
| Phase 1 | Validate core value | Auth, onboarding, vocabulary, grammar practice, AI explain, writing correction, mistake notebook |
| Phase 2 | Tăng retention | Dashboard, daily plan, spaced repetition, skill graph cơ bản, review lỗi |
| Phase 3 | Thêm input/output loop | Reading Lab, listening dictation cơ bản, output task nói/viết |
| Phase 4 | Speaking thực dụng | Text roleplay trước, sau đó voice roleplay, AI Speaking Replay |
| Phase 5 | Niche chuyên sâu | English for IT, client meeting, interview, outsourcing workflow |
| Phase 6 | Scale kỹ thuật | Queue/worker cho AI, Redis cache, AI usage tracking, AI service nếu traffic lớn |

### Roadmap gợi ý theo solo builder

```txt
Month 1:
- Auth
- Onboarding
- Dashboard basic
- Vocabulary basic
- Grammar practice basic

Month 2:
- AI explain answer
- Writing correction
- Mistake Notebook basic
- Progress basic

Month 3:
- Reading Lab basic
- Flashcard review
- Daily plan
- Skill Graph MVP

Month 4:
- English for Work path
- Career Roleplay text mode
- AI Speaking Replay text mode

Month 5+:
- Listening dictation
- Voice speaking
- Queue/worker
- Payment/subscription
```

---

## 10. Nguồn tham khảo

1. Duolingo Max / AI Roleplay / Explain My Answer: https://blog.duolingo.com/duolingo-max/
2. Duolingo Explain My Answer availability update: https://blog.duolingo.com/explain-my-answer/
3. Busuu AI Conversations: https://www.busuu.com/en/languages/language-learning-with-busuu-conversations
4. Babbel official site: https://www.babbel.com/
5. ELSA Speak official site: https://elsaspeak.com/
6. Speak official site: https://www.speak.com/
7. Memrise official site: https://www.memrise.com/
8. LingQ official site: https://www.lingq.com/en/
9. Readlang official site: https://readlang.com/
10. Lingopie official site: https://lingopie.com/
11. Cambridge Write & Improve: https://writeandimprove.com/
12. Grammarly official site: https://www.grammarly.com/
13. Quizlet official site: https://quizlet.com/
14. ReadTheory official site: https://readtheory.org/
15. British Council LearnEnglish: https://learnenglish.britishcouncil.org/
16. British Council IELTS practice tests: https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests
17. ETS TOEIC official: https://www.ets.org/toeic.html
18. CEFR descriptors - Council of Europe: https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors
19. OpenAI Speech-to-text guide: https://developers.openai.com/api/docs/guides/speech-to-text
20. OpenAI Realtime API guide: https://developers.openai.com/api/docs/guides/realtime

---

## Appendix: Sơ đồ vòng lặp sản phẩm

```mermaid
flowchart TD
    A[User học Reading/Listening/Speaking/Writing] --> B[AI phân tích lỗi]
    B --> C[Mistake Notebook]
    C --> D[Skill Graph]
    D --> E[Personal Daily Plan]

    E --> F[Vocabulary Review]
    E --> G[Grammar Mini Lesson]
    E --> H[Speaking Roleplay]
    E --> I[Writing Task]
    E --> J[Reading Lab]

    F --> K[Active Vocabulary]
    G --> K
    H --> K
    I --> K
    J --> K

    K --> B
```

**Vòng lặp cốt lõi:**

```txt
Học
→ Sai
→ Hiểu lỗi
→ Luyện lại
→ Dùng lại
→ Đo tiến bộ
→ Cá nhân hóa bài tiếp theo
```
