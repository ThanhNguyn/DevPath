# Current State

- Cập nhật: 2026-12-28 — M3-F4 đã làm xong, ⏳ chờ người dùng duyệt; M3-F3 vẫn ⏳ chờ duyệt; chưa nghiệm thu M3.
- Milestone đã nghiệm thu: **M0 — Nền móng & scaffold repo** ✅; **M1 — Catalog unit & seed** ✅; **M2 — Bằng chứng & trạng thái unit** ✅
- Milestone hiện tại: **M3 — UI shell desktop** (spec 🔄 đang làm, bản 3: Q1–Q3 chốt A, D1–D5 chốt; F1 ✅, F2 ✅, F3 ⏳ chờ duyệt, F4 ⏳ chờ duyệt)
- Spec: `docs/spec/M1.md`, `docs/spec/M2.md` ✅ hoàn tất; `docs/spec/M3.md` 🔄 đang làm (bản 3; M3-F1 ✅, M3-F2 ✅, M3-F3 ⏳ chờ duyệt, M3-F4 ⏳ chờ duyệt)
- Việc kế tiếp: người dùng duyệt M3-F3 + M3-F4 → nghiệm thu milestone M3 → tick `[x]` M3 trong `docs/plan.md` (chuyển sang M4)
- Đang làm: không
- Chờ người dùng: duyệt M3-F3 + M3-F4 và nghiệm thu milestone M3 (AC M3-F3 đã sửa thành 73 pytest theo xác nhận người dùng; M3-F4 + docs bản 3 đã commit/push)
- Blocker: không
- Test/Review gần nhất: M3-F4 — npm test 25 passed (3 file, stderr sạch), lint 0 warning/error, build pass (8 woff2 Inter trong dist), pytest 73 passed; tester Playwright 1280×800 PASS toàn bộ (font Inter + subset vietnamese, 0 request ngoài localhost, dấu tiếng Việt đủ, chỉ Today có highlight, Settings 1 card 2 phần + chấm `--ok` #15803D 5.02:1, 3 trạng thái backend, focus/reduced-motion, 5 câu design.md §8); reviewer PASS (đã bổ sung chú thích D3 cho câu cũ ở M3.md + cập nhật README)
