# DESIGN.md: DevPath — Bản đồ năng lực

> Cập nhật 2026-12-28 theo hướng người dùng đã chọn (C — Bản đồ năng lực), thay cho phong cách
> "sổ học đánh dấu bút dạ". Token và luật đầy đủ nằm ngay trong file này; ảnh chụp tham chiếu
> 1280×800 ở `docs/ui_design/screenshots/`.
> Chức năng, route và phạm vi vẫn theo spec milestone; nếu mâu thuẫn, làm theo spec và báo người dùng.

## 1. Phong cách

DevPath là một **tập bản đồ năng lực**: nền giấy ấm, mực đậm, các dải màu full-bleed đổi theo màn
(ultramarine cho Roadmap, mực tối cho Session/Unit, ochre cho Projects), bản đồ node tiên quyết và
thước bằng chứng 3 bậc làm dấu ấn. Gọn, chính xác, là công cụ học hằng ngày — không phải trang quảng cáo,
không card bo tròn nổi, không gradient/glow.

- Desktop từ 1024px (tối ưu 1280×800). Không làm layout mobile.
- Chữ là chính. Khoảng trắng rộng ở masthead; bảng và bản đồ được phép dày.
- Màu rực (ultramarine, ochre) chiếm mảng lớn có chủ đích theo tonal field, không rắc vụn.
- Mọi dữ liệu minh hoạ khi backend chưa có API phải ghi nhãn **“Dữ liệu demo”** và không được giả làm dữ liệu thật.

## 2. Tokens (CSS variables)

```css
:root {
  --surface-paper: #F4EFE4;
  --surface-paper-deep: #E8E0CF;
  --surface-field: #173B8F;
  --surface-field-deep: #0E2A66;
  --surface-inkfield: #10141D;
  --surface-ochre: #D98B2B;
  --ink-strong: #141821;
  --ink-muted: #555A63;
  --ink-chalk: #F7F2E7;
  --ink-chalk-muted: #D5DCF0;
  --accent-ultramarine: #173B8F;
  --accent-ochre: #D98B2B;
  --accent-ochre-soft: #F3D7A6;
  --accent-ochre-ink: #7A4508;
  --state-ok: #1F6B4C;
  --state-ok-dark: #74D9AE;
  --state-danger: #B42318;
  --state-danger-dark: #FF9B8F;
  --line-paper: #C9BFA9;
  --line-dark: #4663B3;
  --line-map: #93A8DD;

  --font-sans: "Inter Variable", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif;
  --font-mono: "Cascadia Mono", "Cascadia Code", Consolas, ui-monospace, SFMono-Regular, Menlo, monospace;
  --fs-title: 3rem;      /* 48px */
  --fs-h2: 1.5rem;       /* 24px */
  --fs-body: 1rem;
  --fs-small: 0.875rem;
  --fs-micro: 0.75rem;

  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px;

  --radius-crisp: 2px;
  --radius-pill: 999px;
  --shell: 1240px;
  --measure: 760px;
  --focus-ring: var(--accent-ultramarine);
}
```

- Font **Inter Variable** tự host qua npm `@fontsource-variable/inter`, Vite đóng gói vào `dist`
  (không CDN/Google Fonts, không request font ra ngoài). Mono dùng stack hệ thống cho toạ độ, mã unit, số bậc, ngày, code.
- Tiêu đề: weight 560–640, `letter-spacing: -0.03em`, `line-height: 1.08–1.15`. Nội dung: 400, `line-height: 1.55`.
- Nhãn metadata: mono, uppercase, 11–12px, `letter-spacing: 0.08em`; không dùng all-caps cho đoạn văn dài.
- Số liệu (ngày, bậc, đếm) dùng `font-variant-numeric: tabular-nums`.
- Mọi cặp màu chữ/nền đạt WCAG AA (đối chiếu bảng token ở mục 2).
  Focus ring: `outline: 3px solid var(--focus-ring); outline-offset: 2px;` — trên nền tối/ultramarine/ochre đặt `--focus-ring: var(--accent-ochre-soft)` hoặc mực đậm đủ tương phản.

## 3. Dấu ấn riêng

**Bản đồ năng lực (Capability map)** — chỉ ở Roadmap (và link tới từ Today/Unit):
- Dải full-bleed `--surface-field` (ultramarine), lưới mảnh SVG, 15 node là **link thật** (HTML `<Link>` định vị theo % trên lớp SVG cạnh tiên quyết).
- Cạnh tiên quyết lấy từ `prereq_ids` thật của `/api/units`; mũi tên từ unit gốc → unit phụ thuộc.
- Hover/focus node làm sáng các cạnh nối; mỗi node có tên truy cập đầy đủ (số, tên, trạng thái, bậc). Trạng thái không chỉ dựa vào màu: có chữ trong danh sách kèm theo và thước 3 ô.
- Chú giải ngay trong dải: thước bằng chứng 3 bậc + trạng thái.

