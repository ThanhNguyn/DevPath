# DevPath

Web app cá nhân dùng AI để quản lý và cá nhân hóa hành trình học **Fullstack Developer**: biết mình thực sự đang ở đâu, hôm nay nên học gì, kiểm tra bằng bài tập nhẹ và project thật có vấn đáp — đo tiến bộ bằng bằng chứng, không bằng thời gian.

> **Trạng thái:** M0 — Nền móng & scaffold repo ✅ đã nghiệm thu. M1 — Catalog unit & seed ✅ đã nghiệm thu (bảng `units` + migration, seed 15 unit Python, API `/api/units` + `/api/units/{id}`). M2 — Bằng chứng & trạng thái unit ✅ đã nghiệm thu (4 bảng `attempts`, `unit_evidence`, `session_drafts`, `debts` + migration, service ghi bằng chứng append-only và suy diễn trạng thái unit; API đọc unit trả thêm `current_level`, `last_observed_at`, `learning_status`). M3 — UI shell desktop ✅ đã nghiệm thu; giao diện được thiết kế lại theo hướng **Bản đồ năng lực** (`docs/ui_design/design.md`): token CSS + font Inter tự host, header gọn, bản đồ 15 node tiên quyết ở Roadmap, thước bằng chứng 3 bậc, 8 route + 404, bộ component `Button`/`EmptyState`/`LoadingState`/`ErrorState`/`CapabilityMap`/`EvidenceRuler`/`EvidenceLattice`; dữ liệu minh hoạ cho Today/Session/Projects/Settings luôn gắn nhãn “Dữ liệu demo” và lưu localStorage.
> Tiến độ sống luôn nằm ở [`docs/current-state.md`](docs/current-state.md).

## Đích & phạm vi MVP

- **Đích 6–12 tháng:** Python/FastAPI + PostgreSQL/SQLAlchemy/Alembic + Auth + JS/TypeScript + React + Docker/CI-CD/deploy; DSA theo mốc NeetCode.
- **Có trong MVP:** onboarding (GitHub + chẩn đoán) → Today → Session 4 bước (Probe → Learn → Prove → Commit) → nợ kiến thức & detour → roadmap AI tự sinh có cửa sổ → cửa ải project + vấn đáp → Settings/xuất dữ liệu.
- **Không làm ở MVP:** giao diện mobile, đa người dùng, lịch ôn/timer, tự tìm video kèm timestamp, dịch nguyên văn tài liệu, 10 dạng bài.

## Tài liệu

| File | Nội dung |
| --- | --- |
| [`docs/overview.md`](docs/overview.md) | Bức tranh dự án, quy ước bất biến, kiến trúc tóm tắt, bản đồ tài liệu |
| [`docs/current-state.md`](docs/current-state.md) | Tiến độ sống: đang ở đâu, xong gì, việc kế tiếp |
| [`docs/plan.md`](docs/plan.md) | Milestone tổng M0–M36 theo chặng nhỏ: mục tiêu, kết quả chính, điều kiện hoàn tất |
| [`docs/spec/`](docs/spec/) | Việc chi tiết theo từng milestone (`Mx.md`); sinh khi bắt đầu milestone, người dùng duyệt trước khi code |
| [`docs/system-design.md`](docs/system-design.md) | Kiến trúc, tech stack, data model, pipeline AI, API, bảo mật |
| [`docs/product-spec.md`](docs/product-spec.md) | Đặc tả sản phẩm MVP đầy đủ đã chốt |
| [`docs/ui_design/design.md`](docs/ui_design/design.md) | Nguồn chuẩn giao diện: token CSS, component chuẩn, bản đồ năng lực, chuyển động, mục cấm, checklist 1280×800 (ảnh chụp ở `docs/ui_design/screenshots/`) |
| [`AGENTS.md`](AGENTS.md) | Luật làm việc cho agent (OpenCode tự nạp) |

## Kiến trúc tóm tắt

```text
React + TypeScript + Vite + Tailwind (desktop SPA)
              │  /api
              ▼
FastAPI (Python) ── SQLite + SQLAlchemy + Alembic
   │        │
   │        ├── LLM API (OpenAI-compatible, cấu hình qua .env)
   │        └── GitHub REST API + tìm nguồn tài liệu (token/API key trong .env)
   ▼
frontend/dist được serve bởi chính FastAPI khi chạy local
```

