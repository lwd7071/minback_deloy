# MinBack — Website Quản Lý & Theo Dõi Thông Tin Học Tập Của Sinh Viên



## 1. Executive Summary

### 1.1. Product Vision

Xây dựng hệ thống web hỗ trợ **giáo viên** theo dõi, đánh giá và đưa ra phản hồi cho quá trình học tập của từng sinh viên trong phạm vi một môn học.

Hệ thống cung cấp cho mỗi sinh viên một **hồ sơ học tập cá nhân**, tập trung thông tin về bài tập, kết quả đánh giá, điểm số và nhận xét từ giáo viên.

Nguyên tắc cốt lõi:

> **Thông tin học tập của mỗi sinh viên là riêng tư và chỉ những người có quyền phù hợp mới được phép truy cập.**

### 1.2. Product Opportunity

```
Assignment + Evaluation + Grade + Teacher Feedback
                     ↓
          Student Academic Profile
```

Sản phẩm hướng đến việc tập trung hóa dữ liệu đánh giá đang bị phân tán giữa nhiều công cụ, đồng thời cho sinh viên một nơi duy nhất để theo dõi kết quả học tập của mình.

---

## 2. Business Problem

### 2.1. Đối với giáo viên
Khó theo dõi lịch sử đánh giá, xem lại feedback đã đưa ra, quản lý kết quả theo từng bài tập, và có cái nhìn tổng quan tiến độ từng sinh viên nếu dữ liệu không tập trung.

### 2.2. Đối với sinh viên
Cần trả lời được: đã hoàn thành bài tập nào, được bao nhiêu điểm, giáo viên nhận xét gì, cần cải thiện điều gì, kết quả hiện tại ra sao.

### 2.3. Privacy Problem
- Sinh viên chỉ xem được dữ liệu của chính mình.
- Sinh viên không truy cập được hồ sơ của sinh viên khác.
- Giáo viên chỉ quản lý sinh viên trong phạm vi phụ trách.
- Phân quyền phải được thực hiện ở cấp **hệ thống và API**, không chỉ trên giao diện.

---

## 3. Product Goal

1. **Centralized Academic Profile** — hồ sơ học tập tập trung theo từng lớp học phần.
2. **Structured Evaluation Management** — công cụ cho giáo viên quản lý đánh giá.
3. **Student Self-Tracking** — sinh viên chủ động xem điểm, feedback, tiến độ.
4. **Academic Data Privacy** — cô lập dữ liệu tuyệt đối giữa các sinh viên.

---

## 4. Product Scope

### Domain vocabulary

- **Teacher** owns ClassSections; **TeachingAssistant** is assigned access to selected classes.
- **Student** is one enrollment in one ClassSection. The same person in another class has a separate Student record.
- **ClassSection** contains enrollments and Assignments. An **Assignment** groups evaluations for that class.
- **Evaluation** is a Student's current score, feedback and publication status for an Assignment. **EvaluationHistory** stores earlier versions.
- **Gradebook** summarizes selected published Evaluations using Teacher-configured weights.
- **StudentSession** grants access to one enrollment. A **Notification** is scoped to its Student.

### Authentication & Authorization
- **TeachingAssistant**: Teacher sở hữu lớp mời trợ giảng bằng email và phân công theo ClassSection. Một trợ giảng có thể được nhiều Teacher phân công nhiều lớp bằng cùng một tài khoản, kể cả tài khoản hiện là Student. Trợ giảng xem dữ liệu học vụ trong lớp được gán và nhập/sửa Evaluation chưa công bố; chỉ Teacher sở hữu lớp được công bố hoặc sửa Evaluation `returned`, quản lý lớp, sinh viên, bài tập, trọng số, cài đặt và phân công trợ giảng. Gỡ phân công có hiệu lực ngay với các request tiếp theo.
- **Teacher/Admin**: role sở hữu lớp (gộp Admin + Teacher). Giảng viên tự đăng ký tại `/admin/register` hoặc dùng Google tại `/admin/login`. Lần đầu, máy chủ tự tạo hồ sơ Teacher khi Google xác nhận email thuộc đúng miền `hcmute.edu.vn` và tài khoản thuộc Google Workspace `hcmute.edu.vn`. Miền `student.hcmute.edu.vn` không đủ điều kiện. Lần sau hệ thống dùng lại hồ sơ theo ID tài khoản xác thực. Đăng nhập Email/Password qua Supabase Auth SSR tiếp tục được hỗ trợ. Mỗi Teacher chỉ quản lý ClassSection có `teacher_id` của mình (BRULE-002).
- **Student**: enrollment được Teacher tạo qua roster import. Student chọn ClassSection rồi xác thực Google bằng email trong roster; callback tạo StudentSession scoped vào enrollment đó. Lần kích hoạt đầu tiên, Student đặt Nickname và PIN 6 số theo các cờ thay đổi thông tin. Tài khoản đã kích hoạt cũng có thể đăng nhập bằng ClassSection code + Nickname + PIN.