**Thước bằng chứng 3 bậc** (`EvidenceRuler`): 3 ô vuông nhỏ (Giải thích → Tái tạo → Chẩn đoán), ô đạt là ô đặc có dấu, ô chưa đạt là ô rỗng; luôn kèm chữ/tên bậc và mốc “đích”. Xuất hiện ở Today, từng hàng Roadmap, Unit detail, Session, danh sách chứng cứ và kết quả vấn đáp.

**Lưới bằng chứng** (Evidence lattice): module × 3 bậc (15 hàng unit × 3 cột bậc), ô đặc/rỗng kèm mô tả cho trình đọc màn hình; đặt ở Roadmap.

**Highlight bút dạ ochre**: nền `--accent-ochre-soft` hoặc gạch chân ochre sau đúng 1 từ/cụm quan trọng mỗi màn hình (việc chính Today, bậc đích ở Unit detail, bước hiện tại ở Session). Không highlight tiêu đề đồng loạt.

**Không còn doodle tay**: nét vẽ trang trí cũ bỏ; ký hiệu hình học đơn giản (chấm, ô, mũi tên, dấu kiểm chữ) là icon system duy nhất, không dùng emoji/icon library.

## 4. Component

**Header** (mọi route trong AppLayout): dải giấy `--surface-paper` full-bleed, đường kẻ dưới 1px `--line-paper`, inner `--shell`, cao 64px. Trái: dấu node-grid SVG + chữ `DevPath` + mono `BẢN ĐỒ NĂNG LỰC`. Giữa/phải: `Today · Roadmap · Projects`, vạch dọc mảnh, `Settings`. Tab đang mở: chữ đậm + gạch chân 2px `--accent-ochre`, `aria-current="page"`; không pill nền.

**Tonal band**: `.band` full-bleed; biến thể `.band-paper`, `.band-field` (ultramarine/chalk), `.band-ink` (ink/chalk), `.band-ochre` (ochre/ink). Nội dung bên trong `.shell`. Không bo góc, không đổ bóng.

**Page masthead**: nhãn mono nhỏ (module/ngày) → H1 lớn `--fs-title` → 1 câu mô tả `--ink-muted` (hoặc `--ink-chalk-muted` trên nền tối) → tối đa 1 nút chính. Căn trái (trừ 404/onboarding có thể canh giữa theo bố cục dải).

**Nút**: cao 44px, bán kính `--radius-crisp` (2px), không pill. Chính: nền `--ink-strong`, chữ `--ink-chalk`; trên nền tối/ultramarine/ochre đảo thành nền `--accent-ochre-soft` hoặc `--accent-ochre` chữ `--ink-strong`. Phụ: nền trong, viền 1px mực hiện tại, chữ mực hiện tại. Link chữ có gạch chân khi hover/focus. Mỗi vùng chỉ một nút chính.

**Hàng / bảng**: không card. Các hàng xếp dọc, ngăn bằng đường kẻ 1px `--line-paper` (hoặc `--line-dark` trên nền tối), số thứ tự mono, hover đổi nền `--surface-paper-deep`, toàn bộ hàng có thể là link.

**Chip nhãn**: chữ nhỏ mono, viền 1px hoặc nền nhạt, bán kính 2px; trạng thái luôn có chữ (`Đang học`, `Có bằng chứng`, `Nợ`, `Chưa học`, `Đã vững từ chẩn đoán`, `Mới`). Nhãn `Dữ liệu demo` dùng viền ochre/đậm, không bao giờ ẩn.

**Form / editor**: nhãn hiện rõ phía trên, input/textarea nền giấy nhạt, viền 1px `--ink-muted` (đủ 3:1), focus ring rõ, thông báo lỗi cụ thể cạnh trường. Không placeholder thay nhãn.

**LoadingState**: chữ mô tả bước đang làm + 3 ô nhịp nhỏ màu hiện tại, `role="status"`.
**ErrorState**: tiêu đề lỗi màu đỏ phù hợp nền, mô tả cách sửa, nút “Thử lại” (khoá + đổi chữ “Đang thử lại…” khi đang chạy).
**EmptyState**: không card; khối giấy có đường kẻ trên/dưới, tiêu đề, câu giải thích, nhãn mốc.
**404**: dải tối full-bleed, ký hiệu bản đồ nét đứt, số `404` mono lớn, một câu, nút `Về Today`.

## 5. Bố cục từng màn hình

