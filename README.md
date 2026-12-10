# MinBack

MinBack là ứng dụng Next.js hỗ trợ giáo viên quản lý và sinh viên theo dõi kết quả học tập theo từng lớp học phần.

Giảng viên có thể xem [đường dẫn đăng ký và hướng dẫn sử dụng có hình minh họa](docs/README.md#dành-cho-giảng-viên).

## Yêu cầu

- Node.js 20.9 trở lên
- npm
- Docker Desktop
- Một Supabase project

## Chạy local

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

URL hiện hành sau frontend rebuild:

- Student: `/class/{CLASS_CODE}` → login/onboarding/profile.
- Teacher/Admin: `/admin/register` hoặc `/admin/login` → `/admin/classes`.
- Các URL UI `/student/*` và `/teacher/*` cũ đã bị xóa có chủ đích; API `/api/v1/student/*` và `/api/v1/teacher/*` không đổi prefix.

Điền credential Supabase vào `.env.local` trước khi chạy các chức năng kết nối database/auth. Không commit `.env.local`.

## Google OAuth cho giảng viên

1. Trong Supabase **Authentication → Providers**, bật Google với OAuth Client ID và Secret. Trong Google Cloud, thêm callback của chính dự án Supabase (`https://<supabase-project>/auth/v1/callback`) vào **Authorized redirect URIs** của OAuth client.
2. Trong Supabase **Authentication → URL Configuration → Redirect URLs**, dùng URL callback chính xác cho từng môi trường. Production dùng `https://back.kmin.edu.vn/admin/auth/callback`. Khi frontend local dùng Supabase cloud, thêm cả callback của origin local đang sử dụng, ví dụ `http://localhost:3000/admin/auth/callback`. Docker local đã có allowlist cho `localhost:3000` và `127.0.0.1:3000`. Để test Google với Docker local, cấu hình provider `[auth.external.google]` với credential riêng qua biến môi trường và đăng ký callback GoTrue local `http://127.0.0.1:54321/auth/v1/callback` trong OAuth client đó.
3. Trong Google Auth Platform, đặt **Audience** thành **External** và trạng thái phát hành thành **In production** để tài khoản Google ngoài trường có thể đăng nhập. Sau khi triển khai, mở `/admin/register` và thử lần lượt Gmail cá nhân và tài khoản Google của một trường khác. Xem điều kiện cấp quyền trong [product brief](docs/brief.md#authentication--authorization) và [hướng dẫn cấu hình của Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview).

## Cloudinary files

Để bật file đính kèm và bài nộp, thêm `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` và `CLOUDINARY_API_SECRET` vào `.env.local`, rồi tạo/cập nhật signed preset một lần cho từng môi trường:

```powershell
npm run cloudinary:setup
```

File được upload trực tiếp lên Cloudinary dưới dạng authenticated raw asset; browser không nhận API secret và download luôn đi qua API MinBack đã authorize.

## Supabase local

```powershell
npm run db:start
npm run db:reset
npm run db:test
npm run db:lint
```

`db:reset` chỉ dùng cho Docker local. Không chạy reset trên Supabase remote. Seed local chỉ chứa dữ liệu demo tổng hợp trong `supabase/seed.sql`.

## Kiểm tra chất lượng

```powershell
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run test:health
npm run test:integration
npm run build
npm audit
git diff --check
```

Để tái lập baseline hiệu năng local (tạo rồi tự dọn fixture 2.000 Student), chạy:

```powershell
npm run benchmark:local
```

`npm run test:setup` reset database local và chỉ dùng khi cần một trạng thái sạch; `npm run test:health` chỉ kiểm tra Supabase/Teacher seed, không reset dữ liệu.

## Tài liệu

Bắt đầu từ [bản đồ tài liệu](docs/README.md) để tìm product contract, engineering rules, hướng dẫn vận hành và changelog.

## Luồng kiến trúc

```text
UI / Server Component → Route Handler / Server Action → Auth + validation → Service → Repository → Supabase
```

Student truy cập kết quả qua StudentSession; Teacher và TeachingAssistant dùng Supabase Auth cùng quyền theo ClassSection. Chi tiết contract và boundary nằm trong [docs/brief.md](docs/brief.md) và [engineering rules](docs/engineering.md).
