# DESIGN.md: DevPath

File này quyết định **giao diện trông thế nào**. Chức năng, route và phạm vi theo spec milestone.
Nếu hai bên mâu thuẫn, làm theo spec và báo cho người dùng.

## 1. Phong cách

Một cuốn sổ học được đánh dấu bằng bút dạ: nền sáng, card trắng bo lớn, chữ đen rõ ràng,
thỉnh thoảng một vệt highlight và một nét vẽ tay. Vui nhưng gọn, là công cụ học hằng ngày,
không phải trang quảng cáo.

- Desktop từ 1024px. Không làm layout mobile.
- Chữ là chính. Khoảng trắng rộng. Mỗi màn hình một việc chính.
- Màu rực chiếm rất ít diện tích, chỉ để chỉ ra điều quan trọng.

## 2. Tokens (CSS variables)

```css
:root {
  --bg: #F7F8FB;
  --surface: #FFFFFF;
  --surface-muted: #F1F3F8;
  --ink: #0B0D1C;
  --ink-muted: #5F6675;
  --blue: #1A6FD4;
  --navy: #080B1C;
  --mark-yellow: #FFF200;
  --mark-orange: #FFB183;
  --mark-teal: #7BF0DA;
  --danger: #B42318;
  --ok: #15803D;

  --font: "Inter Variable", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif;
  --fs-title: 2.5rem;   /* tiêu đề trang */
  --fs-h2: 1.375rem;
  --fs-body: 1rem;
  --fs-small: 0.875rem;

  --s-1: 4px;  --s-2: 8px;  --s-3: 12px; --s-4: 16px;
  --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px;

  --r-md: 14px;
  --r-lg: 24px;
  --r-pill: 999px;
  --shadow: 0 8px 24px rgb(20 29 51 / 0.07);
  --content: 1040px;
}
```

Tiêu đề: weight 500, `letter-spacing: -0.02em`, `line-height: 1.15`. Nội dung: weight 400, `line-height: 1.55`.
Font: **Inter Variable** tự host qua npm `@fontsource-variable/inter`, Vite đóng gói vào `dist` (không dùng CDN/Google Fonts, không request font ra ngoài lúc chạy). Stack font hệ thống (`Segoe UI`, `system-ui`…) nằm sau làm dự phòng. Phải kiểm tra dấu tiếng Việt hiển thị đủ.
`--ok` dùng cho chấm/trạng thái thành công (tương phản ≥ 4.5:1 trên nền trắng).

## 3. Dấu ấn riêng (thứ làm UI không bị chung chung)

**Highlight bút dạ**: nền sau đúng 1 từ hoặc 1 cụm ngắn, **chỉ dùng khi chỉ ra điều quan trọng thật** (con số, việc chính, cảnh báo) — không áp đồng loạt lên mọi tiêu đề trang. Màn hình có dữ liệu ở milestone sau mới dùng `.mark` theo nghĩa này.
**Ngoại lệ hiện tại:** ở M3, chỉ tiêu đề trang Today có highlight (màn rỗng minh hoạ phong cách); các trang còn lại không highlight tiêu đề.
Tối đa một chỗ mỗi màn hình. Chữ luôn màu `--ink`.

```css
.mark {
  background: linear-gradient(var(--mark, var(--mark-yellow)), var(--mark, var(--mark-yellow)))
              no-repeat left 65% / 100% 75%;
  border-radius: 40% 12% 35% 15% / 30% 45% 25% 40%;
  padding: 0 0.15em;
}
```

**Doodle**: inline SVG tự vẽ, nét 2.5px, đầu nét tròn, hơi lệch như vẽ tay (tia sáng, sao, mũi tên).
Chỉ xuất hiện ở trạng thái rỗng và 404, tối đa 1 cái mỗi màn hình, `aria-hidden="true"`.

**Căn lề**: tiêu đề và nội dung căn trái. Chỉ căn giữa ở trang 404.

## 4. Component