Mỗi lần xác thực thành công chỉ mở **một hồ sơ học tập duy nhất**.

### Class Section & Student Management
- Khi giảng viên mở một lớp từ danh sách và quay lại trong cùng phiên điều hướng, danh sách giữ số trang, từ khóa, bộ lọc và thứ tự sắp xếp đang dùng.
- Import danh sách sinh viên từ file Excel/CSV — bắt buộc có cột **MSSV**, **Họ Tên**; cột **Email** là tùy chọn. Email được chuẩn hóa chữ thường; nếu thiếu, hệ thống suy ra email trường từ MSSV.
- Khởi tạo lớp học phần từ dữ liệu import; tự sinh Nickname=MSSV. Import không cấp hoặc trả PIN dùng để đăng nhập; Student tạo PIN 6 số khi kích hoạt qua Google OAuth.
- PIN chỉ được lưu dưới dạng BCrypt hash. Import/reset không xuất PIN khởi tạo cho Teacher/Admin.
- Quản lý danh sách sinh viên và nickname theo từng lớp.
- Teacher/Admin xem hồ sơ học tập của từng sinh viên.
- **Làm rõ mô hình dữ liệu**: mỗi record `Student` là **1 lượt ghi danh (enrollment) vào 1 lớp**, không phải 1 người duy nhất toàn hệ thống. Nếu cùng 1 người học 2 lớp (VD: `WEB101_01+anthai` và `SWE201_02+anthai`), hệ thống tạo 2 record `Student` độc lập, đúng tinh thần BR-002/BRULE-004 (2 hồ sơ độc lập). Không cần bảng `Person` chung vì hệ thống không yêu cầu nhận diện xuyên lớp.

### Student activation & PIN lifecycle
- Teacher import enrollment trước. Nickname mặc định là MSSV; email file là tùy chọn, email thiếu được suy ra theo MSSV.
- Student đăng nhập Google bằng email khớp roster trong ClassSection. Enrollment chưa kích hoạt được đưa vào onboarding để đặt Nickname/PIN theo các cờ `must_change_*`; PIN có 6 chữ số và được lưu dạng BCrypt hash.
- Sau khi kích hoạt, Student có thể dùng ClassSection code + Nickname + PIN. Google OAuth tiếp tục là đường kích hoạt sau khi Teacher reset PIN; reset thu hồi mọi StudentSession và vô hiệu hóa PIN cũ.
- Quên PIN: Student yêu cầu OTP gửi qua email đã lưu, nhập OTP và PIN mới; khi đặt lại thành công, mọi session cũ bị thu hồi.
- Đăng nhập PIN và yêu cầu/xác nhận OTP được rate limit theo định danh và IP. Thông báo đăng nhập không được tiết lộ nickname có tồn tại hay không.

### Assignment Management
- Tạo và đổi tên Assignment để làm khóa nhóm cho điểm/feedback theo ClassSection.
- Các field ngày giao, hạn nộp, mô tả, trạng thái kỹ thuật, attachment và thao tác xóa
  vẫn giữ trong schema/backend để tương thích nhưng không thuộc giao diện release
  feedback-first.
- Theo dõi tiến độ đã có Evaluation theo từng Assignment.

### Evaluation Management
- Nhập/cập nhật điểm.
- Viết nhận xét (feedback).
- Xem lịch sử đánh giá.

