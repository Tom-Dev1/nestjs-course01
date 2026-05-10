# Tổng hợp nội dung Ask → đã ghi vào file (Agent)

File này là **mục lục tra cứu**: các phần từng được trao đổi ở chế độ Ask đã được **tích hợp** vào markdown trong thư mục để bạn học và cho AI follow nhất quán.

---

## Đã tích hợp vào đâu?

| Chủ đề (Ask) | File đích | Ghi chú |
|----------------|-----------|---------|
| Giáo trình NestJS cơ bản → nâng cao (theo docs), module + code mẫu | `giao-trinh-nestjs-tu-hoc.md` | Bản **gộp một file** — cùng nội dung với `giao-trinh-nestjs-modules/` |
| Giáo trình **tách 1 module = 1 file** | `giao-trinh-nestjs-modules/` | [Mục lục](giao-trinh-nestjs-modules/00-README-index.md): module-00 … module-12 + phụ lục |
| Kiến trúc backend scale **bổ sung** ngoài Hexagonal (modular monolith, CQRS, BFF, outbox, strangler, vertical slice, bảng chọn nhanh…) | `backend-kien-truc-mo-rong-scale.md` | **Mục 11**; mục “Đọc thêm” đổi thành **12** |
| Spec triển khai Hexagonal cho Nest (rule + checklist + system prompt AI) | `AI-HEXAGONAL-NEST-SPEC.md` | Đã tạo từ Agent trước đó; liên quan Ask về scale/AI |
| Hexagonal trong NestJS: link lý thuyết, repo ví dụ, pattern tương tự | `nestjs-hexagonal-tai-lieu.md` | Có link tới `AI-HEXAGONAL-NEST-SPEC.md` |
| Bản đồ thành phần Nest (Controller, Guard, Pipe…) | `hoc-nestjs-kien-truc.md` | Giáo trình và spec thường trỏ ngược lại file này |

---

## Thứ tự đọc gợi ý

1. `hoc-nestjs-kien-truc.md` — nắm vocabulary Nest.
2. `giao-trinh-nestjs-tu-hoc.md` **hoặc** từng file trong `giao-trinh-nestjs-modules/` — học theo module, chạy code.
3. `nestjs-hexagonal-tai-lieu.md` + `AI-HEXAGONAL-NEST-SPEC.md` — khi muốn tổ chức domain/infra “đúng bài”.
4. `backend-kien-truc-mo-rong-scale.md` — scale, vận hành, **mục 11** cho các pattern ngoài Hexagonal.

---

## Cập nhật sau này

Khi có thêm Q&A ở Ask muốn “đóng băng” vào tài liệu: bật **Agent mode**, yêu cầu *“bổ sung mục X vào file Y”* hoặc *“thêm hàng vào bảng trong `tong-hop-noi-dung-ask.md`”*.