- **Today** (`/`, nền giấy): nhãn ngày + `Dữ liệu demo`; H1 `Việc chính hôm nay`; khối việc chính (tên unit lớn, lý do thật từ tiên quyết, thước 3 bậc, 1 nút chính `Vào phiên học`). Dưới đường kẻ: cột trái Warm-up tương tác (chọn đáp án → kiểm tra → giải thích; sai có nút `Ghi vào nợ`), cột phải “Hàng đợi hôm nay” (nợ, cửa ải project, thay đổi roadmap) + link `Mở bản đồ năng lực`.
- **Roadmap** (`/roadmap`): masthead giấy + nút gạt `Lớp minh hoạ demo` (bật/tắt trạng thái minh hoạ trên catalog thật) → dải full-bleed ultramarine chứa bản đồ 15 node + chú giải → phần giấy: bảng “Cửa sổ hoạt động” 15 hàng (link tới unit detail), lưới bằng chứng, đề xuất mới + diff demo (có nút Duyệt/Từ chối hoạt động).
- **Unit detail** (`/roadmap/units/:unitId`): masthead giấy (breadcrumb, tên unit, mô tả, meta) → dải ink full-bleed (thước lớn, bằng chứng + ngày, lịch sử thử; nhãn demo nếu lớp minh hoạ bật) → giấy: tiên quyết, nút `Vào Session`.
- **Session** (`/session/:unitId`): dải ink full-bleed (breadcrumb, tên unit, thanh 4 bước `Probe → Learn → Prove → Commit`, trạng thái lưu nháp) → giấy, cột nội dung tối đa 760px: Probe (câu hỏi + kiểm tra), Learn (brief, nguồn tab mới, ô ghi chú tự lưu localStorage, nút `Đã học xong`), Prove (editor code, chấm demo theo tiêu chí, tối đa 2 lần thử, hộp thoại blocker `Học bổ sung` / `Ghi nợ, tiếp tục`), Commit (bậc đạt, ngày, nợ, việc kế tiếp, nút `Về Today`).
- **Projects** (`/projects`, `/projects/:projectId`): dải full-bleed ochre cho cổng project; thân giấy. Danh sách 3 cổng (1 đang làm + 2 chờ mở, `Dữ liệu demo`). Chi tiết: mục tiêu, yêu cầu, ràng buộc, tiêu chí; form nộp repo + commit (demo, lưu localStorage), sau nộp hiện review demo + vấn đáp 3 câu, chốt kết quả đạt → hiển thị bậc bằng chứng. Cổng chưa mở chỉ hiện điều kiện mở, không có nút giả.
- **Settings** (`/settings`, nền giấy): các mục không card, ngăn bằng đường kẻ: 01 Kết nối backend (`/api/health` + thử lại + Backend OK), 02 Hồ sơ đích/stack, 03 GitHub (không có input token trong bản demo; chỉ hiển thị giả thuyết demo), 04 Xuất dữ liệu (nút tải JSON mẫu demo hoạt động thật).
- **Onboarding** (`/onboarding`): dải ultramarine full-bleed, giải thích 4 bước onboarding sẽ chạy một lần, 1 nút `Vào Today`; không giả lập form đã hoàn tất.

## 6. Chuyển động

Chỉ có: hover/focus 150ms ease-out; highlight ochre vẽ 400ms một lần; cạnh bản đồ vẽ 550ms một lần khi vào Roadmap; focus node đổi cạnh nối 150ms. Không fade-in từng khối khi đổi tab, không parallax/scroll-jacking.
`@media (prefers-reduced-motion: reduce)`: tắt toàn bộ animation/transition, hiển thị đầy đủ ngay.

## 7. Cấm (dấu hiệu "UI do AI sinh")

- Gradient tím/xanh, chữ gradient, glow, glassmorphism, blob nền, ảnh stock.
- Card bo tròn + đổ bóng nổi; card lồng card; lưới 3 card giống hệt nhau.
- Emoji làm icon; icon nhét trong ô vuông bo góc; thêm thư viện icon/UI/asset mới khi chưa được duyệt.
- Hero khẩu hiệu kiểu “Chào mừng bạn đến với hành trình học tập!”, copy “Stop X. Start Y.”, số liệu/streak/avatar/đánh giá bịa.
- Mọi thứ căn giữa; mọi khối đều có cả viền lẫn bóng; pill cho mọi thứ.
- Dữ liệu mẫu không dán nhãn “Dữ liệu demo” hoặc giả làm trạng thái backend thật; nút/khối bấm được mà không có hành vi.

Câu chữ: tiếng Việt, ngắn, cụ thể, nói người dùng thấy gì và làm được gì.
**Ngoại lệ thuật ngữ:** `Today`, `Roadmap`, `Projects`, `Settings` và thuật ngữ sản phẩm (`Session`, `Probe`, `Learn`, `Prove`, `Commit`, `Unit`, `Project`, `Onboarding`, `Roadmap`, `warm-up`, `detour`, `blocker`) giữ tiếng Anh; không dịch.

## 8. Kiểm tra trước khi báo xong

Chụp màn hình ở 1280×800 rồi tự trả lời:

1. Có đúng tối đa một highlight ochre mỗi màn hình, nhãn “Dữ liệu demo” hiện rõ ở chỗ dùng dữ liệu mẫu, và bản đồ/bảng không bị lỗi chồng chữ không?
2. Nhìn 3 giây có biết việc chính của màn hình và trạng thái hiện tại không?
3. Xoá một phần trang trí mà không mất gì thì xoá (cụ thể: không thêm card/shadow/đường kẻ thừa).
4. Có vi phạm mục nào ở phần 7 không?
5. Dùng bàn phím đi hết được (kể cả node bản đồ, chọn đáp án warm-up, các bước Session, form Project), focus nhìn thấy rõ kể cả trên nền tối/ultramarine/ochre không?