### Gradebook Management
- Mỗi Assignment trong ClassSection tự động là một cột của bảng điểm; chấm điểm và feedback vẫn thực hiện ở màn hình Assignment.
- Teacher bật/tắt Assignment tham gia điểm tổng kết và đặt trọng số. Các trọng số đang bật phải cộng thành 100%; Assignment mới mặc định chưa tham gia.
- Không xóa Assignment đang được tính vào tổng kết; Teacher cần bỏ bài khỏi công thức và lưu lại trọng số hợp lệ trước.
- Điểm từng Assignment được chuẩn hóa theo `score / max_score`, nhân trọng số; tổng được quy đổi về thang 10 và làm tròn một chữ số thập phân.
- Chỉ Evaluation `returned` được tính. Nếu Student chưa có kết quả công bố ở tất cả Assignment đang tính, hệ thống chuẩn hóa theo trọng số các kết quả đã công bố và hiển thị tổng tạm tính. Khi đủ kết quả, tổng trở thành chính thức.
- Student chỉ xem các cột Evaluation `returned`; Assignment không tham gia tổng vẫn có thể công bố điểm và feedback.
- Điểm tổng kết là giá trị tính toán, không tạo Evaluation hoặc Assignment “Tổng kết” riêng.

### Student Academic Profile
- Thông tin lớp học phần, danh sách kết quả, feedback, điểm, tiến độ học tập.

### Notification (cập nhật theo quyết định nhóm)
- **Mặc định**: thông báo hiển thị trong web khi có feedback/điểm mới.
- **Email**: service gửi mail được xây dựng sẵn ở backend (kiến trúc dạng interface/adapter, có thể bật/tắt độc lập), nhưng **không bắt buộc dùng ở MVP**.
- Teacher/Admin có thể **bật/tắt gửi mail trong trang Admin** nếu muốn dùng; Brevo Transactional Email được cấu hình bằng biến môi trường phía server, không nhập hoặc trả secret qua giao diện.
- Trong **Cài đặt**, Teacher/Admin có thể gửi email thử tới một địa chỉ hợp lệ. Ô **Email nhận thử nghiệm** điền sẵn email tài khoản đang đăng nhập và có thể chỉnh sửa cho từng lần gửi.
- `POST /api/v1/teacher/settings/notifications/test` nhận JSON `{ "recipientEmail": "user@example.com" }`. Yêu cầu không có body tiếp tục gửi tới email tài khoản đang đăng nhập. Địa chỉ nhập chỉ dùng cho lần gửi thử và không được lưu.
- Email thông báo kết quả chỉ được gửi cho Student có `email`; Student không có email vẫn nhận web notification bình thường.

### Privacy & Access Control
- Kiểm soát truy cập dữ liệu ở tầng API.
- Ngăn sinh viên truy cập hồ sơ của nhau.
- Giới hạn phạm vi dữ liệu Teacher/Admin có thể quản lý.

---

## 5. Stakeholder Analysis

| Stakeholder | Persona | Nhu cầu chính | Tiêu chí thành công |
|---|---|---|---|
| Giáo viên | Course Instructor (kiêm Admin) | Quản lý sinh viên, nhập điểm, feedback, cấu hình hệ thống | Theo dõi & đánh giá tập trung |
| Sinh viên | Course Student | Xem kết quả và feedback cá nhân | Truy cập đầy đủ hồ sơ của bản thân |

| Internal Stakeholder | Trách nhiệm |
|---|---|
| Product Owner | Quản lý yêu cầu, phạm vi, ưu tiên sản phẩm |
| Developer (x2) | Phát triển hệ thống |
| QA / Tester (x2) | Kiểm thử, đảm bảo chất lượng, đặc biệt là privacy/isolation |

---

## 6. Actor Identification

**Teacher/Admin**: đăng nhập; xem danh sách lớp & sinh viên; xem hồ sơ học tập sinh viên; quản lý bài tập; nhập/cập nhật điểm; thêm feedback; cấu hình notification (email on/off).

**Student**: xác thực Google theo email đã có trong roster để kích hoạt enrollment; sau onboarding có thể đăng nhập bằng mã lớp + nickname + PIN. Xem kết quả và feedback của chính mình.

---

## 7. Core Business Model

```
Teacher/Admin (mỗi tài khoản sở hữu các lớp riêng)
   │
   ├── Class Section 01
   │       ├── Students → Student Learning Profile
   │       └── Assignments → Student Evaluation
   │                            ├── Score
   │                            ├── Feedback
   │                            └── Evaluation Status
   ├── Class Section 02
   └── Class Section...
```

```
Evaluation
├── Student
├── Assignment
├── Score
├── Feedback
├── Status
├── Created At
└── Updated At
```

