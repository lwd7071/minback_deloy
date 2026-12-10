# MinBack documentation

## Dành cho giảng viên

- [Đăng ký giảng viên](https://back.kmin.edu.vn/admin/register) bằng Gmail cá nhân hoặc tài khoản Google của bất kỳ trường nào, với email đã được Google xác minh. Sau khi đăng ký, MinBack mở trang quản lý lớp. Lần sau, dùng cùng tài khoản Google tại [trang đăng nhập](https://back.kmin.edu.vn/admin/login).
- [Hướng dẫn sử dụng MinBack cho giảng viên (Word)](MinBack-Huong-dan-giang-vien.docx) trình bày theo bảng từng bước, có hình minh họa cách tạo lớp, thêm sinh viên, tạo bài tập, nhập điểm, sửa điểm và công bố kết quả.

## Core documents

- [Product brief](brief.md): current product behavior, domain terms, access rules and acceptance criteria.
- [Engineering rules](engineering.md): architecture, security, API, testing and review standards.
- [Changelog](CHANGELOG.md): dated completed work, exact verification and follow-ups.
- [Performance hardening](PERFORMANCE-HARDENING.md): benchmark method, measured evidence and release checks.
- [Repository guide](../AGENTS.md): agent workflow and local Supabase integration commands.

The root [README](../README.md) covers the project and local setup. README files beside source, tests and migrations contain only instructions specific to those areas.

## Updating docs

- Product behavior or domain rule changes: update `brief.md`.
- Engineering or test workflow changes: update `engineering.md` or `AGENTS.md`.
- Completed work: append one dated entry to `CHANGELOG.md`; do not create a handoff file per task.
- Performance evidence or rollout checks: update `PERFORMANCE-HARDENING.md`.

Old plans, specs and sprint records were removed from the working docs. Git history retains them when historical detail is needed.
