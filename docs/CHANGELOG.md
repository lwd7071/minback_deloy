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
- Bản đang triển khai trả 404 cho `/admin/register` và `/admin/auth/callback?error=access_denied`. `/admin/login` trả 200 và chưa có nút Google. Cần deploy thay đổi rồi thử đăng nhập bằng tài khoản giảng viên và sinh viên thật.

## 2026-12-07 — Giữ trang danh sách khi quay lại từ lớp

- Lưu URL danh sách lúc giảng viên mở lớp và dùng URL đó cho nút quay lại, mục **Lớp học** và logo trong khu vực lớp. URL giữ số trang, từ khóa, bộ lọc và thứ tự sắp xếp trong cùng phiên điều hướng.
- `npm run typecheck` và `git diff --check` — exit 0. Đã thêm bài kiểm thử hồi quy cho thao tác mở lớp từ trang 2 và quay lại. Chưa chạy test suite local theo hướng dẫn của người dùng.
- Xác minh thao tác trên bản triển khai sau khi phát hành thay đổi giao diện.

## New entry template

### YYYY-MM-DD — Short outcome

- Changed: <behavior or result> (`<main paths>`).
- Verification: `<command>` — <exact result>.
- Follow-up: <remaining item or “None”>.