---

## 8. High-Level Business Requirements

| ID | Nội dung |
|---|---|
| BR-001 | Student được xác thực theo email roster trong ClassSection bằng Google OAuth; enrollment đã kích hoạt hỗ trợ ClassSection Code + Nickname + PIN. Mỗi session mở đúng một Student enrollment |
| BR-002 | Nickname chỉ cần unique trong 1 lớp học phần: `UNIQUE(class_section_id, nickname)` |
| BR-003 | Mỗi Student có hồ sơ học tập riêng theo từng lớp học phần |
| BR-004 | Teacher/Admin quản lý toàn bộ lớp, sinh viên, bài tập, đánh giá trong phạm vi hệ thống |
| BR-005 | Assignment gồm tên và liên kết với 1 lớp học phần; các field mô tả/ngày giao/hạn nộp/trạng thái vẫn giữ tương thích nhưng không expose trong UI feedback-first |
| BR-006 | Evaluation gồm tối thiểu Score, Feedback, Evaluation Status. `Score` là nguồn sự thật duy nhất (source of truth) — MVP nhập tay, version sau có thể tự tính từ Rubric mà không đổi cấu trúc bảng (xem mục 14b) |
| BR-007 | Feedback riêng tư — chỉ hiển thị đúng hồ sơ sinh viên tương ứng |
| BR-008 | Student đặt PIN 6 số khi kích hoạt enrollment qua Google OAuth; PIN chỉ lưu dạng BCrypt hash. Teacher reset PIN sẽ vô hiệu hóa PIN cũ và yêu cầu kích hoạt lại |
| BR-009 | Notification mặc định qua web; email service dựng sẵn ở BE, bật/tắt qua trang Admin |
| BR-010 *(mới)* | Mỗi record `Student` = 1 lượt ghi danh vào 1 lớp (enrollment), không phải định danh 1 người duy nhất toàn hệ thống |
| BR-011 *(mới)* | Hệ thống phải lưu lại lịch sử thay đổi điểm/feedback (không chỉ giá trị hiện hành) — đáp ứng EVA-005 |
| BR-012 *(mới)* | Tiến độ học tập (progress) được tính từ `Evaluation.status` theo từng Assignment trong lớp, không cần entity Submission riêng ở MVP |
| BR-013 *(release feedback-first)* | Student chỉ xem Evaluation `returned`; Teacher chọn Assignment để import/save/publish điểm và feedback |
| BR-014 *(Gradebook)* | Mỗi Assignment là một cột điểm; Teacher cấu hình trọng số tổng 100%; Gradebook tính tổng thang 10 chỉ từ Evaluation `returned` và phân biệt tổng tạm tính/chính thức |

---

## 9. Core User Workflows

### 9.1. Teacher Evaluation Workflow
```
Chuẩn bị roster (MSSV, Họ Tên, Email tùy chọn) → Import CSV/Excel (tự sinh Nickname=MSSV; email thiếu thì suy ra từ MSSV)
                                    ↓
Đăng nhập Admin → Chọn lớp → Chọn bài tập → Chọn sinh viên
                                    ↓
Xem hồ sơ học tập → Nhập/cập nhật điểm → Viết feedback → Set status → Lưu
```

### 9.2. Student Academic Tracking Workflow
```
Chọn ClassSection → Đăng nhập Google bằng email trong roster → Tạo StudentSession
                                            ↓
                   Enrollment cần kích hoạt? ── Có → Đặt Nickname/PIN theo yêu cầu
                                            │
                                           Không
                                            ↓
                                  Xem Student Results
```

Enrollment đã kích hoạt cũng hỗ trợ đăng nhập bằng ClassSection code + Nickname + PIN. Quên PIN được khôi phục bằng OTP gửi qua email đã lưu; Teacher reset PIN sẽ yêu cầu Student đăng nhập Google để đặt PIN mới.

---

## 10. Product Modules

| Module | Feature ID | Mô tả |
|---|---|---|
| **Access** | ACCESS-001→005 | Xác thực Google/email roster và PIN cho enrollment đã kích hoạt; truy cập đúng hồ sơ; bảo vệ dữ liệu riêng tư |
| **Class Mgmt** | CLS-001→005 | Import CSV/Excel, khởi tạo lớp, quản lý SV & nickname, xem hồ sơ SV |
| **Student Profile** | STU-001→006 | Hồ sơ học tập, bài tập, điểm, feedback, tiến độ, lịch sử |
| **Assignment** | ASM-001→005 | Tạo/sửa/xóa bài tập, trạng thái, tracking |
| **Evaluation** | EVA-001→005 | Đánh giá, nhập điểm, feedback, status, lịch sử |
| **Notification** *(mới)* | NOTI-001→002 | Web notification mặc định; email adapter cấu hình qua Admin |

