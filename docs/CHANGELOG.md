# MinBack work log

Append one entry for each meaningful completed change. Include the date, outcome, affected areas, exact verification commands/results, and any remaining follow-up. Keep product rules in `brief.md` and engineering rules in `engineering.md` rather than duplicating them here.

## 2026-11-30 — Integration regression cleanup

- Corrected roster import expectations: MSSV and full name are required; email is optional and derived from MSSV when absent.
- Aligned Student integration coverage with Google OAuth activation and the server-side `StudentSession`/Results boundary. The provider callback itself was not exercised against Google.
- Root causes addressed included assumptions about shared seed row counts, fixture cleanup registered after assertions, and assertions that no longer matched API status/date/email normalization behavior.
- Verification recorded at the time: `npm run test:setup`; `npm run test:integration` — 12 files, 79/79 passed; `npm run test:health` and `npm run typecheck` passed; `npm run lint` had no errors and 5 existing warnings.
- Follow-up: real Google OAuth provider callback coverage was not included. Current performance release checks are tracked in [PERFORMANCE-HARDENING.md](PERFORMANCE-HARDENING.md).

## 2026-12-07 — Đăng ký giảng viên bằng Google

- Thêm UI đăng ký riêng, nút Google trên trang đăng nhập và callback cấp hồ sơ Teacher cho tài khoản Google Workspace giảng viên đủ điều kiện. Cập nhật product brief và hướng dẫn cấu hình OAuth.
- `npm run typecheck` và `git diff --check` — exit 0. Dừng `npm run lint` và `npm run test` theo yêu cầu chuyển sang kiểm tra hosted. Lần chạy `npm run build` kết thúc với exit 1 khi đang tạo production build, không có chẩn đoán trong output thu được.
- Trước khi chuyển sang hosted, `npm run test:health` báo Supabase local không truy cập được. `npm run test:setup` báo `EPERM` khi CLI ghi telemetry rồi `Fatal: fetch failed`. `npm run test:integration` dừng ở global setup vì Next.js test server không lên trong 30 giây.
- Supabase hosted, `GET /auth/v1/settings` trả 200 với Google bật. `GET /rest/v1/teachers` với `limit=0` trả 200 bằng server client. `GET /auth/v1/authorize` với PKCE trả 302 đến `accounts.google.com`. Mô phỏng hủy OAuth qua `GET /auth/v1/callback` trả 302 về đúng `https://back.kmin.edu.vn/admin/auth/callback`.
- Tại thời điểm kiểm tra trước khi deploy, `/admin/register` và `/admin/auth/callback?error=access_denied` trả 404. `/admin/login` trả 200 và chưa có nút Google.

## 2026-12-07 — Giữ trang danh sách khi quay lại từ lớp

- Lưu URL danh sách lúc giảng viên mở lớp và dùng URL đó cho nút quay lại, mục **Lớp học** và logo trong khu vực lớp. URL giữ số trang, từ khóa, bộ lọc và thứ tự sắp xếp trong cùng phiên điều hướng.
- `npm run typecheck` và `git diff --check` — exit 0. Đã thêm bài kiểm thử hồi quy cho thao tác mở lớp từ trang 2 và quay lại. Chưa chạy test suite local theo hướng dẫn của người dùng.
- Xác minh thao tác trên bản triển khai sau khi phát hành thay đổi giao diện.

## 2026-12-07 — Hướng dẫn sử dụng cho giảng viên

- Thêm [bản hướng dẫn Word](MinBack-Huong-dan-giang-vien.docx) dạng bảng với hình minh họa cho luồng tạo lớp, thêm sinh viên, nhập và công bố điểm. Thêm đường dẫn đăng ký, đăng nhập và hướng dẫn vào [mục dành cho giảng viên](README.md#dành-cho-giảng-viên).
- Kiểm tra production qua HTTP. `GET /admin/register` và `GET /admin/login` đều trả 200 và có nút Google. `GET /admin/auth/callback?error=access_denied` trả 307 về `/admin/login?googleError=oauth`.
- Bản Word đã được render và rà soát đủ ba trang. `Get-FileHash` xác nhận bản trong repo trùng SHA-256 với bản đã rà soát. `git diff --check` trả exit 0.
- Còn kiểm tra OAuth bằng tài khoản giảng viên và sinh viên thật, cùng thao tác quay lại danh sách từ một lớp trên production.

## 2026-12-10 — Chọn email nhận thư thử nghiệm

- Thêm ô **Email nhận thử nghiệm** tại Cài đặt và kiểm tra địa chỉ nhận ở API. API tiếp tục hỗ trợ yêu cầu không có body. Cập nhật hợp đồng trong [product brief](brief.md#notification-cập-nhật-theo-quyết-định-nhóm).
- `npm run typecheck` và `git diff --check` — exit 0. ESLint và Prettier chạy riêng trên các tệp mã nguồn thay đổi đều trả exit 0.
- `npm run test` — exit 1 khi Vite nạp cấu hình (`spawn EPERM`). `node node_modules/vitest/vitest.mjs run --configLoader native --pool threads` — exit 0, 75 tệp và 334/334 bài kiểm thử đạt, gồm 8 bài mới cho giao diện và API gửi thử.
- `npm run lint` — exit 1 với 1 lỗi `no-restricted-imports` tại `src/app/admin/(auth)/login/page.tsx:1` và 5 cảnh báo trong các tệp ngoài thay đổi này.
- Trước khi phát hành, đổi liên kết đăng ký ở trang đăng nhập sang `IntentPrefetchLink` để đáp ứng quy tắc lint của CI. `npm.cmd run lint` — exit 0 với 5 cảnh báo có sẵn. `npm.cmd run typecheck` và `npm.cmd run format:check` — exit 0.
- Vercel báo Production thành công cho `9c1c885`. Trên `back.kmin.edu.vn`, `GET /admin/login` trả 200 và `POST /api/v1/teacher/settings/notifications/test` với `{}` trả 400 `VALIDATION_ERROR`. Yêu cầu POST rỗng cũng trả 400 vì Vercel cung cấp luồng dữ liệu rỗng. API nay đọc nội dung trước khi chọn địa chỉ mặc định. Hai tệp kiểm thử API và giao diện chạy bằng Vitest với `--configLoader native --pool threads --maxWorkers 2` đạt 9/9 sau khi sửa.
- Chưa gửi email thật qua Brevo.

## 2026-12-10 — Mở đăng ký giảng viên cho tài khoản Google ngoài trường

- Chấp nhận tài khoản Google từ mọi tên miền có email đã được xác minh. Callback vẫn đối chiếu định danh Google với phiên Supabase trước khi tạo hồ sơ Teacher. Cập nhật giao diện đăng ký, product brief và cấu hình phát hành OAuth trong README.
- `npm.cmd run typecheck` và `git -c core.safecrlf=false diff --check` trả exit 0. Chạy riêng ESLint và Prettier trên năm tệp mã nguồn và kiểm thử đã sửa, cả hai trả exit 0. Đã cập nhật ca kiểm thử Gmail cá nhân, Google Workspace ngoài trường và email chưa xác minh. Các ca Vitest và integration chưa chạy local.
- Còn xác nhận Google OAuth production với Gmail cá nhân và tài khoản Google của trường khác sau khi triển khai.

## New entry template

### YYYY-MM-DD — Short outcome

- Changed: <behavior or result> (`<main paths>`).
- Verification: `<command>` — <exact result>.
- Follow-up: <remaining item or “None”>.
