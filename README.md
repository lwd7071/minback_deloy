# MinBack

MinBack là ứng dụng Next.js hỗ trợ giáo viên quản lý và sinh viên theo dõi kết quả học tập theo từng lớp học phần.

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
- Teacher/Admin: `/admin/login` → `/admin/dashboard`.
- Các URL UI `/student/*` và `/teacher/*` cũ đã bị xóa có chủ đích; API `/api/v1/student/*` và `/api/v1/teacher/*` không đổi prefix.

Điền credential Supabase vào `.env.local` trước khi chạy các chức năng kết nối database/auth. Không commit `.env.local`.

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
