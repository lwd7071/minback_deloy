# Integration tests

Integration suite dùng Vitest với cấu hình `vitest.integration.config.ts` và Supabase local. Test hiện đặt cạnh API/source trong `src/**/*.integration.test.ts`; thư mục này chỉ chứa tài liệu hướng dẫn.

Chạy `npm run test:health` trước để kiểm tra Supabase local và demo Teacher accounts, sau đó `npm run test:integration`. Nếu health check thất bại, hoặc DB chưa được setup sau clone/stop hay migration/seed change, chạy `npm run test:setup` trước. Setup reset local database và xóa local test data.

Suite chạy file tuần tự để tránh nhiều Next.js server cùng chiếm port 3099; môi trường Supabase local được truyền tường minh bởi `test/setup.ts`.
