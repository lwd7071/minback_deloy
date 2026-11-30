# Student API boundary

Route handlers trong nhánh này phục vụ Student. Student OAuth callback phải khớp email Google với roster trong enrollment đã chọn; quyền của request sau đó được xác định từ opaque `StudentSession`, không từ `studentId` do browser gửi.

Chỉ trả dữ liệu của enrollment trong session hiện tại. Student chỉ xem Evaluation đã `returned`; dữ liệu riêng tư cần `Cache-Control: no-store`. Dùng response helpers tại `src/lib/api` để giữ error envelope nhất quán.