---

## 11. Business Rules

| ID | Nội dung |
|---|---|
| BRULE-001 | Student chỉ truy cập dữ liệu học tập của chính mình |
| BRULE-002 | Mỗi Teacher/Admin quản lý ClassSection thuộc `teacher_id` của mình; TeachingAssistant chỉ truy cập các ClassSection được phân công. |
| BRULE-003 | Nickname unique theo từng lớp học phần (`UNIQUE(class_section_id, nickname)`), không unique toàn hệ thống |
| BRULE-004 | 1 người có thể tham gia nhiều lớp; mỗi lớp là 1 record `Student` (enrollment) độc lập, có thể dùng cùng hoặc khác nickname (xem BR-010) |
| BRULE-005 | PIN dài 6 chữ số, được Student đặt khi kích hoạt hoặc khôi phục; chỉ lưu dưới dạng BCrypt hash, không trả PIN từ import hoặc Teacher reset |
| BRULE-006 | 1 Student chỉ có 1 Evaluation chính thức hiện hành / 1 Assignment tại 1 thời điểm; các thay đổi trước đó lưu ở `EvaluationHistory` (xem mục 14b) |
| BRULE-007 | Dữ liệu học tập cô lập theo từng lớp học phần (Class Section Context Isolation) |
| BRULE-008 | Mỗi lần truy cập thành công chỉ mở 1 hồ sơ học tập duy nhất |
| BRULE-009 | Email notification mặc định tắt; chỉ gửi khi Teacher/Admin bật cấu hình |
| BRULE-010 | Student import có Nickname mặc định bằng MSSV và cần kích hoạt qua Google OAuth; các cờ `must_change_*` quyết định trường nào phải cập nhật trước khi vào Results |
| BRULE-011 *(mới)* | Đăng nhập sai PIN 5 lần liên tiếp theo một định danh → khóa định danh 15 phút; đồng thời rate limit theo IP. Thông báo lỗi không được tiết lộ nickname có tồn tại hay không |
| BRULE-012 | Quên PIN: Student xác minh OTP gửi qua email đã lưu rồi đặt PIN mới; Teacher reset PIN vô hiệu hóa PIN cũ, thu hồi session và yêu cầu kích hoạt lại qua Google OAuth |

---

## 12. Non-Functional Requirements

**Security**
- PIN/mật khẩu lưu dưới dạng hash (BCrypt).
- API yêu cầu authentication với dữ liệu riêng tư.
- Phân quyền kiểm tra tại backend, không dựa vào ẩn UI.
- Session dùng **cookie `HttpOnly + Secure + SameSite=Lax`** cho cả Teacher và Student (thay cho JWT lưu ở client) — tránh lộ token qua XSS.
- Teacher dùng Supabase Auth SSR; Student dùng opaque session token riêng qua Next.js API. Student không truy cập Supabase Data API/Realtime trực tiếp từ browser.
- Rate limit đăng nhập theo cả IP và định danh: tối đa 5 lần sai/15 phút cho một định danh; giới hạn IP ngăn thử hàng loạt và việc chỉ khóa theo tài khoản.
- Thông báo lỗi đăng nhập dùng chung 1 message, không phân biệt "sai nickname" hay "sai PIN" để tránh dò tài khoản.
- Student session lưu token hash ở DB, tự hết hạn sau 30 phút không hoạt động, có thể thu hồi khi logout/reset PIN; không lưu raw token trong DB.
- Các request thay đổi dữ liệu phải kiểm tra `Origin` và dùng CSRF token (hoặc cơ chế chống CSRF tương đương), không chỉ dựa vào `SameSite`.