**Header**: thanh trắng nổi dạng pill, cách mép trên `--s-4`, rộng bằng `--content`.
Trái: chữ `DevPath`. Giữa: `Today · Roadmap · Projects`. Phải: `Settings`.
Tab đang mở: pill nền `--blue`, chữ trắng, có `aria-current="page"`. Tab khác: chữ `--ink`, không nền.

**Đầu trang**: tiêu đề `--fs-title` căn trái, một câu mô tả `--ink-muted` bên dưới.

**Card**: nền `--surface`, `--r-lg`, `--shadow`, padding `--s-6`, không viền.
Không lồng card trong card. Phần phụ bên trong dùng khối `--surface-muted`, `--r-md`.
Khi một trang có nhiều nhóm nội dung (vd Settings), gộp vào **một card nhiều phần**, các phần cách nhau bằng đường kẻ mảnh, không tách thành nhiều card.
Trạng thái thành công (vd "Backend OK") dùng chấm màu `--ok`, giữ chữ rõ nghĩa.

**Nút**: pill, cao 44px. Chính: nền `--navy`, chữ trắng. Phụ: nền `--surface-muted`, chữ `--ink`.
Mỗi vùng chỉ một nút chính.

**EmptyState**: một card; doodle nhỏ, tiêu đề, một câu nói sẽ có gì ở đây, mốc (vd "Sẽ có ở M7")
dạng nhãn nhỏ nền `--surface-muted`.

**LoadingState**: chữ mô tả bước đang làm (vd "Đang kiểm tra kết nối backend…") kèm chỉ báo nhỏ.

**ErrorState**: nói rõ cái gì hỏng và làm gì tiếp; chữ tiêu đề `--danger`; nút "Thử lại",
đang thử thì khoá nút và đổi chữ thành "Đang thử lại…".

**404**: căn giữa, một doodle, một câu, nút "Về Today".

## 5. Màn hình có dữ liệu (các milestone sau)

- Danh sách: các hàng xếp dọc trong một card, cách nhau bằng khoảng trắng hoặc đường mảnh.
  Không biến mỗi mục thành một card trong lưới 3 cột.
- Trạng thái và nhóm: nhãn pill nhỏ, luôn có chữ, không chỉ dựa vào màu.
- Màn hình học (Session): một cột chữ rộng tối đa 720px, ít trang trí nhất có thể.

## 6. Chuyển động

Chỉ có: hover và focus 150ms, vệt highlight vẽ từ trái sang 400ms một lần.
Tắt khi `prefers-reduced-motion: reduce`. Không fade-in từng khối khi chuyển tab.

## 7. Cấm (dấu hiệu "UI do AI sinh")

- Gradient tím/xanh, chữ gradient, glow, glassmorphism, blob nền.
- Emoji làm icon; icon nhét trong ô vuông bo góc đặt trên mỗi card.
- Hero to, khẩu hiệu, lời chào kiểu "Chào mừng bạn đến với hành trình học tập!".
- Lưới 3 card giống hệt nhau.
- Số liệu, biểu đồ, streak, avatar, đánh giá bịa ra để lấp chỗ trống.
- Mọi thứ đều căn giữa; mọi khối đều có cả viền lẫn bóng.
- Thêm thư viện UI hoặc icon khi chưa được duyệt.

Câu chữ: tiếng Việt, ngắn, cụ thể. Nói người dùng thấy gì và làm được gì.
**Ngoại lệ thuật ngữ:** tên tab/trang `Today`, `Roadmap`, `Projects`, `Settings` (và thuật ngữ sản phẩm theo `docs/product-spec.md` §5.8 như Session, Onboarding, Unit, Project) giữ tiếng Anh, không dịch.

## 8. Kiểm tra trước khi báo xong

Chụp màn hình ở 1280x800 rồi tự trả lời:

1. Có đúng tối đa một highlight và một doodle mỗi màn hình không?
2. Nhìn 3 giây có biết việc chính của màn hình không?
3. Xoá một phần trang trí mà không mất gì thì xoá.
4. Có vi phạm mục nào ở phần 7 không?
5. Dùng bàn phím đi hết được, focus nhìn thấy rõ (`outline: 3px solid var(--blue)`) không?
