# Teacher API boundary

Route handlers trong nhánh này phục vụ các thao tác của Teacher và TeachingAssistant. Mỗi request phải xác thực session, kiểm tra quyền theo Teacher sở hữu `ClassSection` hoặc phân công TeachingAssistant, rồi validate input trước khi gọi service.

Student identity không được lấy từ tham số do browser chọn. Evaluation trả về cho Student phải tuân theo trạng thái công bố; response chứa dữ liệu riêng tư cần được đánh dấu `Cache-Control: no-store`. Dùng response helpers tại `src/lib/api` để giữ error envelope nhất quán.