Hai thứ **không bao giờ** nằm trong repo hay database: `.env` và mọi token/khoá API. Xem chi tiết ở [`docs/system-design.md`](docs/system-design.md).

## Chạy local

Yêu cầu: Python ≥ 3.12, Node.js + npm. Không cần `.env` hay secret để chạy local (M0–M3).

### 1. Cài dependency backend (một lần)

Từ root repo (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e "backend[dev]"
```

### 2. Tạo DB local + chạy backend

```powershell
cd backend
alembic upgrade head
python -m app.services.seed
uvicorn app.main:app --reload --port 8000
```

Backend bind `127.0.0.1:8000`; kiểm tra `http://127.0.0.1:8000/api/health` → `{"status":"ok"}`. DB local nằm ở `backend/data/devpath.db` (đã gitignore).

**Seed catalog unit (M1):** lệnh `python -m app.services.seed` (chạy trong `backend/`) nạp 15 unit module `python-foundations` từ `backend/seeds/catalog_units.json`. Chạy lại an toàn: thêm unit mới, cập nhật unit `origin=seed` theo `id`, không xoá unit khác; lỗi dữ liệu → rollback toàn bộ. Không tự seed khi khởi động app.

**Ví dụ kiểm tra API:**

```powershell
# Danh sách unit (có thể lọc ?module=python-foundations)
Invoke-RestMethod http://127.0.0.1:8000/api/units | ConvertTo-Json -Depth 5

# Chi tiết unit + prereqs + trạng thái suy diễn (current_level, last_observed_at, learning_status)
Invoke-RestMethod http://127.0.0.1:8000/api/units/py-functions | ConvertTo-Json -Depth 5

# Unit không tồn tại → HTTP 404, body {"error":{"code":"unit_not_found","message":"..."}}
Invoke-RestMethod http://127.0.0.1:8000/api/units/khong-co
```

### 3. Chạy frontend ở chế độ dev

Mở terminal khác, từ root repo:

```powershell
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`; Vite proxy `/api` sang backend `http://127.0.0.1:8000`.

### 4. Build frontend + chạy 1 tiến trình

Tắt backend ở bước 2 (nếu đang chạy) trước khi chạy bước này:

```powershell
cd frontend
npm run build
cd ..\backend
uvicorn app.main:app --port 8000
```

Mở `http://127.0.0.1:8000`: FastAPI phục vụ cả app đã build (`frontend/dist`) lẫn API. Các route client như `/roadmap`, `/settings`, `/session/py-functions` được fallback về `index.html`; `/api/*` không khớp vẫn trả 404 JSON.

### 5. Kiểm tra frontend

```powershell
cd frontend
npm test        # Vitest + Testing Library + jsdom, chạy một lần (không watch)
npm run lint    # oxlint
npm run build   # tsc -b + vite build
```

**UI Bản đồ năng lực:** giao diện theo [`docs/ui_design/design.md`](docs/ui_design/design.md) — nền giấy ấm, các dải full-bleed đổi màu theo màn (ultramarine ở Roadmap, mực tối ở Session/Unit/404, ochre ở Projects), header gọn với 3 tab `Today · Roadmap · Projects` + `Settings` (`aria-current="page"`), font Inter Variable tự host, 8 route (`/`, `/onboarding`, `/session/:unitId`, `/roadmap`, `/roadmap/units/:unitId`, `/projects`, `/projects/:projectId`, `/settings`) + trang 404. Roadmap vẽ bản đồ 15 node tiên quyết từ `GET /api/units` (cạnh nối, chú giải, bảng hoạt động, lưới bằng chứng, đề xuất có Duyệt/Từ chối). Các phần backend chưa có API (Today, Session, Projects, Settings) dùng dữ liệu minh hoạ gắn nhãn **“Dữ liệu demo”**, lưu trong `localStorage` (`devpath.demo.v1`); Roadmap và Unit detail có công tắc `Lớp minh hoạ demo` để xem trạng thái backend thật (`Chưa học`, bậc 0). Trang Settings gọi `GET /api/health` với đủ trạng thái đang kiểm tra / lỗi + "Thử lại" / "Backend OK". Xem ở cửa sổ rộng ≥ 1024px (khuyến nghị 1280×800; ảnh chụp ở [`docs/ui_design/screenshots/`](docs/ui_design/screenshots/)).