**Data Integrity**
- Evaluation phải tham chiếu hợp lệ đến Student và Assignment.
- Không tạo Evaluation cho SV ngoài phạm vi lớp/môn tương ứng.
- `UNIQUE(class_section_id, mssv)`, `UNIQUE(class_section_id, nickname)` và `UNIQUE(student_id, assignment_id)` phải được enforce ở database.
- Score constraint: `0 ≤ score ≤ max_score` (mặc định `max_score = 10`, tối đa 1 chữ số thập phân).
- Enum `Assignment.status`: `draft | published | closed`.
- Enum `Evaluation.status`: `pending | graded | returned`.

**Maintainability**
```
Presentation Layer → Business/Service Layer → Data Access Layer → Database
```
- Notification thiết kế theo pattern Strategy/Adapter để dễ bật thêm kênh gửi (email, sau này có thể mở rộng SMS...).

---

## 13. Acceptance Criteria (cụ thể hóa từ Success Criteria)

| Tiêu chí | Acceptance Criteria đo được |
|---|---|
| Data Privacy | SV A dùng session của mình gọi API tới Evaluation của SV B → luôn nhận 403/404, không trả dữ liệu |
| Access Control | Teacher/Admin chỉ thao tác được trên dữ liệu thuộc `teacher_id` của mình (kể cả khi MVP chỉ có 1 Teacher, logic vẫn phải filter theo `teacher_id`) |
| Import Data | Import CSV có dòng lỗi (thiếu MSSV/trùng dữ liệu) → hệ thống báo lỗi chi tiết theo dòng, **không rollback toàn bộ file**, chỉ bỏ qua dòng lỗi. Re-import MSSV đã có trong cùng lớp chỉ cập nhật Họ Tên/Email, không reset Nickname/PIN |
| Evaluation | Nhập/sửa điểm hợp lệ theo constraint `0 ≤ score ≤ max_score`, sai định dạng bị chặn ở cả FE và API |
| Feedback Delivery | Feedback lưu đúng `student_id` + hiển thị đúng SV tương ứng, không lẫn giữa các lớp |
| Notification | Sau khi Teacher lưu Evaluation, web notification xuất hiện cho đúng SV trong **≤ 10 giây** qua polling; email chỉ gửi khi cấu hình bật và Student có email |
| Login Security | Sai PIN 5 lần liên tiếp → định danh bị khóa tạm, thử lại trong 15 phút bị từ chối; rate limit IP chặn thử hàng loạt |
| Core Workflow | Test end-to-end: Teacher import → tạo assignment → chấm điểm/công bố → Student xác thực Google theo roster, hoàn thành onboarding nếu cần → xem đúng kết quả của mình |

---

## 14. Đề Xuất Tech Stack

| Thành phần | Lựa chọn |
|---|---|
| Framework (Fullstack) | Next.js (App Router) |
| Database & Backend Services | Supabase (PostgreSQL, Row Level Security, Storage) |
| Auth Student | Google OAuth xác thực email roster để kích hoạt; ClassSection code + Nickname + PIN cho tài khoản đã kích hoạt; StudentSession opaque qua cookie `HttpOnly + Secure + SameSite=Lax`; dữ liệu học tập chỉ đi qua Next.js API |
| Auth Teacher/Admin | Supabase Auth SSR (Google OAuth hoặc Email/Password, session cookie) |
| Test | Vitest (unit/integration), Playwright (E2E) |
| Notification | Next.js API + polling tối đa mỗi 10 giây để đọc bảng `Notification`; Email adapter chạy server-side và bật qua Admin config |
| Rate limit | `failed_login_count`/`locked_until` theo Student kết hợp rate limit theo IP ở server/API gateway |
| Data access | Browser Student không truy cập Supabase trực tiếp. Next.js API xác thực StudentSession rồi mới truy vấn bằng server credential và bắt buộc scope mọi query theo `student_id`/`class_section_id`; RLS/grants mặc định từ chối `anon` |

---

## 14b. Data Model Chi Tiết (v2 — đã xử lý các gap từ review kỹ thuật)

```
Teacher (mỗi tài khoản một record — BRULE-002)
├── id (FK → auth.users.id), display_name
├── email_notification_enabled

ClassSection
├── id, code (unique), name, teacher_id

Student                            ← 1 record = 1 lượt ghi danh (enrollment), KHÔNG phải 1 người duy nhất (BR-010)
├── id, class_section_id, mssv, full_name
├── email (nullable)
├── nickname (UNIQUE với class_section_id), pin_hash
├── must_change_nickname (boolean, default true)
├── must_change_pin (boolean, default true)
├── failed_login_count, locked_until   ← chống brute-force (BRULE-011)
├── UNIQUE(class_section_id, mssv)

StudentSession
├── id, student_id, token_hash
├── last_activity_at, expires_at, revoked_at

Assignment
├── id, class_section_id, title, description
├── assigned_date, due_date
├── status: enum('draft','published','closed')
├── max_score (default 10)

Evaluation                         ← MVP dùng ngay, luôn là bản ghi HIỆN HÀNH
├── id, student_id, assignment_id
├── score (0 ≤ score ≤ max_score, 1 chữ số thập phân) ← SOURCE OF TRUTH
├── feedback
├── status: enum('pending','graded','returned')
├── created_at, updated_at
├── UNIQUE(student_id, assignment_id)

EvaluationHistory                  ← MVP dùng ngay (đáp ứng EVA-005 / BR-011)
├── id, evaluation_id (FK)
├── old_score, old_feedback, old_status
├── changed_at, changed_by (auth user ID của Teacher hoặc TeachingAssistant)

Notification                       ← MVP dùng ngay (đáp ứng NOTI-001, trước đây thiếu)
├── id, student_id, type, message
├── created_at, read_at (null = chưa đọc)

EvaluationCriteria                 ← Migration sau MVP (kết quả chấm theo từng tiêu chí)
├── id, evaluation_id (FK)
├── criteria_name, max_score, score_earned

RubricTemplate                     ← Migration sau MVP (bộ tiêu chí mẫu gắn ở cấp Assignment)
├── id, assignment_id (FK), is_enabled
RubricCriterion
├── id, rubric_template_id (FK)
├── criteria_name, max_score, display_order
```

**Submission extension — file bài tập và bài nộp:**

- Teacher có thể đính kèm tối đa 5 file cho Assignment `draft|published`; Assignment `closed` chỉ đọc/tải.
- Student chỉ nộp khi Assignment `published`, mỗi lần 1–5 file, tối đa 10 attempts; attempt bất biến, nộp lại tạo attempt mới.
- File cho phép: PDF, DOCX, XLSX, PPTX, TXT, ZIP, JPG/JPEG, PNG; tối đa 20 MB/file. Nộp sau 23:59:59 ngày `due_date` (Asia/Ho_Chi_Minh) được đánh dấu late khi Assignment còn published.
- Binary lưu Cloudinary authenticated/raw; database chỉ lưu metadata/URL quản lý. File được tải qua URL ký ngắn hạn sau khi API authorize, không dùng Cloudinary URL công khai.
- `gradingProgress` giữ contract cũ: Evaluation `graded|returned` / Assignment `published|closed`. `submissionProgress` mới: Assignment có ít nhất một finalized attempt / cùng mẫu số.

```text
AssignmentAttachment
├── assignment_id, original_name, Cloudinary identifiers/URL, format, bytes
├── active/deletion_pending/delete_failed/deleted, uploaded_by, deleted_at/by

Submission
├── assignment_id, student_id, latest_attempt_number
└── SubmissionAttempt (attempt_number, submitted_at, is_late)
    └── SubmissionFile (Cloudinary identifiers/URL, original_name, format, bytes)
```

**Nguyên tắc mở rộng Rubric (áp dụng sau MVP, không cần đổi bảng đã có):**
- MVP: giáo viên nhập trực tiếp `Evaluation.score`; chưa tạo các bảng rubric trong migration MVP.
- Sau MVP: bật rubric cho 1 assignment → tạo `RubricTemplate` + các `RubricCriterion` mẫu; khi chấm điểm, hệ thống tạo `EvaluationCriteria` tương ứng và `Evaluation.score` được **tính tự động** (tổng `score_earned`) thay vì nhập tay.
- Assignment không có `RubricTemplate` (hoặc `is_enabled=false`) → dùng chấm điểm đơn giản như MVP — 2 kiểu tồn tại song song được.

**Lưu ý khi code EvaluationHistory:** ghi giá trị cũ vào `EvaluationHistory` và update `Evaluation` trong **cùng một database transaction**; ưu tiên PostgreSQL trigger để không có update nào bỏ qua lịch sử. Nếu update thất bại thì cả history và evaluation phải rollback.

---

## 15. Work updates

Record completed changes and verification in [the project changelog](CHANGELOG.md). Keep this brief focused on current product behavior and update the relevant contract section when that behavior changes.



